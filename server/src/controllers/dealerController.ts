import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { AuthenticatedRequest } from '../middleware/auth';
import { getCoordsForPincode } from '../services/geoService';

export const getDealerDashboard = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const dealerId = req.user!.dealerId;
    if (!dealerId) return res.status(404).json({ error: 'Dealer profile not found' });

    const dealer = await prisma.dealer.findUnique({
      where: { id: dealerId },
      include: {
        prices: true,
        reviews: {
          include: { user: { select: { fullName: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!dealer) return res.status(404).json({ error: 'Dealer not found' });

    const categories = await prisma.scrapCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    const priceMatrix = categories.map((cat) => {
      const existing = dealer.prices.find((p) => p.scrapCategoryId === cat.id);
      return {
        scrapCategoryId: cat.id,
        code: cat.code,
        name: cat.name,
        description: cat.description,
        unitType: cat.unitType,
        unitLabel: cat.unitLabel,
        sampleRate: cat.sampleRate,
        isAccepted: existing ? existing.isAccepted : true,
        pricePerUnit: existing ? existing.pricePerUnit : cat.sampleRate,
        updatedAt: existing?.updatedAt || null,
      };
    });

    const rawBookings = await prisma.booking.findMany({
      where: { dealerId },
      include: {
        user: { select: { id: true, userCode: true, fullName: true, phone: true, area: true, pincode: true } },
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

    const bookings = rawBookings.map((b) => {
      const canSeeCustomerContact = acceptedStatuses.includes(b.status);
      let items = [];
      let photos = [];
      try { items = JSON.parse(b.itemsJson || '[]'); } catch { items = []; }
      try { photos = JSON.parse(b.photosJson || '[]'); } catch { photos = []; }

      return {
        id: b.id,
        bookingNumber: b.bookingNumber,
        items,
        photos,
        // Protect customer address & phone until booking is accepted!
        pickupAddress: canSeeCustomerContact ? b.pickupAddress : `${b.user.area || 'Nearby'} (PIN ${b.userPincode}) — unlocked after accept`,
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
        customer: {
          fullName: b.user.fullName,
          phone: canSeeCustomerContact ? b.user.phone : undefined,
          area: b.user.area,
        },
        review: b.review,
        messageCount: b._count.messages,
      };
    });

    const reviewCount = dealer.reviews.length;
    const avgRating =
      reviewCount > 0
        ? Math.round((dealer.reviews.reduce((s, r) => s + r.rating, 0) / reviewCount) * 10) / 10
        : null;

    const todayStr = new Date().toISOString().slice(0, 10);

    const completedBookings = bookings.filter((b) => b.status === 'COMPLETED');
    const totalDirectPayout = Math.round(
      completedBookings.reduce((sum, b) => sum + Number(b.finalAmount ?? b.estimatedTotal ?? 0), 0)
    );

    // Group completed payouts by date for the last 7 days (real DB data)
    const dailyMap: Record<string, { label: string; payout: number; pickups: number }> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyMap[key] = {
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        payout: 0,
        pickups: 0,
      };
    }
    completedBookings.forEach((b) => {
      const key = (b.completedAt || b.createdAt).toISOString().slice(0, 10);
      if (dailyMap[key]) {
        dailyMap[key].payout += Math.round(Number(b.finalAmount ?? b.estimatedTotal ?? 0));
        dailyMap[key].pickups += 1;
      }
    });
    const earningsChart = Object.values(dailyMap);

    // Check subscription expiry dynamically
    const isSubExpired =
      dealer.subscriptionExpiresAt && dealer.subscriptionExpiresAt.getTime() < Date.now();
    const subscriptionStatus =
      dealer.subscriptionStatus === 'ACTIVE' && isSubExpired
        ? 'EXPIRED'
        : dealer.subscriptionStatus;

    const daysRemaining =
      subscriptionStatus === 'ACTIVE' && dealer.subscriptionExpiresAt
        ? Math.max(
            0,
            Math.ceil((dealer.subscriptionExpiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          )
        : 0;

    res.json({
      dealer: {
        id: dealer.id,
        businessName: dealer.businessName,
        ownerName: dealer.ownerName,
        phone: dealer.phone,
        email: dealer.email,
        shopAddress: dealer.shopAddress,
        area: dealer.area,
        pincode: dealer.pincode,
        serviceRadiusKm: dealer.serviceRadiusKm,
        workingHours: dealer.workingHours,
        identityDocRef: dealer.identityDocRef,
        businessDocRef: dealer.businessDocRef,
        isVerified: dealer.isVerified,
        isDemo: dealer.isDemo,
        isAvailable: dealer.isAvailable,
        subscriptionPlan: dealer.subscriptionPlan,
        subscriptionStatus,
        subscriptionFee: dealer.subscriptionFee,
        subscriptionStartedAt: dealer.subscriptionStartedAt,
        subscriptionExpiresAt: dealer.subscriptionExpiresAt,
        subscriptionRef: dealer.subscriptionRef,
        daysRemaining,
        avgRating,
        reviewCount,
      },
      summary: {
        newRequests: bookings.filter((b) => b.status === 'REQUEST_SENT').length,
        acceptedBookings: bookings.filter((b) =>
          ['DEALER_ACCEPTED', 'DEALER_ON_THE_WAY', 'ARRIVING_SOON', 'SCRAP_COLLECTED'].includes(b.status)
        ).length,
        todayCollections: bookings.filter(
          (b) =>
            (b.scheduledDate === todayStr || b.createdAt.toISOString().slice(0, 10) === todayStr) &&
            ['DEALER_ACCEPTED', 'DEALER_ON_THE_WAY', 'ARRIVING_SOON', 'SCRAP_COLLECTED', 'COMPLETED'].includes(b.status)
        ).length,
        completedOrders: completedBookings.length,
        totalDirectPayout,
        reviewCount,
        avgRating,
      },
      earningsChart,
      priceMatrix,
      bookings,
      reviews: dealer.reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        customerName: r.user.fullName,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
};

const updatePricesSchema = z.object({
  prices: z.array(
    z.object({
      scrapCategoryId: z.string().min(1),
      isAccepted: z.boolean(),
      pricePerUnit: z.number().nonnegative().nullable().optional(),
    })
  ),
});

export const updateDealerPrices = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const dealerId = req.user!.dealerId!;
    const data = updatePricesSchema.parse(req.body);

    for (const row of data.prices) {
      await prisma.dealerPrice.upsert({
        where: {
          dealerId_scrapCategoryId: {
            dealerId,
            scrapCategoryId: row.scrapCategoryId,
          },
        },
        create: {
          dealerId,
          scrapCategoryId: row.scrapCategoryId,
          isAccepted: row.isAccepted,
          pricePerUnit: row.pricePerUnit ?? null,
        },
        update: {
          isAccepted: row.isAccepted,
          pricePerUnit: row.pricePerUnit ?? null,
        },
      });
    }

    res.json({ message: 'Household scrap prices updated successfully.' });
  } catch (err) {
    next(err);
  }
};

const updateProfileSchema = z.object({
  businessName: z.string().min(2),
  shopAddress: z.string().min(5),
  area: z.string().min(2),
  pincode: z.string().regex(/^\d{6}$/),
  serviceRadiusKm: z.coerce.number().min(1).max(25),
  workingHours: z.string().min(3),
  isAvailable: z.boolean(),
  identityDocRef: z.string().optional().nullable(),
  businessDocRef: z.string().optional().nullable(),
});

export const updateDealerProfile = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const dealerId = req.user!.dealerId!;
    const data = updateProfileSchema.parse(req.body);
    const coords = getCoordsForPincode(data.pincode);

    const updated = await prisma.dealer.update({
      where: { id: dealerId },
      data: {
        businessName: data.businessName.trim(),
        shopAddress: data.shopAddress.trim(),
        area: data.area.trim(),
        pincode: data.pincode.trim(),
        latitude: coords.lat,
        longitude: coords.lng,
        serviceRadiusKm: data.serviceRadiusKm,
        workingHours: data.workingHours.trim(),
        isAvailable: data.isAvailable,
        identityDocRef: data.identityDocRef?.trim() || null,
        businessDocRef: data.businessDocRef?.trim() || null,
      },
    });

    res.json({ message: 'Dealer profile updated.', dealer: updated });
  } catch (err) {
    next(err);
  }
};

function buildDealerStatusMessage(
  status: string,
  etaMinutes?: number | null,
  finalAmount?: number | null,
  dealerNotes?: string | null
): string {
  const etaPart = etaMinutes ? ` Estimated arrival: ~${etaMinutes} min.` : '';
  const notePart = dealerNotes && dealerNotes.trim() ? ` Note: ${dealerNotes.trim()}` : '';
  const amountPart =
    finalAmount !== null && finalAmount !== undefined && Number.isFinite(Number(finalAmount))
      ? ` Final amount: ₹${Math.round(Number(finalAmount))}.`
      : '';

  switch (status) {
    case 'DEALER_ACCEPTED':
      return `Status Update: I have accepted your pickup request!${etaPart}${notePart}`;
    case 'DEALER_ON_THE_WAY':
      return `Status Update: I am on the way to your location.${etaPart}${notePart}`;
    case 'ARRIVING_SOON':
      return `Status Update: Arriving soon! Please keep your scrap ready.${etaPart}${notePart}`;
    case 'SCRAP_COLLECTED':
      return `Status Update: Scrap has been collected and weighed.${amountPart}${notePart}`;
    case 'COMPLETED':
      return `Status Update: Pickup completed! Thank you for recycling with KUDHA.${amountPart}${notePart}`;
    default:
      return `Status Update: Booking status changed to ${status.replace(/_/g, ' ')}.${notePart}`;
  }
}

const ALLOWED_STATUS_TRANSITIONS: Record<string, string[]> = {
  DEALER_ACCEPTED: ['DEALER_ACCEPTED', 'DEALER_ON_THE_WAY', 'ARRIVING_SOON', 'SCRAP_COLLECTED', 'COMPLETED'],
  DEALER_ON_THE_WAY: ['DEALER_ON_THE_WAY', 'ARRIVING_SOON', 'SCRAP_COLLECTED', 'COMPLETED'],
  ARRIVING_SOON: ['ARRIVING_SOON', 'SCRAP_COLLECTED', 'COMPLETED'],
  SCRAP_COLLECTED: ['SCRAP_COLLECTED', 'COMPLETED'],
};

export const acceptBooking = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const dealerId = req.user!.dealerId!;
    const { id } = req.params;
    const rawEta = req.body?.etaMinutes ? Number(req.body.etaMinutes) : 30;
    const clampedEta = Math.max(5, Math.min(240, Number.isFinite(rawEta) ? rawEta : 30));

    const dealer = await prisma.dealer.findUnique({ where: { id: dealerId } });
    const hasActiveSub =
      dealer &&
      dealer.subscriptionStatus === 'ACTIVE' &&
      dealer.subscriptionExpiresAt &&
      dealer.subscriptionExpiresAt.getTime() > Date.now();
    if (!hasActiveSub) {
      return res.status(403).json({
        error: 'An active Monthly (₹1,111) or Yearly (₹11,111) subscription is required to accept pickups.',
      });
    }

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking || booking.dealerId !== dealerId) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.status !== 'REQUEST_SENT') {
      return res.status(400).json({ error: 'Only pending requests can be accepted.' });
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: {
        status: 'DEALER_ACCEPTED',
        acceptedAt: new Date(),
        etaMinutes: clampedEta,
      },
    });

    // Automatically notify the customer in chat
    await prisma.message.create({
      data: {
        bookingId: id,
        senderUserId: req.user!.id,
        senderRole: 'DEALER',
        body: buildDealerStatusMessage('DEALER_ACCEPTED', clampedEta),
      },
    });

    res.json({
      message: 'Booking accepted! Customer notified in chat & address unlocked.',
      booking: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const rejectBooking = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const dealerId = req.user!.dealerId!;
    const { id } = req.params;
    const reason = String(req.body?.reason || 'Not available for this slot').trim();

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking || booking.dealerId !== dealerId) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.status !== 'REQUEST_SENT') {
      return res.status(400).json({ error: 'Only pending requests can be rejected.' });
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: {
        status: 'REJECTED',
        rejectionReason: reason,
      },
    });

    res.json({ message: 'Request rejected.', booking: updated });
  } catch (err) {
    next(err);
  }
};

const statusUpdateSchema = z.object({
  status: z.enum([
    'DEALER_ACCEPTED',
    'DEALER_ON_THE_WAY',
    'ARRIVING_SOON',
    'SCRAP_COLLECTED',
    'COMPLETED',
  ]),
  etaMinutes: z.coerce.number().min(1).max(240).optional().nullable(),
  finalAmount: z.coerce.number().nonnegative().optional().nullable(),
  dealerNotes: z.string().optional(),
});

export const updateBookingStatus = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const dealerId = req.user!.dealerId!;
    const { id } = req.params;
    const data = statusUpdateSchema.parse(req.body);

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking || booking.dealerId !== dealerId) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[booking.status];
    if (!allowedNext) {
      return res.status(400).json({
        error: `Cannot update a booking in ${booking.status.replace(/_/g, ' ')} state.`,
      });
    }
    if (!allowedNext.includes(data.status)) {
      return res.status(400).json({
        error: `Cannot move booking backwards from ${booking.status.replace(/_/g, ' ')} to ${data.status.replace(/_/g, ' ')}.`,
      });
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: {
        status: data.status,
        etaMinutes: data.etaMinutes !== undefined ? data.etaMinutes : booking.etaMinutes,
        finalAmount: data.finalAmount !== undefined ? data.finalAmount : booking.finalAmount,
        dealerNotes: data.dealerNotes !== undefined ? data.dealerNotes.trim() : booking.dealerNotes,
        completedAt: data.status === 'COMPLETED' ? new Date() : booking.completedAt,
      },
    });

    // Automatically post a status update message into the booking chat
    const statusChanged = data.status !== booking.status;
    const etaChanged = data.etaMinutes !== undefined && data.etaMinutes !== booking.etaMinutes;
    const noteAdded = Boolean(data.dealerNotes && data.dealerNotes.trim() && data.dealerNotes.trim() !== (booking.dealerNotes || ''));
    const amountAdded =
      data.finalAmount !== undefined &&
      data.finalAmount !== null &&
      data.finalAmount !== booking.finalAmount;

    if (statusChanged || etaChanged || noteAdded || amountAdded) {
      await prisma.message.create({
        data: {
          bookingId: id,
          senderUserId: req.user!.id,
          senderRole: 'DEALER',
          body: buildDealerStatusMessage(
            data.status,
            updated.etaMinutes,
            updated.finalAmount,
            data.dealerNotes
          ),
        },
      });
    }

    res.json({
      message: `Booking status updated to ${data.status.replace(/_/g, ' ')} & sent in chat.`,
      booking: updated,
    });
  } catch (err) {
    next(err);
  }
};

// Dealer Subscription (Revenue Model: ₹1,111 / month or ₹11,111 / year — 0% commission on payouts)
const SUBSCRIPTION_PLANS = {
  MONTHLY: { fee: 1111, days: 30, label: 'Monthly Plan' },
  YEARLY: { fee: 11111, days: 365, label: 'Yearly Plan' },
} as const;

const subscriptionSchema = z.object({
  plan: z.enum(['MONTHLY', 'YEARLY']),
});

export const activateDealerSubscription = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const dealerId = req.user!.dealerId!;
    const { plan } = subscriptionSchema.parse(req.body);
    const cfg = SUBSCRIPTION_PLANS[plan];

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + cfg.days * 24 * 60 * 60 * 1000);
    const ref = `DEMO-SUB-${plan}-${Date.now().toString().slice(-6)}`;

    const updated = await prisma.dealer.update({
      where: { id: dealerId },
      data: {
        subscriptionPlan: plan,
        subscriptionStatus: 'ACTIVE',
        subscriptionFee: cfg.fee,
        subscriptionStartedAt: startedAt,
        subscriptionExpiresAt: expiresAt,
        subscriptionRef: ref,
      },
    });

    res.json({
      message: `${cfg.label} (₹${cfg.fee.toLocaleString('en-IN')}) activated for demo! Zero commission on direct payouts.`,
      dealer: updated,
    });
  } catch (err) {
    next(err);
  }
};
