import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Booking, DealerPriceMatrixRow, DealerProfile } from '../../types';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ChatDrawer } from '../../components/common/ChatDrawer';
import {
  LayoutDashboard,
  BadgeCheck,
  Clock,
  Phone,
  MessageCircle,
  Check,
  X,
  Star,
  IndianRupee,
  RefreshCw,
  MapPin,
  Store,
  Save,
  ArrowRight,
  Lock,
  Calendar,
  ShieldCheck,
  Inbox,
  CheckCircle2,
  Power,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  CreditCard,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

type TabKey =
  | 'overview'
  | 'new'
  | 'accepted'
  | 'today'
  | 'completed'
  | 'prices'
  | 'subscription'
  | 'reviews'
  | 'profile';

interface DashboardResponse {
  dealer: DealerProfile;
  summary: {
    newRequests: number;
    acceptedBookings: number;
    todayCollections: number;
    completedOrders: number;
    totalDirectPayout: number;
    reviewCount: number;
    avgRating: number | null;
  };
  earningsChart: Array<{ label: string; payout: number; pickups: number }>;
  priceMatrix: DealerPriceMatrixRow[];
  bookings: Booking[];
  reviews: Array<{
    id: string;
    rating: number;
    comment?: string | null;
    customerName: string;
    createdAt: string;
  }>;
}

const ACTIVE_STATUSES = [
  'DEALER_ACCEPTED',
  'DEALER_ON_THE_WAY',
  'ARRIVING_SOON',
  'SCRAP_COLLECTED',
];

export const DealerDashboardPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [tab, setTab] = useState<TabKey>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Chat
  const [chatBooking, setChatBooking] = useState<Booking | null>(null);

  // Photo lightbox
  const [lightbox, setLightbox] = useState<{
    photos: string[];
    index: number;
    bookingNumber: string;
  } | null>(null);

  // Subscription state
  const [subBusy, setSubBusy] = useState<string | null>(null);

  // Prices form
  const [pricesDraft, setPricesDraft] = useState<DealerPriceMatrixRow[]>([]);
  const [savingPrices, setSavingPrices] = useState(false);
  const [pricesSavedMsg, setPricesSavedMsg] = useState('');

  // Profile form
  const [profileForm, setProfileForm] = useState({
    businessName: '',
    shopAddress: '',
    area: 'Mira Road East',
    pincode: '401107',
    serviceRadiusKm: '7.5',
    workingHours: '8:30 AM – 7:30 PM',
    identityDocRef: '',
    businessDocRef: '',
    isAvailable: true,
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState('');

  // Reject reason modal
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);
  const [rejectReason, setRejectReason] = useState('Currently unavailable for this slot');

  // Booking search query
  const [searchQuery, setSearchQuery] = useState('');

  // Accept ETA modal
  const [acceptTarget, setAcceptTarget] = useState<Booking | null>(null);
  const [initialEta, setInitialEta] = useState('25');

  // Update status modal
  const [updateTarget, setUpdateTarget] = useState<Booking | null>(null);
  const [nextStatus, setNextStatus] = useState('DEALER_ON_THE_WAY');
  const [etaDraft, setEtaDraft] = useState('');
  const [finalAmountDraft, setFinalAmountDraft] = useState('');
  const [dealerNotesDraft, setDealerNotesDraft] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDashboard = async (silent = false) => {
    try {
      const res = await apiRequest<DashboardResponse>('/dealer/dashboard');
      setData(res);
      setChatBooking((curr) =>
        curr ? (res.bookings || []).find((item) => item.id === curr.id) || curr : null
      );
      if (!silent) {
        setPricesDraft(res.priceMatrix || []);
        setProfileForm({
          businessName: res.dealer.businessName || '',
          shopAddress: res.dealer.shopAddress || '',
          area: res.dealer.area || 'Mira Road East',
          pincode: res.dealer.pincode || '401107',
          serviceRadiusKm: String(res.dealer.serviceRadiusKm ?? 7.5),
          workingHours: res.dealer.workingHours || '8:30 AM – 7:30 PM',
          identityDocRef: res.dealer.identityDocRef || '',
          businessDocRef: res.dealer.businessDocRef || '',
          isAvailable: res.dealer.isAvailable,
        });
      }
      setError('');
    } catch (err: any) {
      if (!silent) setError(err.message || 'Could not load dealer dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== 'DEALER') {
      setLoading(false);
      return;
    }
    loadDashboard(false);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadDashboard(true);
      }
    }, 6000);
    return () => window.clearInterval(timer);
  }, [user]);

  const matchesSearch = (b: Booking) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      b.bookingNumber.toLowerCase().includes(q) ||
      (b.customer?.fullName || '').toLowerCase().includes(q) ||
      (b.pickupAddress || '').toLowerCase().includes(q) ||
      (b.userPincode || '').includes(q)
    );
  };

  const buckets = useMemo(() => {
    const all = (data?.bookings || []).filter(matchesSearch);
    const todayStr = new Date().toISOString().slice(0, 10);
    return {
      newRequests: all.filter((b) => b.status === 'REQUEST_SENT'),
      acceptedBookings: all.filter((b) => ACTIVE_STATUSES.includes(b.status)),
      todayCollections: all.filter(
        (b) =>
          (b.scheduledDate === todayStr || (b.createdAt || '').slice(0, 10) === todayStr) &&
          [...ACTIVE_STATUSES, 'COMPLETED'].includes(b.status)
      ),
      completedOrders: all.filter((b) => b.status === 'COMPLETED'),
    };
  }, [data, searchQuery]);

  const handleToggleAvailability = async () => {
    if (!data) return;
    const nextVal = !data.dealer.isAvailable;
    try {
      await apiRequest('/dealer/profile', {
        method: 'PUT',
        body: JSON.stringify({
          businessName: data.dealer.businessName,
          shopAddress: data.dealer.shopAddress,
          area: data.dealer.area,
          pincode: data.dealer.pincode,
          serviceRadiusKm: data.dealer.serviceRadiusKm,
          workingHours: data.dealer.workingHours,
          identityDocRef: data.dealer.identityDocRef || null,
          businessDocRef: data.dealer.businessDocRef || null,
          isAvailable: nextVal,
        }),
      });
      await loadDashboard(false);
      await refreshUser();
      showToast(nextVal ? 'Shop is now accepting pickups.' : 'Pickups paused.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Could not update availability.', 'error');
    }
  };

  const handleActivatePlan = async (plan: 'MONTHLY' | 'YEARLY') => {
    setSubBusy(plan);
    try {
      const res = await apiRequest<{ message: string }>('/dealer/subscription', {
        method: 'POST',
        body: JSON.stringify({ plan }),
      });
      showToast(res.message || 'Subscription updated!', 'success');
      await loadDashboard(false);
      await refreshUser();
    } catch (err: any) {
      showToast(err.message || 'Could not activate subscription.', 'error');
    } finally {
      setSubBusy(null);
    }
  };

  const handleAccept = async () => {
    if (!acceptTarget) return;
    setBusyId(acceptTarget.id);
    try {
      await apiRequest(`/dealer/bookings/${acceptTarget.id}/accept`, {
        method: 'POST',
        body: JSON.stringify({ etaMinutes: parseInt(initialEta, 10) || 25 }),
      });
      setAcceptTarget(null);
      setTab('accepted');
      showToast('Accepted! Status update sent to customer in chat.', 'success');
      await loadDashboard(false);
    } catch (err: any) {
      showToast(err.message || 'Failed to accept request.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await apiRequest(`/dealer/bookings/${rejectTarget.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({
          reason: rejectReason.trim() || 'Currently unavailable for this slot',
        }),
      });
      setRejectTarget(null);
      setRejectReason('Currently unavailable for this slot');
      showToast('Request rejected.', 'info');
      await loadDashboard(false);
    } catch (err: any) {
      showToast(err.message || 'Failed to reject request.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusUpdate = async () => {
    if (!updateTarget) return;
    setBusyId(updateTarget.id);
    try {
      await apiRequest(`/dealer/bookings/${updateTarget.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          etaMinutes: etaDraft ? parseInt(etaDraft, 10) : null,
          finalAmount: finalAmountDraft ? parseFloat(finalAmountDraft) : null,
          dealerNotes: dealerNotesDraft.trim(),
        }),
      });
      setUpdateTarget(null);
      showToast(`Status updated to ${nextStatus.replace(/_/g, ' ')} & sent in chat!`, 'success');
      await loadDashboard(false);
    } catch (err: any) {
      showToast(err.message || 'Failed to update booking status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePrices = async () => {
    setSavingPrices(true);
    setPricesSavedMsg('');
    try {
      const payload = pricesDraft.map((row) => ({
        scrapCategoryId: row.scrapCategoryId,
        isAccepted: row.isAccepted,
        pricePerUnit:
          row.unitType === 'custom'
            ? null
            : row.pricePerUnit !== null && row.pricePerUnit !== undefined
            ? Number(row.pricePerUnit)
            : null,
      }));
      await apiRequest('/dealer/prices', {
        method: 'PUT',
        body: JSON.stringify({ prices: payload }),
      });
      setPricesSavedMsg('Household scrap rates updated successfully.');
      showToast('Rates saved!', 'success');
      await loadDashboard(false);
    } catch (err: any) {
      showToast(err.message || 'Could not update prices.', 'error');
    } finally {
      setSavingPrices(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg('');
    try {
      await apiRequest('/dealer/profile', {
        method: 'PUT',
        body: JSON.stringify({
          businessName: profileForm.businessName.trim(),
          shopAddress: profileForm.shopAddress.trim(),
          area: profileForm.area.trim(),
          pincode: profileForm.pincode.trim(),
          serviceRadiusKm: parseFloat(profileForm.serviceRadiusKm) || 6,
          workingHours: profileForm.workingHours.trim(),
          isAvailable: profileForm.isAvailable,
          identityDocRef: profileForm.identityDocRef.trim() || null,
          businessDocRef: profileForm.businessDocRef.trim() || null,
        }),
      });
      setProfileSavedMsg('Shop profile saved.');
      showToast('Shop profile updated.', 'success');
      await loadDashboard(false);
      await refreshUser();
    } catch (err: any) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  if (!user || user.role !== 'DEALER') {
    return (
      <div className="min-h-[65vh] flex items-center justify-center bg-[#F4F1EA] p-6">
        <div className="k-card p-8 text-center max-w-sm">
          <div className="w-12 h-12 rounded-md bg-[#14452F] text-[#E4F0E9] flex items-center justify-center mx-auto mb-3">
            <Store className="w-6 h-6" />
          </div>
          <h2 className="font-display font-bold text-xl text-[#1E2421]">
            Dealer sign in required
          </h2>
          <p className="text-sm text-[#5A635E] mt-2">
            Sign in with your Raddi Wala account to manage pickup requests and rates.
          </p>
          <Link to="/dealer/auth" className="k-btn-primary mt-5 px-5 py-2.5 text-sm">
            Dealer Sign In
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode; badge?: number }> = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      key: 'new',
      label: 'New Requests',
      icon: <Inbox className="w-4 h-4" />,
      badge: buckets.newRequests.length,
    },
    {
      key: 'accepted',
      label: 'Active Bookings',
      icon: <Clock className="w-4 h-4" />,
      badge: buckets.acceptedBookings.length,
    },
    { key: 'today', label: "Today's Pickups", icon: <Calendar className="w-4 h-4" /> },
    { key: 'completed', label: 'Completed', icon: <CheckCircle2 className="w-4 h-4" /> },
    { key: 'prices', label: 'Scrap Rates', icon: <IndianRupee className="w-4 h-4" /> },
    { key: 'subscription', label: 'Subscription', icon: <CreditCard className="w-4 h-4" /> },
    { key: 'reviews', label: 'Reviews', icon: <Star className="w-4 h-4" /> },
    { key: 'profile', label: 'Shop Profile', icon: <Store className="w-4 h-4" /> },
  ];

  const isSubActive = data?.dealer.subscriptionStatus === 'ACTIVE';
  const planLabel =
    data?.dealer.subscriptionPlan === 'YEARLY'
      ? 'Yearly Plan'
      : data?.dealer.subscriptionPlan === 'MONTHLY'
      ? 'Monthly Plan'
      : 'No Active Plan';

  const renderBookingCard = (b: Booking, isNew = false) => {
    const canChat = !isNew && b.status !== 'REJECTED' && b.status !== 'CANCELLED';
    return (
      <div
        key={b.id}
        className="k-card p-5 space-y-3.5 hover:border-[#227A4E] transition-colors"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-extrabold text-xs text-[#14452F] bg-[#E4F0E9] px-2.5 py-0.5 rounded-full">
                #{b.bookingNumber}
              </span>
              <StatusBadge status={b.status} />
            </div>
            <p className="font-display font-bold text-lg text-[#1E2421] mt-2">
              {b.customer?.fullName || 'Household Customer'}
            </p>
            <p className="text-xs text-[#5A635E] flex items-center gap-1.5 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-[#227A4E] shrink-0" />
              <span>
                {b.pickupAddress} · <strong className="text-[#1E2421]">{b.distanceKm} km</strong>
              </span>
            </p>
            {isNew && (
              <p className="text-[11px] text-[#5A635E] flex items-center gap-1 mt-1">
                <Lock className="w-3 h-3 text-[#227A4E]" />
                Full address &amp; phone unlock after acceptance.
              </p>
            )}
          </div>

          <div className="text-right">
            {b.finalAmount !== null && b.finalAmount !== undefined ? (
              <>
                <p className="text-[11px] font-medium text-[#5A635E]">Direct Payout</p>
                <p className="font-display text-2xl font-extrabold text-[#14452F] k-tabular">
                  ₹{b.finalAmount.toFixed(0)}
                </p>
                <p className="text-[10px] font-semibold text-[#227A4E]">0% commission</p>
              </>
            ) : b.estimatedTotal !== null && b.estimatedTotal !== undefined ? (
              <>
                <p className="text-[11px] font-medium text-[#5A635E]">Est. Total</p>
                <p className="font-display text-2xl font-extrabold text-[#227A4E] k-tabular">
                  ₹{b.estimatedTotal.toFixed(0)}
                </p>
              </>
            ) : (
              <span className="text-xs font-semibold text-[#5A635E] bg-[#E4F0E9] px-2.5 py-1 rounded-full">
                Custom quote
              </span>
            )}
            {b.etaMinutes && b.status !== 'COMPLETED' && (
              <p className="text-[11px] font-bold text-[#14452F] bg-[#E4F0E9] border border-[#CBE6D0] px-2.5 py-0.5 rounded-full mt-1.5 inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                ETA: {b.etaMinutes} min
              </p>
            )}
          </div>
        </div>

        {/* Items */}
        <div className="flex flex-wrap gap-1.5">
          {b.items.map((item, idx) => (
            <span
              key={idx}
              className="px-2.5 py-1 rounded-lg bg-[#F4F1EA] border border-[#E0E8E1] text-xs font-medium text-[#1E2421]"
            >
              {item.name}
              {item.quantity ? `: ${item.quantity} ${item.unitType}` : ''}
              {item.pricePerUnit !== null && item.unitType !== 'custom'
                ? ` @ ₹${item.pricePerUnit}/${item.unitType}`
                : ''}
            </span>
          ))}
        </div>

        {/* Customer Photos */}
        {b.photos && b.photos.length > 0 ? (
          <div>
            <p className="text-[11px] font-semibold text-[#1E2421] mb-2 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#227A4E]" />
              Customer scrap photos ({b.photos.length}) — click to zoom
            </p>
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {b.photos.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setLightbox({ photos: b.photos, index: idx, bookingNumber: b.bookingNumber })
                  }
                  className="shrink-0 group relative rounded-md overflow-hidden border border-[#E0E8E1] hover:border-[#227A4E] transition-all"
                >
                  <img
                    src={url}
                    alt={`Uploaded scrap ${idx + 1}`}
                    className="w-20 h-20 object-cover"
                    onError={(e) => {
                      const img = e.currentTarget;
                      img.style.display = 'none';
                      const fb = img.nextElementSibling as HTMLElement | null;
                      if (fb) fb.style.display = 'flex';
                    }}
                  />
                  <div
                    style={{ display: 'none' }}
                    className="w-20 h-20 bg-[#E4F0E9] items-center justify-center text-[10px] font-medium text-[#5A635E] px-1 text-center"
                  >
                    Unavailable
                  </div>
                  <span className="absolute inset-0 bg-[#14452F]/0 group-hover:bg-[#14452F]/30 flex items-center justify-center transition-colors">
                    <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {b.userNotes && (
          <p className="text-xs bg-[#E4F0E9] text-[#14452F] px-3 py-2 rounded-md">
            <strong>Customer note:</strong> {b.userNotes}
          </p>
        )}

        {/* Footer Actions */}
        <div className="pt-3 border-t border-[#E4F0E9] flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#5A635E] flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#227A4E]" />
              {b.pickupType === 'ASAP'
                ? 'ASAP Pickup'
                : `${b.scheduledDate || 'Today'} ${b.scheduledTime || ''}`}
            </span>
            {canChat && b.customer?.phone && (
              <a
                href={`tel:${b.customer.phone}`}
                className="inline-flex items-center gap-1 font-semibold text-[#14452F] hover:underline"
              >
                <Phone className="w-3.5 h-3.5 text-[#227A4E]" />
                {b.customer.phone}
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isNew ? (
              <>
                <button
                  type="button"
                  disabled={busyId === b.id}
                  onClick={() => {
                    setRejectTarget(b);
                    setRejectReason('Currently unavailable for this slot');
                  }}
                  className="px-3.5 py-2 rounded-md border border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2] text-xs font-semibold transition-colors"
                >
                  <X className="w-3.5 h-3.5 inline mr-1" />
                  Reject
                </button>
                <button
                  type="button"
                  disabled={busyId === b.id}
                  onClick={() => {
                    setAcceptTarget(b);
                    setInitialEta('25');
                  }}
                  className="k-btn-primary py-2 px-4 text-xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  Accept
                </button>
              </>
            ) : (
              <>
                {canChat && (
                  <button
                    type="button"
                    onClick={() => setChatBooking(b)}
                    className="k-btn-secondary py-2 px-3.5 text-xs"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#227A4E]" />
                    Chat {b.messageCount ? `(${b.messageCount})` : ''}
                  </button>
                )}
                {b.status !== 'COMPLETED' &&
                  b.status !== 'CANCELLED' &&
                  b.status !== 'REJECTED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setUpdateTarget(b);
                        setNextStatus(
                          b.status === 'DEALER_ACCEPTED'
                            ? 'DEALER_ON_THE_WAY'
                            : b.status === 'DEALER_ON_THE_WAY'
                            ? 'ARRIVING_SOON'
                            : b.status === 'ARRIVING_SOON'
                            ? 'SCRAP_COLLECTED'
                            : 'COMPLETED'
                        );
                        setEtaDraft(b.etaMinutes ? String(b.etaMinutes) : '');
                        setFinalAmountDraft(
                          b.finalAmount
                            ? String(b.finalAmount)
                            : b.estimatedTotal
                            ? String(Math.round(b.estimatedTotal))
                            : ''
                        );
                        setDealerNotesDraft(b.dealerNotes || '');
                      }}
                      className="k-btn-fresh py-2 px-4 text-xs"
                    >
                      Update Status
                    </button>
                  )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F1EA] pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Sidebar (mirrors KUDHA mockup cleanly) */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-20 space-y-4">
            <div className="k-card p-3 space-y-1">
              {navItems.map((item) => {
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key)}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-md text-sm font-semibold transition-all ${
                      active
                        ? 'bg-[#14452F] text-white shadow-sm'
                        : 'text-[#3A4F42] hover:bg-[#E4F0E9] hover:text-[#14452F]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      {item.label}
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          active
                            ? 'bg-[#E4F0E9] text-[#14452F]'
                            : 'bg-[#227A4E] text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Sidebar Subscription Status Card */}
            <div className="rounded-md bg-[#E4F0E9] border border-[#CBE6D0] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#227A4E]">
                  {isSubActive ? planLabel : 'Subscription'}
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    isSubActive ? 'bg-[#227A4E] k-pulse-dot' : 'bg-[#D97706]'
                  }`}
                />
              </div>
              <p className="font-display font-extrabold text-sm text-[#14452F]">
                {isSubActive
                  ? `${data?.dealer.daysRemaining ?? 0} days remaining`
                  : 'Choose a dealer plan'}
              </p>
              <p className="text-[11px] text-[#3A4F42] leading-snug">
                Direct scrap payouts between you &amp; customers. <strong>0% commission</strong>.
              </p>
              <button
                type="button"
                onClick={() => setTab('subscription')}
                className="w-full py-2 rounded-full bg-[#14452F] hover:bg-[#227A4E] text-white text-xs font-semibold transition-colors"
              >
                {isSubActive ? 'Manage Plan' : 'View Plans (₹1,111/mo)'}
              </button>
            </div>
          </aside>

          {/* Main Workspace */}
          <div className="lg:col-span-9 space-y-5 min-w-0">
            {/* Compact Top Banner */}
            <div className="rounded-md bg-[#14452F] text-white p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-2xl font-extrabold tracking-tight">
                      {data?.dealer.businessName || user.dealerProfile?.businessName || 'Dealer Hub'}
                    </h1>
                    {data?.dealer.isVerified && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-[#E4F0E9] text-[11px] font-bold">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    )}
                    {data?.dealer.isDemo && (
                      <span className="px-2 py-0.5 rounded-full bg-white/10 text-[#E4F0E9] text-[10px] font-semibold">
                        Demo
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#E4F0E9] mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {data?.dealer.area || 'Mira Road East'} ({data?.dealer.pincode || '401107'})
                    </span>
                    <span>•</span>
                    <span>{data?.dealer.serviceRadiusKm ?? 7.5} km radius</span>
                    <span>•</span>
                    <span>{data?.dealer.workingHours || '8:30 AM – 7:30 PM'}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {data && (
                    <button
                      type="button"
                      onClick={handleToggleAvailability}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                        data.dealer.isAvailable
                          ? 'bg-[#E4F0E9] text-[#14452F] hover:bg-white'
                          : 'bg-white/15 text-white border border-white/25 hover:bg-white/25'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {data.dealer.isAvailable
                        ? isSubActive
                          ? 'Online & Listed'
                          : 'Unlisted (Plan Required)'
                        : 'Paused'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => loadDashboard(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 border border-white/20 text-white hover:bg-white/20 text-xs font-semibold transition-colors"
                    aria-label="Refresh dashboard"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Unsubscribed Warning Banner */}
            {data && !isSubActive && (
              <div className="rounded-md bg-[#FEF3C7] border border-[#F59E0B]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <CreditCard className="w-5 h-5 text-[#92400E] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-display font-bold text-sm text-[#78350F]">
                      Your shop is currently hidden from customers
                    </p>
                    <p className="text-xs text-[#92400E] mt-0.5">
                      An active Monthly (₹1,111) or Yearly (₹11,111) subscription is required to
                      list your shop and receive household pickup requests.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('subscription')}
                  className="px-4 py-2 rounded-full bg-[#14452F] hover:bg-[#227A4E] text-white text-xs font-bold shrink-0 transition-colors"
                >
                  Activate Plan →
                </button>
              </div>
            )}

            {/* Mobile Horizontal Tabs */}
            <div className="lg:hidden flex gap-2 overflow-x-auto pb-1">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
                    tab === item.key
                      ? 'bg-[#14452F] text-white border-[#14452F]'
                      : 'bg-white text-[#3A4F42] border-[#E0E8E1]'
                  }`}
                >
                  {item.label}
                  {typeof item.badge === 'number' && item.badge > 0 ? ` (${item.badge})` : ''}
                </button>
              ))}
            </div>

            {error && (
              <div className="p-3 rounded-md bg-[#FEE2E2] text-[#991B1B] text-xs font-medium">
                {error}
              </div>
            )}

            {/* Search Bar on Booking Tabs */}
            {['new', 'accepted', 'today', 'completed'].includes(tab) && (
              <div className="max-w-md">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by booking #, customer name, area or PIN..."
                  className="k-input py-2 text-xs"
                />
              </div>
            )}

            {loading || !data ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="h-24 rounded-md k-shimmer" />
                  <div className="h-24 rounded-md k-shimmer" />
                  <div className="h-24 rounded-md k-shimmer" />
                  <div className="h-24 rounded-md k-shimmer" />
                </div>
                <div className="h-60 rounded-md k-shimmer" />
              </div>
            ) : (
              <div key={tab} className="k-step-in space-y-5">
                {/* OVERVIEW TAB */}
                {tab === 'overview' && (
                  <>
                    {/* 4 Crisp KPI Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                      <div className="k-card p-4">
                        <p className="text-xs font-medium text-[#5A635E]">New Requests</p>
                        <p className="font-display text-3xl font-extrabold text-[#14452F] mt-1 k-tabular">
                          {data.summary.newRequests}
                        </p>
                      </div>
                      <div className="k-card p-4">
                        <p className="text-xs font-medium text-[#5A635E]">Today&apos;s Pickups</p>
                        <p className="font-display text-3xl font-extrabold text-[#1E2421] mt-1 k-tabular">
                          {data.summary.todayCollections}
                        </p>
                      </div>
                      <div className="k-card p-4">
                        <p className="text-xs font-medium text-[#5A635E]">Direct Payouts</p>
                        <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#227A4E] mt-1 k-tabular">
                          ₹{data.summary.totalDirectPayout.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] font-semibold text-[#5A635E] mt-0.5">
                          0% platform cut
                        </p>
                      </div>
                      <div className="k-card p-4">
                        <p className="text-xs font-medium text-[#5A635E]">Rating</p>
                        <p className="font-display text-3xl font-extrabold text-[#1E2421] mt-1 flex items-center gap-1.5 k-tabular">
                          {data.summary.avgRating !== null ? (
                            <>
                              {data.summary.avgRating.toFixed(1)}
                              <Star className="w-5 h-5 fill-[#D99B26] text-[#D99B26]" />
                            </>
                          ) : (
                            <span className="text-base font-semibold text-[#6B7F73]">New</span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Chart + Plan Overview */}
                    <div className="grid md:grid-cols-12 gap-4">
                      <div className="md:col-span-8 k-card p-5">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h2 className="font-display font-bold text-base text-[#1E2421] flex items-center gap-2">
                              <TrendingUp className="w-4 h-4 text-[#227A4E]" />
                              7-Day Direct Scrap Payouts
                            </h2>
                            <p className="text-[11px] text-[#5A635E]">
                              Settled directly between you and customers
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-[#E4F0E9] text-[#14452F] text-[10px] font-bold">
                            0% Fee
                          </span>
                        </div>
                        <div className="h-52 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data.earningsChart || []}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#E0E8E1" vertical={false} />
                              <XAxis
                                dataKey="label"
                                tick={{ fontSize: 11, fill: '#5A635E' }}
                                axisLine={false}
                                tickLine={false}
                              />
                              <YAxis
                                tick={{ fontSize: 11, fill: '#5A635E' }}
                                axisLine={false}
                                tickLine={false}
                                width={42}
                              />
                              <Tooltip
                                formatter={(value: any) => [`₹${value}`, 'Direct Payout']}
                                contentStyle={{
                                  borderRadius: 12,
                                  border: '1px solid #E0E8E1',
                                  fontSize: 12,
                                }}
                              />
                              <Bar dataKey="payout" fill="#227A4E" radius={[8, 8, 0, 0]} maxBarSize={38} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      <div className="md:col-span-4 rounded-md bg-[#14452F] text-white p-5 flex flex-col justify-between">
                        <div>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-[#E4F0E9] text-[10px] font-bold">
                            <Sparkles className="w-3 h-3" />
                            KUDHA Partner Plan
                          </span>
                          <h3 className="font-display text-xl font-extrabold mt-3">
                            {isSubActive ? planLabel : 'Start Your Plan'}
                          </h3>
                          <p className="text-xs text-[#E4F0E9] mt-1 leading-relaxed">
                            {isSubActive
                              ? `Active • ${data.dealer.daysRemaining ?? 0} days left. Pay only a flat subscription — zero commission per pickup.`
                              : 'Pay ₹1,111/month or ₹11,111/year and keep 100% of every household scrap deal.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab('subscription')}
                          className="mt-5 w-full py-2.5 rounded-full bg-[#E4F0E9] hover:bg-white text-[#14452F] text-xs font-bold transition-colors"
                        >
                          {isSubActive ? 'View / Switch Plan' : 'Subscribe Now'}
                        </button>
                      </div>
                    </div>

                    {/* Recent Pending Requests Preview */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display font-bold text-lg text-[#1E2421]">
                          Recent Requests
                        </h2>
                        <button
                          type="button"
                          onClick={() => setTab('new')}
                          className="text-xs font-bold text-[#227A4E] hover:underline"
                        >
                          View All ({buckets.newRequests.length})
                        </button>
                      </div>
                      {buckets.newRequests.length === 0 ? (
                        <div className="k-card p-8 text-center text-sm text-[#5A635E]">
                          All caught up! No pending household requests right now.
                        </div>
                      ) : (
                        buckets.newRequests.slice(0, 3).map((b) => renderBookingCard(b, true))
                      )}
                    </div>
                  </>
                )}

                {/* SUBSCRIPTION TAB */}
                {tab === 'subscription' && (
                  <div className="space-y-5">
                    <div className="k-card p-6 bg-[#E4F0E9] border-[#CBE6D0]">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#227A4E]">
                            Platform Revenue Model
                          </span>
                          <h2 className="font-display text-2xl font-extrabold text-[#14452F] mt-1">
                            Flat Dealer Subscription — 0% Commission
                          </h2>
                          <p className="text-sm text-[#3A4F42] mt-1 max-w-xl">
                            Final scrap payments are handled directly between you and the household
                            customer. KUDHA earns solely through your flat monthly or yearly plan.
                          </p>
                        </div>
                        {isSubActive && (
                          <div className="bg-white border border-[#CBE6D0] rounded-md px-4 py-3 text-xs">
                            <p className="font-bold text-[#14452F] flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-[#227A4E]" />
                              {planLabel} Active
                            </p>
                            <p className="text-[#5A635E] mt-1">
                              {data.dealer.daysRemaining ?? 0} days remaining
                            </p>
                            {data.dealer.subscriptionRef && (
                              <p className="text-[10px] text-[#6B7F73] mt-0.5">
                                Ref: {data.dealer.subscriptionRef}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Two Plan Cards */}
                    <div className="grid md:grid-cols-2 gap-5">
                      {/* Monthly Plan */}
                      <div
                        className={`k-card p-6 flex flex-col justify-between ${
                          data.dealer.subscriptionPlan === 'MONTHLY' && isSubActive
                            ? 'border-[#227A4E] ring-2 ring-[#227A4E]/25'
                            : ''
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <h3 className="font-display font-extrabold text-xl text-[#1E2421]">
                              Monthly Plan
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#E4F0E9] text-[#14452F] text-[11px] font-bold">
                              30 days
                            </span>
                          </div>
                          <div className="mt-4 flex items-baseline gap-1">
                            <span className="font-display text-4xl font-extrabold text-[#14452F] k-tabular">
                              ₹1,111
                            </span>
                            <span className="text-sm text-[#5A635E] font-medium">/ month</span>
                          </div>

                          <ul className="mt-5 space-y-2.5 text-sm text-[#3A4F42]">
                            {[
                              'Unlimited household pickup requests',
                              '0% commission — keep 100% of direct payouts',
                              'Customer scrap photos & live chat',
                              'Full control over all 10 category rates',
                              'Listed across your Bhayandar / Mira Road radius',
                            ].map((feat) => (
                              <li key={feat} className="flex items-start gap-2">
                                <CheckCircle2 className="w-4 h-4 text-[#227A4E] shrink-0 mt-0.5" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          disabled={
                            subBusy !== null ||
                            (data.dealer.subscriptionPlan === 'MONTHLY' && isSubActive)
                          }
                          onClick={() => handleActivatePlan('MONTHLY')}
                          className="mt-6 w-full k-btn-secondary py-3 text-sm"
                        >
                          {subBusy === 'MONTHLY'
                            ? 'Activating...'
                            : data.dealer.subscriptionPlan === 'MONTHLY' && isSubActive
                            ? 'Current Active Plan'
                            : 'Choose Monthly — ₹1,111'}
                        </button>
                      </div>

                      {/* Yearly Plan */}
                      <div
                        className={`rounded-md bg-[#14452F] text-white p-6 shadow-lg flex flex-col justify-between border border-[#227A4E] ${
                          data.dealer.subscriptionPlan === 'YEARLY' && isSubActive
                            ? 'ring-2 ring-[#E4F0E9]'
                            : ''
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display font-extrabold text-xl">Yearly Plan</h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#E4F0E9] text-[#14452F] text-[11px] font-bold">
                              Save ₹2,221/yr
                            </span>
                          </div>
                          <div className="mt-4 flex items-baseline gap-1">
                            <span className="font-display text-4xl font-extrabold k-tabular">
                              ₹11,111
                            </span>
                            <span className="text-sm text-[#E4F0E9] font-medium">/ year</span>
                          </div>
                          <p className="text-xs text-[#E4F0E9] mt-1">
                            365 days — ~₹926/month effective cost
                          </p>

                          <ul className="mt-5 space-y-2.5 text-sm text-[#E4F0E9]">
                            {[
                              'Everything in Monthly Plan for a full year',
                              '0% commission — direct payouts stay yours',
                              '2 months savings compared to monthly billing',
                              'Priority partner listing support',
                              'Verified shop profile review assistance',
                            ].map((feat) => (
                              <li key={feat} className="flex items-start gap-2">
                                <CheckCircle2 className="w-4 h-4 text-[#86EFAC] shrink-0 mt-0.5" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          disabled={
                            subBusy !== null ||
                            (data.dealer.subscriptionPlan === 'YEARLY' && isSubActive)
                          }
                          onClick={() => handleActivatePlan('YEARLY')}
                          className="mt-6 w-full py-3 rounded-full bg-[#E4F0E9] hover:bg-white text-[#14452F] font-bold text-sm transition-colors disabled:opacity-60"
                        >
                          {subBusy === 'YEARLY'
                            ? 'Activating...'
                            : data.dealer.subscriptionPlan === 'YEARLY' && isSubActive
                            ? 'Current Active Plan'
                            : 'Choose Yearly — ₹11,111'}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[#6B7F73] text-center">
                      Demo mode: plan activation updates your dealer account immediately without
                      charging a card. Connect Razorpay / UPI AutoPay for live production billing.
                    </p>
                  </div>
                )}

                {tab === 'new' && (
                  <div className="space-y-4">
                    {buckets.newRequests.length === 0 ? (
                      <div className="k-card p-12 text-center">
                        <Inbox className="w-8 h-8 text-[#6B7F73] mx-auto mb-2" />
                        <p className="font-display font-bold text-[#1E2421]">
                          No new pickup requests right now
                        </p>
                      </div>
                    ) : (
                      buckets.newRequests.map((b) => renderBookingCard(b, true))
                    )}
                  </div>
                )}

                {tab === 'accepted' && (
                  <div className="space-y-4">
                    {buckets.acceptedBookings.length === 0 ? (
                      <div className="k-card p-12 text-center text-sm text-[#5A635E]">
                        No active accepted bookings right now.
                      </div>
                    ) : (
                      buckets.acceptedBookings.map((b) => renderBookingCard(b, false))
                    )}
                  </div>
                )}

                {tab === 'today' && (
                  <div className="space-y-4">
                    {buckets.todayCollections.length === 0 ? (
                      <div className="k-card p-12 text-center text-sm text-[#5A635E]">
                        No collections scheduled for today yet.
                      </div>
                    ) : (
                      buckets.todayCollections.map((b) =>
                        renderBookingCard(b, b.status === 'REQUEST_SENT')
                      )
                    )}
                  </div>
                )}

                {tab === 'completed' && (
                  <div className="space-y-4">
                    {buckets.completedOrders.length === 0 ? (
                      <div className="k-card p-12 text-center text-sm text-[#5A635E]">
                        No completed orders yet.
                      </div>
                    ) : (
                      buckets.completedOrders.map((b) => renderBookingCard(b, false))
                    )}
                  </div>
                )}

                {tab === 'reviews' && (
                  <div className="grid md:grid-cols-2 gap-4">
                    {data.reviews.length === 0 ? (
                      <div className="k-card p-12 text-center text-sm text-[#5A635E] md:col-span-2">
                        No customer reviews yet.
                      </div>
                    ) : (
                      data.reviews.map((r) => (
                        <div key={r.id} className="k-card p-5">
                          <div className="flex items-center justify-between">
                            <span className="font-display font-bold text-sm text-[#1E2421]">
                              {r.customerName}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] font-bold text-xs">
                              <Star className="w-3 h-3 fill-[#D99B26] text-[#D99B26]" />
                              {r.rating}/5
                            </span>
                          </div>
                          {r.comment && (
                            <p className="text-sm text-[#5A635E] mt-2 leading-relaxed">
                              {r.comment}
                            </p>
                          )}
                          <p className="text-[11px] text-[#6B7F73] mt-2">
                            {new Date(r.createdAt).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* PRICE MANAGEMENT */}
                {tab === 'prices' && (
                  <div className="k-card p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-[#E4F0E9]">
                      <div>
                        <h2 className="font-display font-bold text-lg text-[#1E2421] flex items-center gap-2">
                          <IndianRupee className="w-5 h-5 text-[#227A4E]" />
                          Manage Household Scrap Rates
                        </h2>
                        <p className="text-xs text-[#5A635E] mt-0.5">
                          Choose accepted categories and set your rate per kg or per piece.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={savingPrices}
                        onClick={handleSavePrices}
                        className="k-btn-primary px-5 py-2.5 text-xs"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {savingPrices ? 'Saving...' : 'Save All Rates'}
                      </button>
                    </div>

                    {pricesSavedMsg && (
                      <div className="mb-4 p-3 rounded-md bg-[#E4F0E9] text-[#14452F] text-xs font-semibold">
                        {pricesSavedMsg}
                      </div>
                    )}

                    <div className="grid md:grid-cols-2 gap-3">
                      {pricesDraft.map((row, idx) => (
                        <div
                          key={row.scrapCategoryId}
                          className={`p-4 rounded-md border flex items-center justify-between gap-3 transition-colors ${
                            row.isAccepted
                              ? 'bg-[#F4F1EA] border-[#E0E8E1]'
                              : 'bg-[#F3F4F6] border-[#E5E7EB] opacity-75'
                          }`}
                        >
                          <label className="flex items-center gap-3 cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={row.isAccepted}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setPricesDraft((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, isAccepted: checked } : item
                                  )
                                );
                              }}
                              className="w-4 h-4 accent-[#14452F] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-display font-bold text-sm text-[#1E2421] truncate">
                                {row.name}
                              </p>
                              <p className="text-[11px] text-[#5A635E]">Unit: {row.unitLabel}</p>
                            </div>
                          </label>

                          {row.unitType === 'custom' ? (
                            <span className="text-[11px] font-semibold text-[#5A635E] px-2.5 py-1.5 rounded-lg bg-white border border-[#E0E8E1] shrink-0">
                              Custom quote
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-xs font-bold text-[#1E2421]">₹</span>
                              <input
                                type="number"
                                min="0"
                                step="0.5"
                                disabled={!row.isAccepted}
                                value={row.pricePerUnit ?? ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setPricesDraft((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            pricePerUnit: val === '' ? null : parseFloat(val),
                                          }
                                        : item
                                    )
                                  );
                                }}
                                className="k-input w-20 py-1.5 text-sm text-right"
                              />
                              <span className="text-xs font-semibold text-[#5A635E] w-11">
                                /{row.unitType}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SHOP PROFILE */}
                {tab === 'profile' && (
                  <form onSubmit={handleSaveProfile} className="k-card p-6 max-w-2xl space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4F0E9]">
                      <div className="flex items-center gap-2.5">
                        <Store className="w-5 h-5 text-[#227A4E]" />
                        <h2 className="font-display font-bold text-lg text-[#1E2421]">
                          Shop Profile &amp; Verification
                        </h2>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          data.dealer.isVerified
                            ? 'bg-[#E4F0E9] text-[#14452F]'
                            : 'bg-[#FEF3C7] text-[#92400E]'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {data.dealer.isVerified ? 'Verified' : 'Pending Review'}
                      </span>
                    </div>

                    {profileSavedMsg && (
                      <div className="p-3 rounded-md bg-[#E4F0E9] text-[#14452F] text-xs font-semibold">
                        {profileSavedMsg}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                        Business Name
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.businessName}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, businessName: e.target.value })
                        }
                        className="k-input py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                        Shop Address
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.shopAddress}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, shopAddress: e.target.value })
                        }
                        className="k-input py-2.5 text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                          Area
                        </label>
                        <select
                          value={profileForm.area}
                          onChange={(e) => setProfileForm({ ...profileForm, area: e.target.value })}
                          className="k-input py-2 text-sm"
                        >
                          <option value="Mira Road East">Mira Road East</option>
                          <option value="Bhayandar West">Bhayandar West</option>
                          <option value="Bhayandar East">Bhayandar East</option>
                          <option value="Mira Road West / Kashimira">Mira Road West</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                          PIN Code
                        </label>
                        <input
                          type="text"
                          required
                          value={profileForm.pincode}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, pincode: e.target.value })
                          }
                          className="k-input py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                          Radius (km)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="25"
                          step="0.5"
                          value={profileForm.serviceRadiusKm}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, serviceRadiusKm: e.target.value })
                          }
                          className="k-input py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                        Working Hours
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.workingHours}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, workingHours: e.target.value })
                        }
                        className="k-input py-2 text-sm"
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#E4F0E9]">
                      <div>
                        <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                          Identity Document Reference
                        </label>
                        <input
                          type="text"
                          value={profileForm.identityDocRef}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, identityDocRef: e.target.value })
                          }
                          placeholder="e.g. AADHAAR-XXXX"
                          className="k-input py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                          Business / Shop Proof Reference
                        </label>
                        <input
                          type="text"
                          value={profileForm.businessDocRef}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, businessDocRef: e.target.value })
                          }
                          placeholder="e.g. SHOP-ACT-123"
                          className="k-input py-2 text-sm"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="k-btn-primary px-6 py-2.5 text-sm"
                    >
                      <Save className="w-4 h-4" />
                      {savingProfile ? 'Saving...' : 'Save Profile'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reject Request Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 backdrop-blur-[2px] k-backdrop-in"
          onClick={() => setRejectTarget(null)}
        >
          <div
            className="k-card max-w-sm w-full p-6 shadow-2xl k-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display font-bold text-lg text-[#1E2421]">Reject Request?</h3>
              <button type="button" onClick={() => setRejectTarget(null)}>
                <X className="w-5 h-5 text-[#5A635E]" />
              </button>
            </div>
            <p className="text-xs text-[#5A635E] mb-3">
              Share a short reason with{' '}
              <strong className="text-[#1E2421]">{rejectTarget.customer?.fullName}</strong> for #{rejectTarget.bookingNumber}.
            </p>
            <textarea
              rows={2}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="k-input text-xs"
              placeholder="e.g. Currently unavailable for this slot"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="k-btn-secondary py-2 px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === rejectTarget.id}
                onClick={handleConfirmReject}
                className="px-4 py-2 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {busyId === rejectTarget.id ? 'Rejecting...' : 'Reject Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Accept Booking Modal */}
      {acceptTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 backdrop-blur-[2px] k-backdrop-in"
          onClick={() => setAcceptTarget(null)}
        >
          <div
            className="bg-white rounded-md border border-[#E0E8E1] max-w-sm w-full p-6 shadow-2xl k-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-bold text-lg text-[#1E2421]">Accept Pickup Request</h3>
            <p className="text-xs text-[#5A635E] mt-1">
              Set your estimated arrival time (minutes) for{' '}
              <strong className="text-[#1E2421]">{acceptTarget.customer?.fullName}</strong>.
            </p>
            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                Estimated Arrival (minutes)
              </label>
              <input
                type="number"
                min="5"
                max="240"
                value={initialEta}
                onChange={(e) => setInitialEta(e.target.value)}
                className="k-input py-2 text-sm"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAcceptTarget(null)}
                className="k-btn-secondary py-2 px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === acceptTarget.id}
                onClick={handleAccept}
                className="k-btn-primary py-2 px-4 text-xs"
              >
                Confirm &amp; Accept
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Update Status Modal */}
      {updateTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 backdrop-blur-[2px] k-backdrop-in"
          onClick={() => setUpdateTarget(null)}
        >
          <div
            className="bg-white rounded-md border border-[#E0E8E1] max-w-sm w-full p-6 shadow-2xl space-y-4 k-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#1E2421]">Update Pickup</h3>
              <button type="button" onClick={() => setUpdateTarget(null)}>
                <X className="w-5 h-5 text-[#5A635E]" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['DEALER_ON_THE_WAY', 'On The Way', 1],
                  ['ARRIVING_SOON', 'Arriving Soon', 2],
                  ['SCRAP_COLLECTED', 'Scrap Collected', 3],
                  ['COMPLETED', 'Completed', 4],
                ] as const
              ).map(([val, label, rank]) => {
                const statusOrder: Record<string, number> = {
                  DEALER_ACCEPTED: 0,
                  DEALER_ON_THE_WAY: 1,
                  ARRIVING_SOON: 2,
                  SCRAP_COLLECTED: 3,
                  COMPLETED: 4,
                };
                const isBackward = rank < (statusOrder[updateTarget.status] ?? 0);
                return (
                  <button
                    key={val}
                    type="button"
                    disabled={isBackward}
                    onClick={() => setNextStatus(val)}
                    className={`py-2 px-2 rounded-md text-xs font-bold border transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                      nextStatus === val
                        ? 'bg-[#14452F] text-[#E4F0E9] border-[#14452F]'
                        : 'bg-[#F4F1EA] text-[#1E2421] border-[#D6CFC2] hover:border-[#227A4E]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                Manual ETA (minutes)
              </label>
              <input
                type="number"
                min="1"
                max="240"
                value={etaDraft}
                onChange={(e) => setEtaDraft(e.target.value)}
                placeholder="e.g. 15"
                className="k-input py-2 text-sm"
              />
            </div>

            {(nextStatus === 'SCRAP_COLLECTED' || nextStatus === 'COMPLETED') && (
              <div>
                <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                  Final Direct Payout (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={finalAmountDraft}
                  onChange={(e) => setFinalAmountDraft(e.target.value)}
                  placeholder="Enter final paid amount"
                  className="k-input py-2 text-sm"
                />
                <p className="text-[10px] text-[#5A635E] mt-1">
                  Settled directly with the customer — 0% platform commission.
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1E2421] mb-1">
                Note to Customer (optional)
              </label>
              <textarea
                rows={2}
                value={dealerNotesDraft}
                onChange={(e) => setDealerNotesDraft(e.target.value)}
                placeholder="e.g. Reached main gate"
                className="k-input py-2 text-xs"
              />
            </div>

            <button
              type="button"
              disabled={busyId === updateTarget.id}
              onClick={handleStatusUpdate}
              className="w-full k-btn-primary py-2.5 text-sm"
            >
              Save &amp; Notify in Chat
            </button>
          </div>
        </div>
      )}

      {/* Photo Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/85 backdrop-blur-sm k-backdrop-in"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-[#14452F] rounded-md border border-white/15 p-4 shadow-2xl k-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white mb-3 px-1">
              <div>
                <p className="font-display font-bold text-sm">Booking #{lightbox.bookingNumber}</p>
                <p className="text-xs text-[#E4F0E9]">
                  Photo {lightbox.index + 1} of {lightbox.photos.length}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={lightbox.photos[lightbox.index]}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold"
                >
                  Open Full
                </a>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                  aria-label="Close preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative bg-black/40 rounded-md overflow-hidden flex items-center justify-center min-h-[300px] max-h-[70vh]">
              <img
                src={lightbox.photos[lightbox.index]}
                alt={`Scrap photo ${lightbox.index + 1}`}
                className="max-h-[70vh] w-auto object-contain"
              />
              {lightbox.photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index - 1 + prev.photos.length) % prev.photos.length,
                            }
                          : null
                      )
                    }
                    className="absolute left-3 p-2 rounded-full bg-white/90 text-[#1E2421] shadow hover:bg-white"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev ? { ...prev, index: (prev.index + 1) % prev.photos.length } : null
                      )
                    }
                    className="absolute right-3 p-2 rounded-full bg-white/90 text-[#1E2421] shadow hover:bg-white"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Static bottom-right Chat Window (portaled to body) */}
      <ChatDrawer
        bookingId={chatBooking?.id || null}
        bookingNumber={chatBooking?.bookingNumber}
        bookingStatus={chatBooking?.status}
        etaMinutes={chatBooking?.etaMinutes}
        counterpartyName={chatBooking?.customer?.fullName}
        counterpartyPhone={chatBooking?.customer?.phone}
        canChat={Boolean(
          chatBooking &&
            !['REQUEST_SENT', 'CANCELLED', 'REJECTED'].includes(chatBooking.status)
        )}
        onClose={() => {
          setChatBooking(null);
          loadDashboard(true);
        }}
      />
    </div>
  );
};

export default DealerDashboardPage;
