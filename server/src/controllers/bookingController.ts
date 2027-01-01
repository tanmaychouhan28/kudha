import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { AuthenticatedRequest } from '../middleware/auth';
import { getCoordsForPincode, calculateDistanceKm } from '../services/geoService';

const createBookingSchema = z.object({
  dealerId: z.string().min(1, 'Dealer is required'),
  items: z
    .array(
      z.object({
        categoryId: z.string().min(1),
        quantity: z.number().nonnegative().optional().nullable(),
      })
    )
    .min(1, 'Select at least one household scrap category'),
  photos: z.array(z.string()).max(5).optional().default([]),
  pickupAddress: z.string().min(5, 'Pickup address is required'),
  area: z.string().optional(),
  userPincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  lat: z.number().optional(),
  lng: z.number().optional(),
  pickupType: z.enum(['ASAP', 'LATER', 'CUSTOM']).default('ASAP'),
  scheduledDate: z.string().optional().nullable(),
  scheduledTime: z.string().optional().nullable(),
  userNotes: z.string().optional().nullable(),
  userLat: z.number().optional().nullable(),
  userLng: z.number().optional().nullable(),
});

export const createBooking = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = createBookingSchema.parse(req.body);

    const dealer = await prisma.dealer.findUnique({
      where: { id: data.dealerId },
      include: {
        prices: {
          where: { isAccepted: true },
          include: { scrapCategory: true },
        },
      },
    });

    if (!dealer || !dealer.isAvailable) {
      return res.status(404).json({ error: 'Selected dealer is not currently available.' });
    }

    const hasActiveSubscription =
      dealer.subscriptionStatus === 'ACTIVE' &&
      dealer.subscriptionExpiresAt &&
      dealer.subscriptionExpiresAt.getTime() > Date.now();
    if (!hasActiveSubscription) {
      return res.status(403).json({
        error: "This dealer's shop is currently unlisted (active subscription required).",
      });
    }

    const fallbackCoords = getCoordsForPincode(data.userPincode);
    const inputLat = typeof data.lat === 'number' ? data.lat : data.userLat;
    const inputLng = typeof data.lng === 'number' ? data.lng : data.userLng;
    const userLat = typeof inputLat === 'number' ? inputLat : fallbackCoords.lat;
    const userLng = typeof inputLng === 'number' ? inputLng : fallbackCoords.lng;
    const distanceKm = calculateDistanceKm(userLat, userLng, dealer.latitude, dealer.longitude);

    if (distanceKm > dealer.serviceRadiusKm) {
      return res.status(400).json({
        error: `This dealer only serves within ${dealer.serviceRadiusKm} km (${distanceKm} km away).`,
      });
    }

    // Reject past custom dates
    const todayStr = new Date().toISOString().slice(0, 10);
    if (data.pickupType === 'CUSTOM' && data.scheduledDate && data.scheduledDate < todayStr) {
      return res.status(400).json({ error: 'Pickup date cannot be in the past.' });
    }

    // Prevent duplicate active bookings for same customer + dealer created recently
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    const recentDuplicate = await prisma.booking.findFirst({
      where: {
        userId: req.user!.id,
        dealerId: dealer.id,
        status: 'REQUEST_SENT',
        pickupAddress: data.pickupAddress.trim(),
        createdAt: { gte: twoMinutesAgo },
      },
    });
    if (recentDuplicate) {
      return res.status(409).json({
        error: `Duplicate booking prevented. Request ${recentDuplicate.bookingNumber} is already sent.`,
      });
    }

    // Snapshot unit-aware items with dealer's quoted prices
    const snapshotItems = data.items.map((it) => {
      const priceRec = dealer.prices.find((p) => p.scrapCategoryId === it.categoryId);
      const cat = priceRec?.scrapCategory;
      if (!priceRec || !cat) {
        return {
          categoryId: it.categoryId,
          code: 'UNKNOWN',
          name: 'Household Item',
          unitType: 'custom',
          unitLabel: 'Custom quotation',
          quantity: it.quantity ?? null,
          pricePerUnit: null,
          lineTotal: null,
        };
      }
      const isCustom = cat.unitType === 'custom' || priceRec.pricePerUnit === null;
      const qty = typeof it.quantity === 'number' && it.quantity > 0 ? it.quantity : null;
      const lineTotal =
        !isCustom && qty !== null && priceRec.pricePerUnit !== null
          ? Math.round(qty * priceRec.pricePerUnit * 100) / 100
          : null;

      return {
        categoryId: cat.id,
        code: cat.code,
        name: cat.name,
        unitType: cat.unitType,
        unitLabel: cat.unitLabel,
        quantity: qty,
        pricePerUnit: priceRec.pricePerUnit,
        lineTotal,
      };
    });

    const pricedTotals = snapshotItems
      .map((s) => s.lineTotal)
      .filter((v): v is number => typeof v === 'number');
    const estimatedTotal =
      pricedTotals.length > 0
        ? Math.round(pricedTotals.reduce((a, b) => a + b, 0) * 100) / 100
        : null;

    const scrapRequest = await prisma.scrapRequest.create({
      data: {
        userId: req.user!.id,
        itemsJson: JSON.stringify(snapshotItems),
        photosJson: JSON.stringify(data.photos || []),
        pickupAddress: data.pickupAddress.trim(),
        area: data.area?.trim() || fallbackCoords.area,
        pincode: data.userPincode.trim(),
        latitude: userLat,
        longitude: userLng,
        notes: data.userNotes?.trim() || null,
      },
    });

    const count = await prisma.booking.count();
    const rand = Math.floor(100 + Math.random() * 900);
    const bookingNumber = `KDH-${new Date().getFullYear()}-${String(1001 + count).padStart(4, '0')}-${rand}`;

    const effectiveDate =
      data.pickupType === 'LATER'
        ? data.scheduledDate || todayStr
        : data.scheduledDate || null;

    const booking = await prisma.booking.create({
      data: {
        bookingNumber,
        userId: req.user!.id,
        dealerId: dealer.id,
        scrapRequestId: scrapRequest.id,
        itemsJson: JSON.stringify(snapshotItems),
        photosJson: JSON.stringify(data.photos || []),
        pickupAddress: data.pickupAddress.trim(),
        userPincode: data.userPincode.trim(),
        distanceKm,
        pickupType: data.pickupType,
        scheduledDate: effectiveDate,
        scheduledTime: data.scheduledTime || null,
        estimatedTotal,
        status: 'REQUEST_SENT',
        userNotes: data.userNotes?.trim() || null,
      },
      include: {
        dealer: {
          select: {
            id: true,
            businessName: true,
            ownerName: true,
            area: true,
            pincode: true,
            workingHours: true,
            isVerified: true,
            isDemo: true,
            latitude: true,
            longitude: true,
          },
        },
        review: true,
      },
    });

    res.status(201).json({
      message: `Pickup request ${bookingNumber} sent to ${dealer.businessName}.`,
      booking: formatBookingForClient(booking, false),
    });
  } catch (err) {
    next(err);
  }
};

function formatBookingForClient(b: any, includeDealerPhone: boolean) {
  let items = [];
  let photos = [];
  try {
    items = JSON.parse(b.itemsJson || '[]');
  } catch {
    items = [];
  }
  try {
    photos = JSON.parse(b.photosJson || '[]');
  } catch {
    photos = [];
  }

  return {
    id: b.id,
    bookingNumber: b.bookingNumber,
    userId: b.userId,
    dealerId: b.dealerId,
    items,
    photos,
    pickupAddress: b.pickupAddress,
    userPincode: b.userPincode,
    distanceKm: b.distanceKm,
    pickupType: b.pickupType,
    scheduledDate: b.scheduledDate,
    scheduledTime: b.scheduledTime,
    estimatedTotal: b.estimatedTotal,
    finalAmount: b.finalAmount,
    etaMinutes: b.etaMinutes,
    status: b.status,
    userNotes: b.userNotes,
    dealerNotes: b.dealerNotes,
    rejectionReason: b.rejectionReason,
    acceptedAt: b.acceptedAt,
    completedAt: b.completedAt,
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
    dealer: b.dealer
      ? {
          id: b.dealer.id,
          businessName: b.dealer.businessName,
          ownerName: b.dealer.ownerName,
          phone: includeDealerPhone ? b.dealer.phone : undefined,
          shopAddress: b.dealer.shopAddress,
          area: b.dealer.area,
          pincode: b.dealer.pincode,
          workingHours: b.dealer.workingHours,
          isVerified: b.dealer.isVerified,
          isDemo: b.dealer.isDemo,
          latitude: b.dealer.latitude,
          longitude: b.dealer.longitude,
        }
      : undefined,
    review: b.review || null,
    messageCount: b._count?.messages ?? undefined,
  };
}

export const getMyBookings = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user!.id },
      include: {
        dealer: true,
        review: true,
        _count: { select: { messages: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const acceptedStatuses = [
      'DEALER_ACCEPTED',
      'DEALER_ON_THE_WAY',
      'ARRIVING_SOON',
      'SCRAP_COLLECTED',
      'COMPLETED',
    ];

    res.json({
      bookings: bookings.map((b) =>
        formatBookingForClient(b, acceptedStatuses.includes(b.status))
      ),
    });
  } catch (err) {
    next(err);
  }
};

export const cancelBooking = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking || booking.userId !== req.user!.id) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (['COMPLETED', 'SCRAP_COLLECTED', 'CANCELLED', 'REJECTED'].includes(booking.status)) {
      return res.status(400).json({ error: 'This booking can no longer be cancelled.' });
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });

    if (['DEALER_ACCEPTED', 'DEALER_ON_THE_WAY', 'ARRIVING_SOON'].includes(booking.status)) {
      await prisma.message.create({
        data: {
          bookingId: id,
          senderUserId: req.user!.id,
          senderRole: 'CUSTOMER',
          body: 'Status Update: Customer cancelled this pickup request.',
        },
      });
    }

    res.json({ message: 'Booking cancelled.', booking: updated });
  } catch (err) {
    next(err);
  }
};

const rescheduleSchema = z.object({
  pickupType: z.enum(['ASAP', 'LATER', 'CUSTOM']).default('CUSTOM'),
  scheduledDate: z.string().min(1, 'Preferred date is required'),
  scheduledTime: z.string().min(1, 'Preferred time is required'),
});

export const rescheduleBooking = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const data = rescheduleSchema.parse(req.body);
    const booking = await prisma.booking.findUnique({ where: { id } });

    if (!booking || booking.userId !== req.user!.id) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (['COMPLETED', 'SCRAP_COLLECTED', 'CANCELLED', 'REJECTED'].includes(booking.status)) {
      return res.status(400).json({ error: 'This booking cannot be rescheduled.' });
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    if (data.scheduledDate < todayStr) {
      return res.status(400).json({ error: 'Please select today or a future pickup date.' });
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: {
        pickupType: data.pickupType,
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
      },
    });

    if (['DEALER_ACCEPTED', 'DEALER_ON_THE_WAY', 'ARRIVING_SOON'].includes(booking.status)) {
      await prisma.message.create({
        data: {
          bookingId: id,
          senderUserId: req.user!.id,
          senderRole: 'CUSTOMER',
          body: `Status Update: Customer rescheduled pickup to ${data.scheduledDate} at ${data.scheduledTime}.`,
        },
      });
    }

    res.json({ message: 'Pickup time updated.', booking: updated });
  } catch (err) {
    next(err);
  }
};

// In-app Chat (Enabled once dealer accepts!)
const CHAT_ALLOWED_STATUSES = [
  'DEALER_ACCEPTED',
  'DEALER_ON_THE_WAY',
  'ARRIVING_SOON',
  'SCRAP_COLLECTED',
  'COMPLETED',
];

export const getBookingMessages = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const isCustomer = booking.userId === req.user!.id;
    const isDealer = req.user!.dealerId && booking.dealerId === req.user!.dealerId;
    if (!isCustomer && !isDealer) {
      return res.status(403).json({ error: 'Not authorized to view this chat.' });
    }

    if (!CHAT_ALLOWED_STATUSES.includes(booking.status)) {
      return res.json({ messages: [], locked: true });
    }

    const messages = await prisma.message.findMany({
      where: { bookingId: id },
      include: { senderUser: { select: { fullName: true } } },
      orderBy: { createdAt: 'asc' },
    });

    res.json({
      locked: false,
      messages: messages.map((m) => ({
        id: m.id,
        bookingId: m.bookingId,
        senderUserId: m.senderUserId,
        senderRole: m.senderRole,
        senderName: m.senderUser.fullName,
        body: m.body,
        createdAt: m.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
};

const messageSchema = z.object({
  body: z.string().min(1, 'Message cannot be empty').max(500),
});

export const sendBookingMessage = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const data = messageSchema.parse(req.body);
    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const isCustomer = booking.userId === req.user!.id;
    const isDealer = req.user!.dealerId && booking.dealerId === req.user!.dealerId;
    if (!isCustomer && !isDealer) {
      return res.status(403).json({ error: 'Not authorized to message on this booking.' });
    }

    if (!CHAT_ALLOWED_STATUSES.includes(booking.status)) {
      return res.status(400).json({ error: 'Chat unlocks after the dealer accepts the request.' });
    }

    const message = await prisma.message.create({
      data: {
        bookingId: id,
        senderUserId: req.user!.id,
        senderRole: isDealer ? 'DEALER' : 'CUSTOMER',
        body: data.body.trim(),
      },
      include: { senderUser: { select: { fullName: true } } },
    });

    res.status(201).json({
      message: {
        id: message.id,
        bookingId: message.bookingId,
        senderUserId: message.senderUserId,
        senderRole: message.senderRole,
        senderName: message.senderUser.fullName,
        body: message.body,
        createdAt: message.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(400).optional(),
});

export const submitReview = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const data = reviewSchema.parse(req.body);

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { review: true },
    });
    if (!booking || booking.userId !== req.user!.id) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.status !== 'COMPLETED') {
      return res.status(400).json({ error: 'Reviews can be submitted after pickup is completed.' });
    }
    if (booking.review) {
      return res.status(409).json({ error: 'You have already reviewed this pickup.' });
    }

    const review = await prisma.review.create({
      data: {
        bookingId: booking.id,
        dealerId: booking.dealerId,
        userId: req.user!.id,
        rating: data.rating,
        comment: data.comment?.trim() || null,
      },
    });

    res.status(201).json({ message: 'Thank you for your review!', review });
  } catch (err) {
    next(err);
  }
};
