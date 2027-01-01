import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  registerCustomer,
  loginCustomer,
  registerDealer,
  loginDealer,
  getMe,
  getSavedAddresses,
  addSavedAddress,
  setDefaultAddress,
  deleteSavedAddress,
} from '../controllers/authController';
import {
  getHouseholdCategories,
  handlePhotoUpload,
  discoverDealers,
  getDealerProfile,
} from '../controllers/scrapController';
import {
  createBooking,
  getMyBookings,
  cancelBooking,
  rescheduleBooking,
  getBookingMessages,
  sendBookingMessage,
  submitReview,
} from '../controllers/bookingController';
import {
  getDealerDashboard,
  updateDealerPrices,
  updateDealerProfile,
  acceptBooking,
  rejectBooking,
  updateBookingStatus,
  activateDealerSubscription,
} from '../controllers/dealerController';
import { authenticate, requireRole } from '../middleware/auth';

const uploadsDir = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `scrap-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, and WEBP images are supported.'));
  },
});

const uploadScrapPhotos = (req: any, res: any, next: any) => {
  upload.array('photos', 5)(req, res, (err: any) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Each photo must be smaller than 5 MB.' });
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ error: 'You can upload up to 5 photos at a time.' });
      }
      return res.status(400).json({ error: err.message || 'Could not upload photo.' });
    }
    next();
  });
};

const router = Router();

// 1. Auth & Profile
router.post('/auth/customer/register', registerCustomer);
router.post('/auth/customer/login', loginCustomer);
router.post('/auth/dealer/register', registerDealer);
router.post('/auth/dealer/login', loginDealer);
router.get('/auth/me', authenticate, getMe);

// Multiple saved household addresses
router.get('/customer/addresses', authenticate, requireRole(['CUSTOMER']), getSavedAddresses);
router.post('/customer/addresses', authenticate, requireRole(['CUSTOMER']), addSavedAddress);
router.patch('/customer/addresses/:id/default', authenticate, requireRole(['CUSTOMER']), setDefaultAddress);
router.delete('/customer/addresses/:id', authenticate, requireRole(['CUSTOMER']), deleteSavedAddress);

// 2. Household Scrap Categories, Photo Upload & Dealer Discovery
router.get('/scrap/categories', getHouseholdCategories);
router.post('/scrap/upload-photos', uploadScrapPhotos, handlePhotoUpload);
router.post('/dealers/discover', discoverDealers);
router.get('/dealers/:id', getDealerProfile);

// 3. Bookings, Tracking, Chat & Reviews
router.post('/bookings', authenticate, requireRole(['CUSTOMER']), createBooking);
router.get('/bookings/my', authenticate, requireRole(['CUSTOMER']), getMyBookings);
router.patch('/bookings/:id/cancel', authenticate, requireRole(['CUSTOMER']), cancelBooking);
router.patch('/bookings/:id/reschedule', authenticate, requireRole(['CUSTOMER']), rescheduleBooking);
router.get('/bookings/:id/messages', authenticate, getBookingMessages);
router.post('/bookings/:id/messages', authenticate, sendBookingMessage);
router.post('/bookings/:id/review', authenticate, requireRole(['CUSTOMER']), submitReview);

// 4. Dealer Dashboard
router.get('/dealer/dashboard', authenticate, requireRole(['DEALER']), getDealerDashboard);
router.put('/dealer/prices', authenticate, requireRole(['DEALER']), updateDealerPrices);
router.put('/dealer/profile', authenticate, requireRole(['DEALER']), updateDealerProfile);
router.post('/dealer/bookings/:id/accept', authenticate, requireRole(['DEALER']), acceptBooking);
router.post('/dealer/bookings/:id/reject', authenticate, requireRole(['DEALER']), rejectBooking);
router.patch('/dealer/bookings/:id/status', authenticate, requireRole(['DEALER']), updateBookingStatus);
router.post('/dealer/subscription', authenticate, requireRole(['DEALER']), activateDealerSubscription);

export default router;
