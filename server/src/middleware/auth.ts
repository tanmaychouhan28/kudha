import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../prisma';

export interface AuthUser {
  id: string;
  userCode: string;
  phone: string;
  email?: string | null;
  fullName: string;
  role: string;
  area?: string | null;
  pincode?: string | null;
  address?: string | null;
  dealerId?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

const JWT_SECRET = process.env.JWT_SECRET || 'kudha_secure_jwt_dev_secret_key_mumbai_2026_xyz987';

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    let token = '';
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.query.token && typeof req.query.token === 'string') {
      token = req.query.token;
    }

    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: string };

    const user = await prisma.user.findUnique({
      where: { id: decoded.id, isActive: true },
      include: { dealerProfile: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'User session invalid or inactive.' });
    }

    req.user = {
      id: user.id,
      userCode: user.userCode,
      phone: user.phone,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      area: user.area,
      pincode: user.pincode,
      address: user.address,
      dealerId: user.dealerProfile?.id,
    };

    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

export const optionalAuthenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
      const user = await prisma.user.findUnique({
        where: { id: decoded.id, isActive: true },
        include: { dealerProfile: true },
      });
      if (user) {
        req.user = {
          id: user.id,
          userCode: user.userCode,
          phone: user.phone,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          area: user.area,
          pincode: user.pincode,
          address: user.address,
          dealerId: user.dealerProfile?.id,
        };
      }
    }
  } catch {
    // Ignore optional token errors
  }
  next();
};

export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized. Please sign in.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Only ${allowedRoles.join(' or ')} accounts can perform this action.`,
      });
    }

    next();
  };
};
