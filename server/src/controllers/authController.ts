import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../prisma';
import { AuthenticatedRequest } from '../middleware/auth';
import { getCoordsForPincode } from '../services/geoService';

const JWT_SECRET = process.env.JWT_SECRET || 'kudha_secure_jwt_dev_secret_key_mumbai_2026_xyz987';

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) return digits.slice(-10);
  return digits;
}

function signToken(user: { id: string; role: string }) {
  return jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

function formatUser(user: any) {
  return {
    id: user.id,
    userCode: user.userCode,
    role: user.role,
    fullName: user.fullName,
    phone: user.phone,
    email: user.email,
    area: user.area,
    pincode: user.pincode,
    address: user.address,
    savedAddresses: user.savedAddresses || [],
    dealerId: user.dealerProfile?.id,
    dealerProfile: user.dealerProfile || undefined,
  };
}

// ==========================================
// 1. CUSTOMER AUTH (Mobile + PIN / OTP-ready)
// ==========================================
const customerRegisterSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  phone: z.string().min(10, 'Valid 10-digit mobile number is required'),
  password: z.string().min(4, 'PIN/Password must be at least 4 characters'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  area: z.string().min(2, 'Area / locality is required'),
  address: z.string().min(5, 'Household address is required'),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
});

export const registerCustomer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = customerRegisterSchema.parse(req.body);
    const cleanPhone = normalizePhone(data.phone);
    if (cleanPhone.length !== 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    const existing = await prisma.user.findUnique({ where: { phone: cleanPhone } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this mobile number already exists. Please sign in.' });
    }

    const count = await prisma.user.count({ where: { role: 'CUSTOMER' } });
    const userCode = `CUST-${1001 + count}`;
    const passwordHash = await bcrypt.hash(data.password, 10);
    const coords = getCoordsForPincode(data.pincode);

    const user = await prisma.user.create({
      data: {
        userCode,
        role: 'CUSTOMER',
        fullName: data.fullName.trim(),
        phone: cleanPhone,
        passwordHash,
        pincode: data.pincode.trim(),
        area: data.area.trim(),
        address: data.address.trim(),
        savedAddresses: {
          create: {
            label: 'Home',
            fullAddress: data.address.trim(),
            area: data.area.trim(),
            pincode: data.pincode.trim(),
            latitude: typeof data.latitude === 'number' ? data.latitude : coords.lat,
            longitude: typeof data.longitude === 'number' ? data.longitude : coords.lng,
            isDefault: true,
          },
        },
      },
      include: { savedAddresses: true },
    });

    const token = signToken(user);
    res.status(201).json({
      message: 'Welcome to KUDHA! Your household account is ready.',
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

const customerLoginSchema = z.object({
  phone: z.string().min(10, 'Enter your 10-digit mobile number'),
  password: z.string().min(1, 'PIN or Password is required'),
});

export const loginCustomer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = customerLoginSchema.parse(req.body);
    const cleanPhone = normalizePhone(data.phone);

    const user = await prisma.user.findUnique({
      where: { phone: cleanPhone },
      include: { savedAddresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] } },
    });

    if (!user || !user.isActive || user.role !== 'CUSTOMER') {
      return res.status(401).json({ error: 'Invalid mobile number or PIN/password.' });
    }

    const ok = await bcrypt.compare(data.password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid mobile number or PIN/password.' });
    }

    const token = signToken(user);
    res.json({
      message: `Welcome back, ${user.fullName}!`,
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================
// 2. DEALER AUTH (Raddi Wala Registration & Login)
// ==========================================
const dealerRegisterSchema = z.object({
  ownerName: z.string().min(2, 'Owner name is required'),
  businessName: z.string().min(2, 'Business / shop name is required'),
  phone: z.string().min(10, 'Valid 10-digit phone number is required'),
  email: z.string().email('Valid email address is required').optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  shopAddress: z.string().min(5, 'Shop address is required'),
  area: z.string().min(2, 'Area is required'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  serviceRadiusKm: z.coerce.number().min(1).max(25).default(6),
  workingHours: z.string().min(3).default('8:30 AM – 7:30 PM'),
  identityDocRef: z.string().optional(),
  businessDocRef: z.string().optional(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
});

export const registerDealer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = dealerRegisterSchema.parse(req.body);
    const cleanPhone = normalizePhone(data.phone);
    if (cleanPhone.length !== 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
    }

    const existing = await prisma.user.findUnique({ where: { phone: cleanPhone } });
    if (existing) {
      return res.status(409).json({ error: 'A user with this phone number already exists.' });
    }

    const emailVal = data.email ? data.email.trim().toLowerCase() : null;
    if (emailVal) {
      const existingEmail = await prisma.user.findUnique({ where: { email: emailVal } });
      if (existingEmail) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
    }

    const count = await prisma.user.count({ where: { role: 'DEALER' } });
    const userCode = `DLR-${2001 + count}`;
    const passwordHash = await bcrypt.hash(data.password, 10);
    const coords = getCoordsForPincode(data.pincode);

    const categories = await prisma.scrapCategory.findMany({ where: { isActive: true } });

    const user = await prisma.user.create({
      data: {
        userCode,
        role: 'DEALER',
        fullName: data.ownerName.trim(),
        phone: cleanPhone,
        email: emailVal,
        passwordHash,
        area: data.area.trim(),
        pincode: data.pincode.trim(),
        address: data.shopAddress.trim(),
        dealerProfile: {
          create: {
            businessName: data.businessName.trim(),
            ownerName: data.ownerName.trim(),
            phone: cleanPhone,
            email: emailVal,
            shopAddress: data.shopAddress.trim(),
            area: data.area.trim(),
            pincode: data.pincode.trim(),
            latitude: typeof data.latitude === 'number' ? data.latitude : coords.lat,
            longitude: typeof data.longitude === 'number' ? data.longitude : coords.lng,
            serviceRadiusKm: data.serviceRadiusKm,
            workingHours: data.workingHours,
            identityDocRef: data.identityDocRef?.trim() || null,
            businessDocRef: data.businessDocRef?.trim() || null,
            // Honest verification: new signups start unverified until docs are reviewed
            isVerified: false,
            isDemo: false,
            isAvailable: true,
            prices: {
              create: categories.map((c) => ({
                scrapCategoryId: c.id,
                pricePerUnit: c.sampleRate,
                isAccepted: true,
              })),
            },
          },
        },
      },
      include: { dealerProfile: true },
    });

    const token = signToken(user);
    res.status(201).json({
      message: 'Dealer account created! Update your daily scrap prices to start receiving requests.',
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

const dealerLoginSchema = z.object({
  identifier: z.string().min(3, 'Enter your mobile number or email'),
  password: z.string().min(1, 'Password is required'),
});

export const loginDealer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = dealerLoginSchema.parse(req.body);
    const trimmed = data.identifier.trim();
    const digits = normalizePhone(trimmed);

    const user = await prisma.user.findFirst({
      where: {
        role: 'DEALER',
        OR: [
          ...(digits.length === 10 ? [{ phone: digits }] : []),
          { email: trimmed.toLowerCase() },
        ],
      },
      include: { dealerProfile: true },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid dealer credentials.' });
    }

    const ok = await bcrypt.compare(data.password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid dealer credentials.' });
    }

    const token = signToken(user);
    res.json({
      message: `Welcome back, ${user.dealerProfile?.businessName || user.fullName}!`,
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        savedAddresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] },
        dealerProfile: true,
      },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: formatUser(user) });
  } catch (err) {
    next(err);
  }
};

// ==========================================
// 3. MULTIPLE SAVED HOUSEHOLD ADDRESSES
// ==========================================
const addressSchema = z.object({
  label: z.string().min(1, 'Label is required (e.g. Home, Parents)'),
  fullAddress: z.string().min(5, 'Full address is required'),
  area: z.string().min(2, 'Area is required'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  isDefault: z.boolean().optional(),
});

export const getSavedAddresses = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const addresses = await prisma.savedAddress.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ addresses });
  } catch (err) {
    next(err);
  }
};

export const addSavedAddress = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = addressSchema.parse(req.body);
    const coords = getCoordsForPincode(data.pincode);

    if (data.isDefault) {
      await prisma.savedAddress.updateMany({
        where: { userId: req.user!.id },
        data: { isDefault: false },
      });
    }

    const address = await prisma.savedAddress.create({
      data: {
        userId: req.user!.id,
        label: data.label.trim(),
        fullAddress: data.fullAddress.trim(),
        area: data.area.trim(),
        pincode: data.pincode.trim(),
        latitude: data.latitude ?? coords.lat,
        longitude: data.longitude ?? coords.lng,
        isDefault: Boolean(data.isDefault),
      },
    });

    res.status(201).json({ address });
  } catch (err) {
    next(err);
  }
};

export const setDefaultAddress = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const addr = await prisma.savedAddress.findUnique({ where: { id } });
    if (!addr || addr.userId !== req.user!.id) {
      return res.status(404).json({ error: 'Address not found' });
    }

    await prisma.savedAddress.updateMany({
      where: { userId: req.user!.id },
      data: { isDefault: false },
    });

    const updated = await prisma.savedAddress.update({
      where: { id },
      data: { isDefault: true },
    });

    res.json({ address: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteSavedAddress = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const addr = await prisma.savedAddress.findUnique({ where: { id } });
    if (!addr || addr.userId !== req.user!.id) {
      return res.status(404).json({ error: 'Address not found' });
    }

    await prisma.savedAddress.delete({ where: { id } });
    res.json({ message: 'Address removed' });
  } catch (err) {
    next(err);
  }
};
