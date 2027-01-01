import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import {
  getCoordsForPincode,
  calculateDistanceKm,
  SERVICEABLE_PINCODES,
} from '../services/geoService';

export const getHouseholdCategories = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await prisma.scrapCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    res.json({ categories, pincodes: SERVICEABLE_PINCODES });
  } catch (err) {
    next(err);
  }
};

export const handlePhotoUpload = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const files = (req.files as Express.Multer.File[]) || [];
    if (!files.length) {
      return res.status(400).json({ error: 'Please upload at least one JPG, PNG, or WEBP photo.' });
    }
    const urls = files.map((f) => `/uploads/${f.filename}`);
    res.status(201).json({ urls, photos: urls });
  } catch (err) {
    next(err);
  }
};

const discoverSchema = z.object({
  pincode: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  items: z
    .array(
      z.object({
        categoryId: z.string(),
        quantity: z.number().nonnegative().optional().nullable(),
      })
    )
    .optional(),
});

export const discoverDealers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = discoverSchema.parse(req.body || {});
    const pincode = (body.pincode || '401107').trim();
    const fallbackCoords = getCoordsForPincode(pincode);
    const inputLat = typeof body.lat === 'number' ? body.lat : body.latitude;
    const inputLng = typeof body.lng === 'number' ? body.lng : body.longitude;
    const userLat = typeof inputLat === 'number' ? inputLat : fallbackCoords.lat;
    const userLng = typeof inputLng === 'number' ? inputLng : fallbackCoords.lng;

    const requestedItems = body.items || [];
    const hasAnyQuantity = requestedItems.some((it) => typeof it.quantity === 'number' && it.quantity > 0);

    const now = new Date();
    const dealers = await prisma.dealer.findMany({
      where: {
        isAvailable: true,
        subscriptionStatus: 'ACTIVE',
        subscriptionExpiresAt: { gt: now },
      },
      include: {
        prices: {
          where: { isAccepted: true },
          include: { scrapCategory: true },
        },
        reviews: {
          orderBy: { createdAt: 'desc' },
          select: { id: true, rating: true, comment: true, createdAt: true },
        },
      },
    });

    const results = dealers
      .map((dealer) => {
        const distanceKm = calculateDistanceKm(userLat, userLng, dealer.latitude, dealer.longitude);
        const withinServiceArea = distanceKm <= dealer.serviceRadiusKm;

        // Honest rating computed solely from real Review rows
        const reviewCount = dealer.reviews.length;
        const avgRating =
          reviewCount > 0
            ? Math.round((dealer.reviews.reduce((s, r) => s + r.rating, 0) / reviewCount) * 10) / 10
            : null;

        // Estimate pickup ETA based on distance (honest heuristic label, NOT fake live tracking)
        const estimatedArrivalMinutes = Math.max(20, Math.round(15 + distanceKm * 10));

        // Build unit-aware line comparisons
        const itemComparisons = requestedItems.map((reqItem) => {
          const matched = dealer.prices.find((p) => p.scrapCategoryId === reqItem.categoryId);
          const cat = matched?.scrapCategory;
          if (!matched || !cat) {
            return {
              categoryId: reqItem.categoryId,
              accepted: false,
              unitType: null,
              unitLabel: null,
              pricePerUnit: null,
              quantity: reqItem.quantity ?? null,
              lineTotal: null,
            };
          }

          const isCustom = cat.unitType === 'custom' || matched.pricePerUnit === null;
          const qty = typeof reqItem.quantity === 'number' && reqItem.quantity > 0 ? reqItem.quantity : null;
          const lineTotal = !isCustom && qty !== null && matched.pricePerUnit !== null
            ? Math.round(qty * matched.pricePerUnit * 100) / 100
            : null;

          return {
            categoryId: cat.id,
            code: cat.code,
            name: cat.name,
            accepted: true,
            unitType: cat.unitType,
            unitLabel: cat.unitLabel,
            pricePerUnit: matched.pricePerUnit,
            quantity: qty,
            lineTotal,
          };
        });

        const pricedLineTotals = itemComparisons
          .map((l) => l.lineTotal)
          .filter((v): v is number => typeof v === 'number');

        const estimatedTotal =
          hasAnyQuantity && pricedLineTotals.length > 0
            ? Math.round(pricedLineTotals.reduce((a, b) => a + b, 0) * 100) / 100
            : null;

        const hasCustomItem = itemComparisons.some((l) => l.unitType === 'custom');
        const acceptedCount = itemComparisons.filter((l) => l.accepted).length;

        return {
          id: dealer.id,
          businessName: dealer.businessName,
          ownerName: dealer.ownerName,
          // Keep phone/address visible cleanly for customer discovery while protecting customer data
          shopAddress: dealer.shopAddress,
          area: dealer.area,
          pincode: dealer.pincode,
          latitude: dealer.latitude,
          longitude: dealer.longitude,
          serviceRadiusKm: dealer.serviceRadiusKm,
          workingHours: dealer.workingHours,
          profileImage: dealer.profileImage,
          isVerified: dealer.isVerified,
          isDemo: dealer.isDemo,
          isAvailable: dealer.isAvailable,
          distanceKm,
          withinServiceArea,
          estimatedArrivalMinutes,
          avgRating,
          reviewCount,
          estimatedTotal,
          hasCustomItem,
          acceptedCount,
          requestedCount: requestedItems.length,
          itemComparisons,
          prices: dealer.prices
            .sort((a, b) => a.scrapCategory.sortOrder - b.scrapCategory.sortOrder)
            .map((p) => ({
              id: p.id,
              scrapCategoryId: p.scrapCategoryId,
              code: p.scrapCategory.code,
              name: p.scrapCategory.name,
              unitType: p.scrapCategory.unitType,
              unitLabel: p.scrapCategory.unitLabel,
              pricePerUnit: p.pricePerUnit,
              isAccepted: p.isAccepted,
            })),
        };
      })
      // Strictly exclude dealers outside their active service area!
      .filter((d) => d.withinServiceArea);

    // Highlight best estimated total (preferring dealers who accept all requested items!)
    let bestPriceDealerId: string | null = null;
    let bestAcceptedCount = -1;
    let highestTotal = 0;
    for (const d of results) {
      if (d.estimatedTotal === null || d.estimatedTotal <= 0) continue;
      const isBetterCoverage = d.acceptedCount > bestAcceptedCount;
      const isSameCoverageHigherPrice =
        d.acceptedCount === bestAcceptedCount && d.estimatedTotal > highestTotal;
      if (isBetterCoverage || isSameCoverageHigherPrice) {
        bestAcceptedCount = d.acceptedCount;
        highestTotal = d.estimatedTotal;
        bestPriceDealerId = d.id;
      }
    }

    const enriched = results.map((d) => ({
      ...d,
      isBestPrice: bestPriceDealerId !== null && d.id === bestPriceDealerId,
    }));

    // Default sort: best total if quantities entered, otherwise nearest
    enriched.sort((a, b) => {
      if (bestPriceDealerId !== null) {
        const ta = a.estimatedTotal ?? 0;
        const tb = b.estimatedTotal ?? 0;
        if (tb !== ta) return tb - ta;
      }
      return a.distanceKm - b.distanceKm;
    });

    res.json({
      userCoords: { lat: userLat, lng: userLng, area: fallbackCoords.area, pincode },
      location: { lat: userLat, lng: userLng, area: fallbackCoords.area, pincode },
      dealers: enriched,
    });
  } catch (err) {
    next(err);
  }
};

export const getDealerProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const dealer = await prisma.dealer.findUnique({
      where: { id },
      include: {
        prices: {
          where: { isAccepted: true },
          include: { scrapCategory: true },
        },
        reviews: {
          include: {
            user: { select: { fullName: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!dealer) {
      return res.status(404).json({ error: 'Dealer not found' });
    }

    const reviewCount = dealer.reviews.length;
    const avgRating =
      reviewCount > 0
        ? Math.round((dealer.reviews.reduce((s, r) => s + r.rating, 0) / reviewCount) * 10) / 10
        : null;

    const isListed =
      dealer.isAvailable &&
      dealer.subscriptionStatus === 'ACTIVE' &&
      Boolean(dealer.subscriptionExpiresAt && dealer.subscriptionExpiresAt.getTime() > Date.now());

    res.json({
      dealer: {
        id: dealer.id,
        businessName: dealer.businessName,
        ownerName: dealer.ownerName,
        phone: dealer.phone,
        shopAddress: dealer.shopAddress,
        area: dealer.area,
        pincode: dealer.pincode,
        latitude: dealer.latitude,
        longitude: dealer.longitude,
        serviceRadiusKm: dealer.serviceRadiusKm,
        workingHours: dealer.workingHours,
        profileImage: dealer.profileImage,
        isVerified: dealer.isVerified,
        isDemo: dealer.isDemo,
        isAvailable: dealer.isAvailable,
        isListed,
        avgRating,
        reviewCount,
        prices: dealer.prices
          .sort((a, b) => a.scrapCategory.sortOrder - b.scrapCategory.sortOrder)
          .map((p) => ({
            id: p.id,
            scrapCategoryId: p.scrapCategoryId,
            code: p.scrapCategory.code,
            name: p.scrapCategory.name,
            unitType: p.scrapCategory.unitType,
            unitLabel: p.scrapCategory.unitLabel,
            pricePerUnit: p.pricePerUnit,
          })),
        reviews: dealer.reviews.map((r) => ({
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          customerName: r.user.fullName,
          createdAt: r.createdAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};
