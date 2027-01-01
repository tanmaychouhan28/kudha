import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, getAuthToken } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  ScrapCategory,
  PincodeZone,
  DealerListing,
  DealerReview,
  SavedAddress,
} from '../../types';
import { DealerMap } from '../../components/common/DealerMap';
import {
  Newspaper,
  BookOpen,
  BookMarked,
  Package,
  Milk,
  Container,
  Wrench,
  Recycle,
  Cpu,
  ShoppingBag,
  Check,
  Camera,
  Upload,
  X,
  MapPin,
  LocateFixed,
  ArrowRight,
  ArrowLeft,
  Star,
  BadgeCheck,
  Clock,
  Phone,
  Calendar,
  Sparkles,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

const CATEGORY_ICON_MAP: Record<string, React.ReactNode> = {
  NEWSPAPER: <Newspaper className="w-5 h-5" />,
  BOOKS: <BookOpen className="w-5 h-5" />,
  OLD_BOOKS: <BookOpen className="w-5 h-5" />,
  MAGAZINES: <BookMarked className="w-5 h-5" />,
  CARDBOARD: <Package className="w-5 h-5" />,
  PLASTIC_BOTTLES: <Milk className="w-5 h-5" />,
  PLASTIC_DABBA: <Container className="w-5 h-5" />,
  IRON_SCRAP: <Wrench className="w-5 h-5" />,
  ALUMINIUM: <Recycle className="w-5 h-5" />,
  OLD_ELECTRONICS: <Cpu className="w-5 h-5" />,
  OTHER_HOUSEHOLD: <ShoppingBag className="w-5 h-5" />,
};

const STEPS = [
  { id: 1, title: 'Select Scrap' },
  { id: 2, title: 'Quantities' },
  { id: 3, title: 'Photos' },
  { id: 4, title: 'Location' },
  { id: 5, title: 'Compare Dealers' },
];

type SortKey = 'best_price' | 'nearest' | 'rating' | 'fastest';

const DRAFT_STORAGE_KEY = 'kudha_sell_draft_v1';

export const SellScrapPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const initialDraft = useMemo(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const [step, setStep] = useState<number>(
    initialDraft?.step >= 1 && initialDraft?.step <= 4 ? initialDraft.step : 1
  );
  const [categories, setCategories] = useState<ScrapCategory[]>([]);
  const [pincodes, setPincodes] = useState<PincodeZone[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(
    Array.isArray(initialDraft?.selectedIds) ? initialDraft.selectedIds : []
  );
  const [quantities, setQuantities] = useState<Record<string, string>>(
    initialDraft?.quantities && typeof initialDraft.quantities === 'object'
      ? initialDraft.quantities
      : {}
  );

  // Photos
  const [photos, setPhotos] = useState<string[]>(
    Array.isArray(initialDraft?.photos) ? initialDraft.photos.slice(0, 5) : []
  );
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [photoSuccess, setPhotoSuccess] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replaceIndexRef = useRef<number | null>(null);

  // Location (default: Mira Road East, Bhayandar/Mira Road)
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [pickupAddress, setPickupAddress] = useState<string>(initialDraft?.pickupAddress || '');
  const [pincode, setPincode] = useState<string>(initialDraft?.pincode || '401107');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Dealers
  const [dealers, setDealers] = useState<DealerListing[]>([]);
  const [searchCenter, setSearchCenter] = useState<{ lat: number; lng: number; area?: string }>({
    lat: 19.2813,
    lng: 72.8685,
    area: 'Mira Road East',
  });
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [discoverError, setDiscoverError] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('best_price');
  const [selectedDealerId, setSelectedDealerId] = useState<string | null>(null);

  // Profile modal
  const [profileModalDealer, setProfileModalDealer] = useState<{
    dealer: any;
    reviews: DealerReview[];
  } | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Booking modal
  const [bookingDealer, setBookingDealer] = useState<DealerListing | null>(null);
  const [pickupType, setPickupType] = useState<'ASAP' | 'LATER' | 'CUSTOM'>('ASAP');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('11:00');
  const [userNotes, setUserNotes] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // Require customer login before starting Sell Scrap; redirect dealers to their dashboard
  useEffect(() => {
    if (authLoading) return;
    if (user?.role === 'DEALER') {
      navigate('/dealer/dashboard', { replace: true });
    } else if (!user || user.role !== 'CUSTOMER') {
      navigate('/auth?redirect=/sell', { replace: true });
    }
  }, [authLoading, user, navigate]);

  // Load categories & pincodes
  useEffect(() => {
    apiRequest<{ categories: ScrapCategory[]; pincodes: PincodeZone[] }>('/scrap/categories')
      .then((res) => {
        setCategories(res.categories || []);
        setPincodes(res.pincodes || []);
      })
      .catch(() => {});
  }, []);

  // Persist draft in sessionStorage so refresh never wipes progress
  useEffect(() => {
    try {
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          step: Math.min(step, 4),
          selectedIds,
          quantities,
          photos,
          pickupAddress,
          pincode,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [step, selectedIds, quantities, photos, pickupAddress, pincode]);

  // Escape key dismissal for open modals
  useEffect(() => {
    if (!profileModalDealer && !bookingDealer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileModalDealer(null);
        setBookingDealer(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [profileModalDealer, bookingDealer]);

  // Pre-fill saved address for logged-in customer
  useEffect(() => {
    if (!user || user.role !== 'CUSTOMER') return;
    const saved = user.savedAddresses || [];
    const def = saved.find((a) => a.isDefault) || saved[0];
    if (def && !pickupAddress) {
      applySavedAddress(def);
    } else if (user.address && !pickupAddress) {
      setPickupAddress(user.address);
      if (user.pincode) setPincode(user.pincode);
    }
  }, [user]);

  const applySavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setPickupAddress(addr.fullAddress);
    setPincode(addr.pincode);
    if (addr.latitude && addr.longitude) {
      setCoords({ lat: addr.latitude, lng: addr.longitude });
    } else {
      setCoords(null);
    }
  };

  const toggleCategory = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedCategories = useMemo(
    () => categories.filter((c) => selectedIds.includes(c.id)),
    [categories, selectedIds]
  );

  const hasAnyQuantity = useMemo(
    () =>
      selectedIds.some((id) => {
        const val = parseFloat(quantities[id] || '');
        return Number.isFinite(val) && val > 0;
      }),
    [selectedIds, quantities]
  );

  const uploadFiles = async (files: FileList | null, replaceIndex: number | null = null) => {
    if (!files || files.length === 0) return;
    setPhotoError('');
    setPhotoSuccess('');

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const arr = Array.from(files);
    for (const f of arr) {
      if (!validTypes.includes(f.type)) {
        setPhotoError('Only JPG, PNG, and WEBP images are supported.');
        return;
      }
      if (f.size > 5 * 1024 * 1024) {
        setPhotoError('Each photo must be under 5 MB.');
        return;
      }
    }

    if (replaceIndex === null && photos.length + arr.length > 5) {
      setPhotoError('You can upload up to 5 photos.');
      return;
    }

    const formData = new FormData();
    arr.forEach((file) => formData.append('photos', file));

    setUploadingPhotos(true);
    try {
      const token = getAuthToken();
      const resp = await fetch('/api/scrap/upload-photos', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data.error || 'Upload failed');

      const uploadedUrls: string[] = data.photos || data.urls || [];
      if (uploadedUrls.length === 0) {
        throw new Error('Server did not return uploaded photo URLs. Please try again.');
      }
      if (replaceIndex !== null && uploadedUrls[0]) {
        setPhotos((prev) => prev.map((p, idx) => (idx === replaceIndex ? uploadedUrls[0] : p)));
        setPhotoSuccess('Photo replaced successfully.');
        showToast('Photo replaced.', 'success');
      } else {
        setPhotos((prev) => [...prev, ...uploadedUrls].slice(0, 5));
        const msg =
          uploadedUrls.length === 1
            ? '1 photo uploaded.'
            : `${uploadedUrls.length} photos uploaded.`;
        setPhotoSuccess(msg);
        showToast(msg, 'success');
      }
    } catch (err: any) {
      setPhotoError(err.message || 'Could not upload photos.');
    } finally {
      setUploadingPhotos(false);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (replaceInputRef.current) replaceInputRef.current.value = '';
      replaceIndexRef.current = null;
    }
  };

  const handleUseMyLocation = (autoRefresh = false) => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(nextCoords);
        setSelectedAddressId('');
        setLocating(false);
        showToast('Location detected via GPS.', 'success');
        if (autoRefresh) {
          runDealerDiscovery(nextCoords);
        }
      },
      () => {
        setLocationError('Location permission denied. Please choose your PIN code manually.');
        setLocating(false);
      },
      { timeout: 8000 }
    );
  };

  const runDealerDiscovery = async (overrideCoords?: { lat: number; lng: number } | null) => {
    const cleanPin = pincode.trim();
    if (!overrideCoords && !coords && !/^\d{6}$/.test(cleanPin)) {
      setDiscoverError('Please enter a valid 6-digit PIN code or detect your GPS location.');
      return;
    }

    setDiscoverLoading(true);
    setDiscoverError('');
    const useCoords = overrideCoords !== undefined ? overrideCoords : coords;
    const items = selectedIds.map((categoryId) => {
      const num = parseFloat(quantities[categoryId] || '');
      return {
        categoryId,
        quantity: Number.isFinite(num) && num > 0 ? num : null,
      };
    });

    try {
      const res = await apiRequest<{
        userCoords?: { lat: number; lng: number; pincode: string; area?: string };
        location?: { lat: number; lng: number; pincode: string; area?: string };
        dealers: DealerListing[];
      }>('/dealers/discover', {
        method: 'POST',
        body: JSON.stringify({
          pincode: pincode.trim() || '401107',
          lat: useCoords?.lat,
          lng: useCoords?.lng,
          items,
        }),
      });
      setDealers(res.dealers || []);
      const center = res.userCoords || res.location;
      if (center) {
        setSearchCenter({
          lat: center.lat,
          lng: center.lng,
          area: center.area || pincode,
        });
      }
      if (res.dealers?.[0]) {
        setSelectedDealerId(res.dealers[0].id);
      }
      setStep(5);
    } catch (err: any) {
      setDiscoverError(err.message || 'Could not load nearby dealers.');
    } finally {
      setDiscoverLoading(false);
    }
  };

  const sortedDealers = useMemo(() => {
    const list = [...dealers];
    if (sortBy === 'nearest') {
      list.sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => (b.avgRating ?? -1) - (a.avgRating ?? -1) || a.distanceKm - b.distanceKm);
    } else if (sortBy === 'fastest') {
      list.sort((a, b) => a.estimatedArrivalMinutes - b.estimatedArrivalMinutes);
    } else {
      // best_price
      list.sort((a, b) => {
        const at = a.estimatedTotal ?? -1;
        const bt = b.estimatedTotal ?? -1;
        if (bt !== at) return bt - at;
        return a.distanceKm - b.distanceKm;
      });
    }
    return list;
  }, [dealers, sortBy]);

  const openDealerProfile = async (dealerId: string) => {
    setProfileLoading(true);
    try {
      const res = await apiRequest<{ dealer: any; reviews?: DealerReview[] }>(
        `/dealers/${dealerId}`
      );
      setProfileModalDealer({
        dealer: res.dealer,
        reviews: res.dealer?.reviews || res.reviews || [],
      });
    } catch {
      // ignore
    } finally {
      setProfileLoading(false);
    }
  };

  const handleConfirmBooking = async () => {
    if (!bookingDealer) return;
    if (!user || user.role !== 'CUSTOMER') {
      navigate('/auth?redirect=/sell');
      return;
    }

    if (pickupType === 'CUSTOM' && !scheduledDate) {
      setBookingError('Please select a preferred pickup date.');
      return;
    }

    setBookingSubmitting(true);
    setBookingError('');

    const items = selectedIds.map((categoryId) => {
      const num = parseFloat(quantities[categoryId] || '');
      return {
        categoryId,
        quantity: Number.isFinite(num) && num > 0 ? num : null,
      };
    });

    try {
      await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          dealerId: bookingDealer.id,
          items,
          photos,
          pickupAddress: pickupAddress.trim() || `${searchCenter.area || 'Mira Road'} - ${pincode}`,
          userPincode: pincode.trim() || '401107',
          lat: coords?.lat ?? searchCenter.lat,
          lng: coords?.lng ?? searchCenter.lng,
          pickupType,
          scheduledDate:
            pickupType === 'CUSTOM'
              ? scheduledDate
              : pickupType === 'LATER'
              ? new Date().toISOString().slice(0, 10)
              : null,
          scheduledTime: pickupType === 'ASAP' ? null : scheduledTime,
          userNotes: userNotes.trim() || undefined,
        }),
      });
      setBookingDealer(null);
      try {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }
      showToast(`Pickup request sent to ${bookingDealer.businessName}!`, 'success');
      navigate('/bookings');
    } catch (err: any) {
      setBookingError(err.message || 'Could not create booking request.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  if (authLoading || !user || user.role !== 'CUSTOMER') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#F4F1EA] p-6">
        <p className="text-sm font-medium text-[#5A635E]">Redirecting to sign in...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F1EA] pb-24">
      {/* Top Progress Header */}
      <div className="bg-white border-b border-[#E0E8E1]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-[#1E2421]">
                Sell Household Scrap
              </h1>
              <p className="text-xs sm:text-sm text-[#5A635E]">
                Select items, add optional quantities and photos, then compare nearby Raddi Walas.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#227A4E] bg-[#E4F0E9] px-3 py-1 rounded-full self-start sm:self-auto">
              Step {step} of 5
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {STEPS.map((s) => {
              const active = s.id === step;
              const done = s.id < step;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (s.id < step || (s.id <= 4 && selectedIds.length > 0)) {
                      setStep(s.id);
                    }
                  }}
                  className="text-left group"
                >
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      active
                        ? 'bg-[#1E2421]'
                        : done
                        ? 'bg-[#227A4E]'
                        : 'bg-[#E0E8E1]'
                    }`}
                  />
                  <span
                    className={`mt-1.5 block text-[10px] sm:text-xs font-semibold truncate ${
                      active
                        ? 'text-[#1E2421]'
                        : done
                        ? 'text-[#227A4E]'
                        : 'text-[#6B7F73]'
                    }`}
                  >
                    {s.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div key={step} className="max-w-6xl mx-auto px-4 sm:px-6 py-7 k-step-in">
        {/* STEP 1: Select Scrap */}
        {step === 1 && (
          <div>
            <div className="mb-5">
              <h2 className="font-display text-xl font-bold text-[#1E2421]">
                1. What household scrap do you want to sell?
              </h2>
              <p className="text-sm text-[#5A635E] mt-1">
                Select one or more categories. Each item keeps its own pricing unit.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {categories.map((cat) => {
                const selected = selectedIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`p-4 rounded-md border text-left transition-all duration-200 flex items-start gap-3.5 hover:-translate-y-0.5 active:scale-[0.98] ${
                      selected
                        ? 'bg-[#14452F] text-white border-[#14452F] shadow-md'
                        : 'bg-white text-[#1E2421] border-[#E0E8E1] hover:border-[#227A4E] hover:shadow-soft'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-white/15 text-[#E4F0E9]'
                          : 'bg-[#E4F0E9] text-[#1E2421]'
                      }`}
                    >
                      {CATEGORY_ICON_MAP[cat.code] || <Recycle className="w-5 h-5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm truncate">
                          {cat.name}
                        </span>
                        {selected && (
                          <span className="w-5 h-5 rounded-full bg-[#E4F0E9] text-[#1E2421] flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-xs mt-0.5 line-clamp-2 ${
                          selected ? 'text-[#E4F0E9]' : 'text-[#5A635E]'
                        }`}
                      >
                        {cat.description || 'Household item'}
                      </p>
                      <div className="mt-2.5 flex items-center gap-2 text-[11px] font-semibold">
                        <span
                          className={`px-2 py-0.5 rounded-full ${
                            selected
                              ? 'bg-white/15 text-white'
                              : 'bg-[#E4F0E9] text-[#1E2421]'
                          }`}
                        >
                          {cat.unitLabel}
                        </span>
                        {cat.sampleRate && (
                          <span className={selected ? 'text-[#E4F0E9]' : 'text-[#227A4E]'}>
                            Sample ~₹{cat.sampleRate}/{cat.unitType}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-[#5A635E]">
                {selectedIds.length} {selectedIds.length === 1 ? 'category' : 'categories'} selected
              </span>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => setStep(2)}
                className="k-btn-primary px-6 py-3 text-sm"
              >
                Continue to Quantities
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Add Quantities (Optional) */}
        {step === 2 && (
          <div className="max-w-3xl">
            <div className="mb-5">
              <h2 className="font-display text-xl font-bold text-[#1E2421]">
                2. Add approximate quantities (Optional)
              </h2>
              <p className="text-sm text-[#5A635E] mt-1">
                Enter rough counts so we can calculate an estimated total for each dealer. You can
                skip any item if you aren't sure.
              </p>
            </div>

            <div className="space-y-3">
              {selectedCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="k-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-md bg-[#E4F0E9] text-[#1E2421] flex items-center justify-center shrink-0">
                      {CATEGORY_ICON_MAP[cat.code] || <Recycle className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="font-display font-bold text-sm text-[#1E2421]">{cat.name}</p>
                      <p className="text-xs text-[#5A635E]">Unit: {cat.unitLabel}</p>
                    </div>
                  </div>

                  {cat.unitType === 'custom' ? (
                    <span className="text-xs font-semibold px-3 py-2 rounded-md bg-[#E4F0E9] text-[#1E2421]">
                      Custom quotation by dealer
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        step={cat.unitType === 'kg' ? '0.5' : '1'}
                        value={quantities[cat.id] || ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '' || parseFloat(raw) >= 0) {
                            setQuantities((prev) => ({ ...prev, [cat.id]: raw }));
                          }
                        }}
                        placeholder="e.g. 5"
                        className="k-input w-28 py-2 text-sm text-right"
                      />
                      <span className="text-xs font-bold text-[#1E2421] w-12">
                        {cat.unitType === 'kg' ? 'kg' : 'pieces'}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 p-3.5 rounded-md bg-[#E4F0E9] text-xs text-[#1E2421] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#227A4E] shrink-0 mt-0.5" />
              <span>
                Final weight, count, and payout are always confirmed by the dealer after physical
                inspection at your doorstep.
              </span>
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="k-btn-secondary px-5 py-2.5 text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="k-btn-primary px-6 py-3 text-sm"
              >
                Continue to Photos
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Upload Scrap Photos */}
        {step === 3 && (
          <div className="max-w-3xl">
            <div className="mb-5">
              <h2 className="font-display text-xl font-bold text-[#1E2421]">
                3. Upload photos of your scrap (Optional)
              </h2>
              <p className="text-sm text-[#5A635E] mt-1">
                Up to 5 photos (JPG, PNG, or WEBP, max 5 MB each). Clear photos help dealers bring
                enough cash and the right vehicle.
              </p>
            </div>

            <div className="k-card p-6">
              <div className="flex flex-wrap gap-3">
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => uploadFiles(e.target.files)}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => uploadFiles(e.target.files)}
                />
                <input
                  ref={replaceInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => uploadFiles(e.target.files, replaceIndexRef.current)}
                />

                <button
                  type="button"
                  disabled={uploadingPhotos || photos.length >= 5}
                  onClick={() => galleryInputRef.current?.click()}
                  className="k-btn-primary px-5 py-3 text-sm"
                >
                  <Upload className="w-4 h-4" />
                  {uploadingPhotos ? 'Uploading...' : 'Upload Photos'}
                </button>

                <button
                  type="button"
                  disabled={uploadingPhotos || photos.length >= 5}
                  onClick={() => cameraInputRef.current?.click()}
                  className="k-btn-secondary px-5 py-3 text-sm"
                >
                  <Camera className="w-4 h-4 text-[#227A4E]" />
                  Take Photo
                </button>
              </div>

              {photoError && (
                <div className="mt-4 p-3 rounded-md bg-[#FEE2E2] text-[#991B1B] text-xs font-medium">
                  {photoError}
                </div>
              )}

              {photoSuccess && !photoError && (
                <div className="mt-4 p-3 rounded-md bg-[#E4F0E9] text-[#14452F] text-xs font-medium flex items-center justify-between">
                  <span>{photoSuccess}</span>
                  <span className="font-bold">{photos.length} / 5 photos</span>
                </div>
              )}

              {photos.length > 0 ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    uploadFiles(e.dataTransfer.files);
                  }}
                  className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3.5"
                >
                  {photos.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative group rounded-md overflow-hidden border border-[#E0E8E1] bg-[#E4F0E9] aspect-square k-msg-in"
                    >
                      <img
                        src={url}
                        alt={`Scrap preview ${idx + 1}`}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-semibold">
                        Photo {idx + 1}
                      </div>
                      <div className="absolute top-2 right-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            replaceIndexRef.current = idx;
                            replaceInputRef.current?.click();
                          }}
                          title="Replace photo"
                          className="p-1.5 rounded-lg bg-white/95 text-[#1E2421] shadow hover:bg-white transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPhotos((prev) => prev.filter((_, i) => i !== idx));
                            setPhotoSuccess('');
                            showToast('Photo removed.', 'info');
                          }}
                          title="Remove photo"
                          className="p-1.5 rounded-lg bg-[#991B1B]/90 text-white shadow hover:bg-[#991B1B] transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {photos.length < 5 && (
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className={`rounded-md border-2 border-dashed aspect-square flex flex-col items-center justify-center gap-1.5 text-xs font-semibold transition-all ${
                        dragOver
                          ? 'border-[#227A4E] bg-[#E4F0E9] text-[#14452F]'
                          : 'border-[#CFE0D2] bg-[#F4F1EA] text-[#5A635E] hover:border-[#227A4E] hover:text-[#14452F]'
                      }`}
                    >
                      <Upload className="w-5 h-5" />
                      <span>Add Photo</span>
                    </button>
                  )}
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    uploadFiles(e.dataTransfer.files);
                  }}
                  onClick={() => galleryInputRef.current?.click()}
                  className={`mt-5 rounded-md border-2 border-dashed py-10 px-4 text-center cursor-pointer transition-colors ${
                    dragOver
                      ? 'border-[#227A4E] bg-[#E4F0E9]'
                      : 'border-[#C7B8A1] bg-[#F4F1EA] hover:border-[#227A4E]'
                  }`}
                >
                  <Camera className="w-8 h-8 text-[#6B7F73] mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#1E2421]">
                    {uploadingPhotos ? 'Uploading photos...' : 'Click or drag & drop scrap photos here'}
                  </p>
                  <p className="text-xs text-[#5A635E] mt-1">
                    Supports JPG, PNG, WEBP (up to 5 photos, 5 MB each)
                  </p>
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="k-btn-secondary px-5 py-2.5 text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="k-btn-primary px-6 py-3 text-sm"
              >
                Continue to Location
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Select Location */}
        {step === 4 && (
          <div className="max-w-3xl">
            <div className="mb-5">
              <h2 className="font-display text-xl font-bold text-[#1E2421]">
                4. Where should the dealer come?
              </h2>
              <p className="text-sm text-[#5A635E] mt-1">
                We only show nearby household dealers whose active service radius covers your
                location.
              </p>
            </div>

            <div className="k-card p-6 space-y-5">
              {/* GPS Button */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleUseMyLocation(false)}
                  disabled={locating}
                  className="k-btn-fresh px-4 py-2.5 text-sm"
                >
                  <LocateFixed className="w-4 h-4" />
                  {locating ? 'Detecting GPS...' : 'Detect My Location'}
                </button>
                {coords && (
                  <span className="text-xs font-semibold text-[#1E2421] bg-[#E4F0E9] px-3 py-1.5 rounded-full">
                    GPS locked: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                  </span>
                )}
              </div>

              {locationError && (
                <p className="text-xs text-[#991B1B] font-medium">{locationError}</p>
              )}

              {/* Saved Addresses */}
              {user?.role === 'CUSTOMER' && user.savedAddresses && user.savedAddresses.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-[#1E2421] mb-2">
                    Saved Household Addresses
                  </label>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {user.savedAddresses.map((addr) => {
                      const active = selectedAddressId === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => applySavedAddress(addr)}
                          className={`p-3 rounded-md border text-left transition-colors ${
                            active
                              ? 'border-[#14452F] bg-[#E4F0E9]'
                              : 'border-[#E0E8E1] bg-white hover:border-[#227A4E]'
                          }`}
                        >
                          <p className="font-display font-bold text-xs text-[#1E2421] flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#227A4E]" />
                            {addr.label}
                          </p>
                          <p className="text-xs text-[#5A635E] mt-1 line-clamp-2">
                            {addr.fullAddress}
                          </p>
                          <p className="text-[11px] font-medium text-[#1E2421] mt-1">
                            {addr.area} · {addr.pincode}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Manual Entry */}
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1E2421] mb-1.5">
                    Full Pickup Address
                  </label>
                  <input
                    type="text"
                    value={pickupAddress}
                    onChange={(e) => {
                      setPickupAddress(e.target.value);
                      setSelectedAddressId('');
                    }}
                    placeholder="Flat No., Wing, Building, Landmark"
                    className="k-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E2421] mb-1.5">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    value={pincode}
                    onChange={(e) => {
                      setPincode(e.target.value);
                      setCoords(null);
                    }}
                    placeholder="401107"
                    className="k-input"
                  />
                </div>
              </div>

              {/* Quick serviceable PIN pills */}
              {pincodes.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold text-[#5A635E] mb-2">
                    Bhayandar & Mira Road areas:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {pincodes.slice(0, 8).map((zone) => (
                      <button
                        key={zone.pincode}
                        type="button"
                        onClick={() => {
                          setPincode(zone.pincode);
                          setCoords({ lat: zone.lat, lng: zone.lng });
                          if (!pickupAddress) setPickupAddress(`${zone.area}, Thane`);
                        }}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                          pincode === zone.pincode
                            ? 'bg-[#14452F] text-white border-[#14452F]'
                            : 'bg-[#F4F1EA] text-[#1E2421] border-[#E0E8E1] hover:border-[#227A4E]'
                        }`}
                      >
                        {zone.area} ({zone.pincode})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {discoverError && (
                <div className="p-3 rounded-md bg-[#FEE2E2] text-[#991B1B] text-xs font-medium">
                  {discoverError}
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="k-btn-secondary px-5 py-2.5 text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="button"
                disabled={discoverLoading}
                onClick={() => runDealerDiscovery()}
                className="k-btn-primary px-6 py-3 text-sm"
              >
                {discoverLoading ? 'Finding Dealers...' : 'Find Nearby Dealers'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Dealer Comparison */}
        {step === 5 && (
          <div>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1E2421]">
                  Compare Nearby Scrap Dealers ({sortedDealers.length})
                </h2>
                <p className="text-xs sm:text-sm text-[#5A635E] mt-1">
                  Showing dealers serving {searchCenter.area || pincode}. Final weight and price are
                  confirmed after physical inspection.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#5A635E]">Sort by:</span>
                {(
                  [
                    ['best_price', 'Best Price'],
                    ['nearest', 'Nearest'],
                    ['rating', 'Highest Rating'],
                    ['fastest', 'Fastest Pickup'],
                  ] as [SortKey, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSortBy(key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      sortBy === key
                        ? 'bg-[#14452F] text-white border-[#14452F]'
                        : 'bg-white text-[#1E2421] border-[#E0E8E1] hover:border-[#227A4E]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Dealer List */}
              <div className="lg:col-span-7 space-y-4">
                {sortedDealers.length === 0 ? (
                  <div className="k-card p-8 text-center">
                    <MapPin className="w-8 h-8 text-[#6B7F73] mx-auto mb-2" />
                    <p className="font-display font-bold text-[#1E2421]">
                      No available dealers inside this service area
                    </p>
                    <p className="text-xs text-[#5A635E] mt-1">
                      Try a Bhayandar or Mira Road PIN code such as Mira Road East (401107),
                      Bhayandar West (401101), or Bhayandar East (401105).
                    </p>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="k-btn-secondary mt-4 px-4 py-2 text-xs"
                    >
                      Change Location
                    </button>
                  </div>
                ) : (
                  sortedDealers.map((dealer) => {
                    const isSelected = selectedDealerId === dealer.id;
                    return (
                      <div
                        key={dealer.id}
                        onClick={() => setSelectedDealerId(dealer.id)}
                        className={`k-card p-5 transition-all cursor-pointer ${
                          dealer.isBestPrice && hasAnyQuantity
                            ? 'border-[#E4F0E9] ring-1 ring-[#E4F0E9]/60'
                            : isSelected
                            ? 'border-[#14452F]'
                            : 'hover:border-[#227A4E]'
                        }`}
                      >
                        {/* Header */}
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display font-bold text-lg text-[#1E2421]">
                                {dealer.businessName}
                              </h3>
                              {dealer.isVerified ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E4F0E9] text-[#1E2421] text-[10px] font-bold">
                                  <BadgeCheck className="w-3 h-3 text-[#227A4E]" />
                                  Verified
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[10px] font-semibold">
                                  Pending verification
                                </span>
                              )}
                              {dealer.acceptedCount < dealer.requestedCount && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-[10px] font-bold">
                                  Accepts {dealer.acceptedCount}/{dealer.requestedCount} items
                                </span>
                              )}
                              {dealer.isDemo && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#4B5563] text-[10px] font-semibold">
                                  Demo Dealer
                                </span>
                              )}
                              {dealer.isBestPrice && hasAnyQuantity && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E4F0E9] text-[#1E2421] border border-[#E4F0E9] text-[10px] font-bold">
                                  <Sparkles className="w-3 h-3" />
                                  Best Estimated Price
                                </span>
                              )}
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5A635E]">
                              <span>{dealer.area}</span>
                              <span>•</span>
                              <span className="font-semibold text-[#1E2421]">
                                {dealer.distanceKm} km away
                              </span>
                              <span>•</span>
                              <span className="inline-flex items-center gap-1 text-[#227A4E] font-semibold">
                                <Clock className="w-3 h-3" />
                                ~{dealer.estimatedArrivalMinutes} min ETA
                              </span>
                              <span>•</span>
                              {dealer.avgRating !== null ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#1E2421]">
                                  <Star className="w-3 h-3 fill-[#D99B26] text-[#D99B26]" />
                                  {dealer.avgRating.toFixed(1)} ({dealer.reviewCount})
                                </span>
                              ) : (
                                <span>No reviews yet</span>
                              )}
                            </div>
                          </div>

                          {/* Estimated Total */}
                          <div className="text-right">
                            {dealer.estimatedTotal !== null ? (
                              <>
                                <p className="text-[11px] font-medium text-[#5A635E]">
                                  Est. Total
                                </p>
                                <p className="font-display text-2xl font-extrabold text-[#1E2421]">
                                  ₹{dealer.estimatedTotal.toFixed(0)}
                                </p>
                              </>
                            ) : (
                              <span className="text-[11px] font-semibold text-[#5A635E]">
                                Add qty for total
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Unit-aware item comparison breakdown */}
                        <div className="mt-4 pt-3 border-t border-[#E4F0E9] grid sm:grid-cols-2 gap-2">
                          {dealer.itemComparisons.map((item) => (
                            <div
                              key={item.categoryId}
                              className="flex items-center justify-between px-3 py-2 rounded-md bg-[#F4F1EA] text-xs"
                            >
                              <span className="text-[#1E2421] font-medium truncate pr-2">
                                {item.name}
                                {item.quantity ? ` (${item.quantity} ${item.unitType})` : ''}
                              </span>
                              <span className="font-bold text-[#1E2421] shrink-0">
                                {!item.accepted
                                  ? 'Not accepted'
                                  : item.unitType === 'custom'
                                  ? 'Custom quote'
                                  : item.pricePerUnit !== null
                                  ? `₹${item.pricePerUnit}/${item.unitType}`
                                  : 'Custom'}
                              </span>
                            </div>
                          ))}
                        </div>

                        {dealer.hasCustomItem && (
                          <p className="mt-2 text-[11px] text-[#5A635E]">
                            * Includes custom-quoted household items excluded from estimated total.
                          </p>
                        )}

                        {/* Actions */}
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDealerProfile(dealer.id);
                            }}
                            className="k-btn-secondary py-2 px-4 text-xs"
                          >
                            View Profile
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setBookingError('');
                              setBookingDealer(dealer);
                            }}
                            className="k-btn-primary py-2 px-5 text-xs"
                          >
                            Select & Book Pickup
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}

                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="k-btn-secondary px-4 py-2 text-xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Edit Location or Items
                </button>
              </div>

              {/* Sticky Map */}
              <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
                <DealerMap
                  centerLat={searchCenter.lat}
                  centerLng={searchCenter.lng}
                  locationLabel={searchCenter.area || pincode}
                  dealers={sortedDealers}
                  selectedDealerId={selectedDealerId}
                  onSelectDealer={(d) => setSelectedDealerId(d.id)}
                  onUseMyLocation={() => handleUseMyLocation(true)}
                  locating={locating}
                  height="420px"
                />
                <p className="text-[11px] text-[#5A635E] leading-relaxed">
                  Only dealers whose active service radius covers your pin code appear here. ETA is
                  estimated and manually updated by the dealer after booking.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Dealer Profile Modal */}
      {(profileModalDealer || profileLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 backdrop-blur-[2px] k-backdrop-in"
          onClick={() => setProfileModalDealer(null)}
        >
          <div
            className="bg-white rounded-md border border-[#E0E8E1] max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl k-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            {profileLoading ? (
              <p className="text-center text-sm text-[#5A635E] py-10">Loading dealer profile...</p>
            ) : profileModalDealer ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-xl text-[#1E2421]">
                        {profileModalDealer.dealer.businessName}
                      </h3>
                      {profileModalDealer.dealer.isVerified && (
                        <BadgeCheck className="w-5 h-5 text-[#227A4E]" />
                      )}
                    </div>
                    <p className="text-xs text-[#5A635E] mt-0.5">
                      Owner: {profileModalDealer.dealer.ownerName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProfileModalDealer(null)}
                    className="p-1.5 rounded-lg hover:bg-[#E4F0E9]"
                  >
                    <X className="w-5 h-5 text-[#5A635E]" />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-md bg-[#F4F1EA] border border-[#E4F0E9]">
                    <p className="text-[#5A635E]">Area & Radius</p>
                    <p className="font-semibold text-[#1E2421] mt-0.5">
                      {profileModalDealer.dealer.area} ({profileModalDealer.dealer.serviceRadiusKm} km)
                    </p>
                  </div>
                  <div className="p-3 rounded-md bg-[#F4F1EA] border border-[#E4F0E9]">
                    <p className="text-[#5A635E]">Working Hours</p>
                    <p className="font-semibold text-[#1E2421] mt-0.5">
                      {profileModalDealer.dealer.workingHours}
                    </p>
                  </div>
                  <div className="p-3 rounded-md bg-[#F4F1EA] border border-[#E4F0E9] col-span-2 flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#227A4E]" />
                    <span className="font-semibold text-[#1E2421]">
                      {profileModalDealer.dealer.phone}
                    </span>
                    <span className="text-[#5A635E] ml-auto">
                      {profileModalDealer.dealer.isAvailable ? 'Accepting pickups' : 'Unavailable'}
                    </span>
                  </div>
                </div>

                {/* Prices */}
                <h4 className="font-display font-bold text-sm text-[#1E2421] mt-5 mb-2">
                  Current Household Rates
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {profileModalDealer.dealer.prices?.map((p: any) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-3 py-2 rounded-md bg-[#F4F1EA] border border-[#E4F0E9] text-xs"
                    >
                      <span className="truncate pr-2 text-[#1E2421]">{p.name}</span>
                      <span className="font-bold text-[#1E2421] shrink-0">
                        {p.unitType === 'custom'
                          ? 'Custom'
                          : p.pricePerUnit !== null
                          ? `₹${p.pricePerUnit}/${p.unitType}`
                          : 'Quote'}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Reviews */}
                <h4 className="font-display font-bold text-sm text-[#1E2421] mt-5 mb-2">
                  Customer Reviews ({profileModalDealer.reviews?.length || 0})
                </h4>
                {profileModalDealer.reviews?.length > 0 ? (
                  <div className="space-y-2.5">
                    {profileModalDealer.reviews.map((r) => (
                      <div
                        key={r.id}
                        className="p-3 rounded-md bg-[#F4F1EA] border border-[#E4F0E9] text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#1E2421]">{r.customerName}</span>
                          <span className="inline-flex items-center gap-0.5 font-bold text-[#1E2421]">
                            <Star className="w-3 h-3 fill-[#D99B26] text-[#D99B26]" />
                            {r.rating}
                          </span>
                        </div>
                        {r.comment && <p className="text-[#5A635E] mt-1">{r.comment}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#5A635E]">No reviews yet.</p>
                )}
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* Booking Confirmation Modal */}
      {bookingDealer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 backdrop-blur-[2px] k-backdrop-in"
          onClick={() => setBookingDealer(null)}
        >
          <div
            className="bg-white rounded-md border border-[#E0E8E1] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl k-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E4F0E9]">
              <div>
                <h3 className="font-display font-bold text-xl text-[#1E2421]">
                  Confirm Pickup Request
                </h3>
                <p className="text-xs text-[#5A635E] mt-0.5">
                  With <strong className="text-[#1E2421]">{bookingDealer.businessName}</strong> (
                  {bookingDealer.distanceKm} km away)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingDealer(null)}
                className="p-1.5 rounded-lg hover:bg-[#E4F0E9]"
              >
                <X className="w-5 h-5 text-[#5A635E]" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Summary */}
              <div className="p-3.5 rounded-md bg-[#F4F1EA] border border-[#E4F0E9] space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#5A635E]">Selected items</span>
                  <span className="font-semibold text-[#1E2421]">{selectedIds.length} categories</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A635E]">Photos attached</span>
                  <span className="font-semibold text-[#1E2421]">{photos.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A635E]">Pickup address</span>
                  <span className="font-semibold text-[#1E2421] text-right max-w-[230px] truncate">
                    {pickupAddress || `${searchCenter.area}, ${pincode}`}
                  </span>
                </div>
                {bookingDealer.estimatedTotal !== null && (
                  <div className="flex justify-between pt-2 border-t border-[#E0E8E1] text-sm">
                    <span className="font-bold text-[#1E2421]">Estimated Total</span>
                    <span className="font-extrabold text-[#227A4E]">
                      ₹{bookingDealer.estimatedTotal.toFixed(0)}
                    </span>
                  </div>
                )}
              </div>

              {/* Pickup Timing */}
              <div>
                <label className="block text-xs font-semibold text-[#1E2421] mb-2">
                  Choose Pickup Time
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['ASAP', 'ASAP'],
                      ['LATER', 'Later Today'],
                      ['CUSTOM', 'Custom Date'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPickupType(val)}
                      className={`py-2.5 px-2 rounded-md text-xs font-semibold border transition-colors ${
                        pickupType === val
                          ? 'bg-[#14452F] text-white border-[#14452F]'
                          : 'bg-white text-[#1E2421] border-[#E0E8E1] hover:border-[#227A4E]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {pickupType !== 'ASAP' && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    {pickupType === 'CUSTOM' && (
                      <div>
                        <label className="block text-[11px] font-semibold text-[#5A635E] mb-1">
                          Date
                        </label>
                        <div className="relative">
                          <Calendar className="w-3.5 h-3.5 text-[#6B7F73] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="date"
                            min={new Date().toISOString().split('T')[0]}
                            value={scheduledDate}
                            onChange={(e) => setScheduledDate(e.target.value)}
                            className="k-input pl-9 py-2 text-xs"
                          />
                        </div>
                      </div>
                    )}
                    <div className={pickupType === 'LATER' ? 'col-span-2' : ''}>
                      <label className="block text-[11px] font-semibold text-[#5A635E] mb-1">
                        Preferred Time
                      </label>
                      <input
                        type="time"
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                        className="k-input py-2 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-[#1E2421] mb-1.5">
                  Instructions for dealer (optional)
                </label>
                <textarea
                  rows={2}
                  value={userNotes}
                  onChange={(e) => setUserNotes(e.target.value)}
                  placeholder="e.g. Ring bell at gate B, 3rd floor, lift available."
                  className="k-input text-xs"
                />
              </div>

              <p className="text-[11px] text-[#5A635E]">
                Your phone number and full address are shared only after the dealer accepts this
                request. Final payout is confirmed after physical weighing.
              </p>

              {bookingError && (
                <div className="p-3 rounded-md bg-[#FEE2E2] text-[#991B1B] text-xs font-medium">
                  {bookingError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setBookingDealer(null)}
                  className="k-btn-secondary py-2.5 px-4 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={bookingSubmitting}
                  onClick={handleConfirmBooking}
                  className="k-btn-primary py-2.5 px-5 text-xs"
                >
                  {user?.role === 'CUSTOMER'
                    ? bookingSubmitting
                      ? 'Sending Request...'
                      : 'Send Pickup Request'
                    : 'Sign In to Book'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SellScrapPage;
