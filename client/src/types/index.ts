export interface SavedAddress {
  id: string;
  label: string;
  fullAddress: string;
  area: string;
  pincode: string;
  latitude?: number | null;
  longitude?: number | null;
  isDefault: boolean;
}

export interface DealerProfile {
  id: string;
  businessName: string;
  ownerName: string;
  phone: string;
  email?: string | null;
  shopAddress: string;
  area: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
  serviceRadiusKm: number;
  workingHours: string;
  profileImage?: string | null;
  identityDocRef?: string | null;
  businessDocRef?: string | null;
  isVerified: boolean;
  isDemo: boolean;
  isAvailable: boolean;
  subscriptionPlan?: 'NONE' | 'MONTHLY' | 'YEARLY' | string;
  subscriptionStatus?: 'INACTIVE' | 'ACTIVE' | 'EXPIRED' | string;
  subscriptionFee?: number | null;
  subscriptionStartedAt?: string | null;
  subscriptionExpiresAt?: string | null;
  subscriptionRef?: string | null;
  daysRemaining?: number;
  avgRating?: number | null;
  reviewCount?: number;
}

export interface User {
  id: string;
  userCode: string;
  role: 'CUSTOMER' | 'DEALER';
  fullName: string;
  phone: string;
  email?: string | null;
  area?: string | null;
  pincode?: string | null;
  address?: string | null;
  savedAddresses?: SavedAddress[];
  dealerId?: string;
  dealerProfile?: DealerProfile;
}

export interface ScrapCategory {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  unitType: 'kg' | 'piece' | 'custom';
  unitLabel: string;
  sampleRate?: number | null;
  sortOrder: number;
}

export interface PincodeZone {
  pincode: string;
  area: string;
  lat: number;
  lng: number;
}

export interface SelectedScrapItem {
  categoryId: string;
  quantity?: number | null;
}

export interface ItemComparison {
  categoryId: string;
  code?: string;
  name?: string;
  accepted: boolean;
  unitType: string | null;
  unitLabel: string | null;
  pricePerUnit: number | null;
  quantity: number | null;
  lineTotal: number | null;
}

export interface DealerPriceItem {
  id: string;
  scrapCategoryId: string;
  code: string;
  name: string;
  unitType: string;
  unitLabel: string;
  pricePerUnit: number | null;
  isAccepted?: boolean;
}

export interface DealerListing {
  id: string;
  businessName: string;
  ownerName: string;
  shopAddress: string;
  area: string;
  pincode: string;
  latitude: number;
  longitude: number;
  serviceRadiusKm: number;
  workingHours: string;
  profileImage?: string | null;
  isVerified: boolean;
  isDemo: boolean;
  isAvailable: boolean;
  distanceKm: number;
  withinServiceArea: boolean;
  estimatedArrivalMinutes: number;
  avgRating: number | null;
  reviewCount: number;
  estimatedTotal: number | null;
  hasCustomItem: boolean;
  acceptedCount: number;
  requestedCount: number;
  isBestPrice: boolean;
  itemComparisons: ItemComparison[];
  prices: DealerPriceItem[];
}

export interface DealerReview {
  id: string;
  rating: number;
  comment?: string | null;
  customerName: string;
  createdAt: string;
}

export interface BookingItemSnapshot {
  categoryId: string;
  code: string;
  name: string;
  unitType: string;
  unitLabel: string;
  quantity: number | null;
  pricePerUnit: number | null;
  lineTotal: number | null;
}

export interface Booking {
  id: string;
  bookingNumber: string;
  userId?: string;
  dealerId?: string;
  items: BookingItemSnapshot[];
  photos: string[];
  pickupAddress: string;
  userPincode: string;
  distanceKm: number;
  pickupType: 'ASAP' | 'LATER' | 'CUSTOM';
  scheduledDate?: string | null;
  scheduledTime?: string | null;
  estimatedTotal?: number | null;
  finalAmount?: number | null;
  etaMinutes?: number | null;
  status:
    | 'REQUEST_SENT'
    | 'DEALER_ACCEPTED'
    | 'DEALER_ON_THE_WAY'
    | 'ARRIVING_SOON'
    | 'SCRAP_COLLECTED'
    | 'COMPLETED'
    | 'CANCELLED'
    | 'REJECTED';
  userNotes?: string | null;
  dealerNotes?: string | null;
  rejectionReason?: string | null;
  acceptedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  dealer?: {
    id: string;
    businessName: string;
    ownerName: string;
    phone?: string;
    shopAddress?: string;
    area: string;
    pincode: string;
    workingHours: string;
    isVerified: boolean;
    isDemo: boolean;
    latitude?: number;
    longitude?: number;
  };
  customer?: {
    fullName: string;
    phone?: string;
    area?: string | null;
  };
  review?: {
    id: string;
    rating: number;
    comment?: string | null;
  } | null;
  messageCount?: number;
}

export interface ChatMessage {
  id: string;
  bookingId: string;
  senderUserId: string;
  senderRole: 'CUSTOMER' | 'DEALER';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface DealerPriceMatrixRow {
  scrapCategoryId: string;
  code: string;
  name: string;
  description?: string | null;
  unitType: 'kg' | 'piece' | 'custom';
  unitLabel: string;
  sampleRate?: number | null;
  isAccepted: boolean;
  pricePerUnit: number | null;
  updatedAt?: string | null;
}
