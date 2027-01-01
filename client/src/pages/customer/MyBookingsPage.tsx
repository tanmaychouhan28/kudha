import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ChatDrawer } from '../../components/common/ChatDrawer';
import {
  Clock,
  Phone,
  MessageCircle,
  Calendar,
  MapPin,
  Star,
  X,
  RefreshCw,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
} from 'lucide-react';

const TRACK_STEPS = [
  { key: 'REQUEST_SENT', label: 'Request Sent' },
  { key: 'DEALER_ACCEPTED', label: 'Accepted' },
  { key: 'DEALER_ON_THE_WAY', label: 'On The Way' },
  { key: 'ARRIVING_SOON', label: 'Arriving Soon' },
  { key: 'SCRAP_COLLECTED', label: 'Collected' },
  { key: 'COMPLETED', label: 'Completed' },
];

const CHAT_ALLOWED_STATUSES = new Set([
  'DEALER_ACCEPTED',
  'DEALER_ON_THE_WAY',
  'ARRIVING_SOON',
  'SCRAP_COLLECTED',
  'COMPLETED',
]);

export const MyBookingsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Chat state
  const [chatBooking, setChatBooking] = useState<Booking | null>(null);

  // Cancel confirmation modal
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);

  // Reschedule modal
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('11:00');
  const [actionBusy, setActionBusy] = useState(false);

  // Review modal
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const prevStatusesRef = React.useRef<Record<string, string>>({});

  const loadBookings = async (silent = false) => {
    try {
      const res = await apiRequest<{ bookings: Booking[] }>('/bookings/my');
      const nextList = res.bookings || [];

      if (silent && Object.keys(prevStatusesRef.current).length > 0) {
        nextList.forEach((b) => {
          const prev = prevStatusesRef.current[b.id];
          if (prev && prev !== b.status) {
            showToast(
              `Booking #${b.bookingNumber} is now ${b.status.replace(/_/g, ' ')}`,
              'info'
            );
          }
        });
      }

      const map: Record<string, string> = {};
      nextList.forEach((b) => {
        map[b.id] = b.status;
      });
      prevStatusesRef.current = map;

      setBookings(nextList);
      setChatBooking((curr) =>
        curr ? nextList.find((item) => item.id === curr.id) || curr : null
      );
      setError('');
    } catch (err: any) {
      if (!silent) setError(err.message || 'Could not load your bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== 'CUSTOMER') {
      setLoading(false);
      return;
    }
    loadBookings(false);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadBookings(true);
      }
    }, 6000);
    return () => window.clearInterval(timer);
  }, [user]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setActionBusy(true);
    try {
      await apiRequest(`/bookings/${cancelTarget.id}/cancel`, { method: 'PATCH' });
      setCancelTarget(null);
      showToast('Pickup request cancelled.', 'info');
      await loadBookings();
    } catch (err: any) {
      showToast(err.message || 'Could not cancel booking.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReschedule = async () => {
    if (!rescheduleTarget || !newDate) return;
    setActionBusy(true);
    try {
      await apiRequest(`/bookings/${rescheduleTarget.id}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify({
          pickupType: 'CUSTOM',
          scheduledDate: newDate,
          scheduledTime: newTime,
        }),
      });
      setRescheduleTarget(null);
      showToast('Pickup slot rescheduled!', 'success');
      await loadBookings();
    } catch (err: any) {
      showToast(err.message || 'Could not reschedule booking.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewTarget) return;
    setActionBusy(true);
    try {
      await apiRequest(`/bookings/${reviewTarget.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment: comment.trim() || undefined }),
      });
      setReviewTarget(null);
      setComment('');
      setRating(5);
      showToast('Thank you for rating your dealer!', 'success');
      await loadBookings();
    } catch (err: any) {
      showToast(err.message || 'Could not submit review.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  if (!user || user.role !== 'CUSTOMER') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="k-card p-8 text-center max-w-sm">
          <h2 className="font-display font-bold text-xl text-[#1E2421]">Sign in to view bookings</h2>
          <p className="text-sm text-[#5A635E] mt-2">
            Track pickup requests, dealer arrival times, and past collections.
          </p>
          <Link to="/auth?redirect=/bookings" className="k-btn-primary mt-5 px-5 py-2.5 text-sm">
            Sign In
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F1EA] pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E2421]">
              My Bookings
            </h1>
            <p className="text-sm text-[#5A635E] mt-0.5">
              Track arrival estimates updated by your Raddi Wala and chat once accepted.
            </p>
          </div>
          <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadBookings(false)}
                      className="k-btn-secondary px-3.5 py-2 text-xs"
                    >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            <Link to="/sell" className="k-btn-primary px-4 py-2 text-xs">
              New Pickup
            </Link>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-md bg-[#FEE2E2] text-[#991B1B] text-xs font-medium">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            <div className="h-44 rounded-md k-shimmer" />
            <div className="h-44 rounded-md k-shimmer" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="k-card p-10 text-center">
            <p className="font-display font-bold text-lg text-[#1E2421]">No pickup requests yet</p>
            <p className="text-sm text-[#5A635E] mt-1">
              Start by selecting your household scrap and comparing nearby dealers.
            </p>
            <Link to="/sell" className="k-btn-primary mt-5 px-5 py-2.5 text-sm">
              Sell Your Scrap
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {bookings.map((b) => {
              const stepIdx = TRACK_STEPS.findIndex((s) => s.key === b.status);
              const isTerminalBad = b.status === 'CANCELLED' || b.status === 'REJECTED';
              const canChat = CHAT_ALLOWED_STATUSES.has(b.status);
              const canModify = b.status === 'REQUEST_SENT' || b.status === 'DEALER_ACCEPTED';
              const canReview = b.status === 'COMPLETED' && !b.review;

              return (
                <div key={b.id} className="k-card p-5 sm:p-6">
                  {/* Top Row */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4F0E9]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-extrabold text-sm text-[#1E2421]">
                          #{b.bookingNumber}
                        </span>
                        <StatusBadge status={b.status} />
                        {b.dealer?.isDemo && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#4B5563] text-[10px] font-semibold">
                            Demo Dealer
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-bold text-lg text-[#1E2421] mt-1.5 flex items-center gap-1.5">
                        {b.dealer?.businessName || 'Household Dealer'}
                        {b.dealer?.isVerified && (
                          <BadgeCheck className="w-4 h-4 text-[#227A4E]" />
                        )}
                      </h3>
                      <p className="text-xs text-[#5A635E] mt-0.5 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#227A4E]" />
                        {b.pickupAddress} ({b.userPincode})
                      </p>
                    </div>

                    <div className="text-right">
                      {b.finalAmount !== null && b.finalAmount !== undefined ? (
                        <>
                          <p className="text-[11px] font-medium text-[#5A635E]">Final Payout (Direct)</p>
                          <p className="font-display text-2xl font-extrabold text-[#1E2421]">
                            ₹{b.finalAmount.toFixed(0)}
                          </p>
                          <p className="text-[10px] font-semibold text-[#227A4E]">Settled directly with dealer</p>
                        </>
                      ) : b.estimatedTotal !== null && b.estimatedTotal !== undefined ? (
                        <>
                          <p className="text-[11px] font-medium text-[#5A635E]">Estimated Total</p>
                          <p className="font-display text-2xl font-extrabold text-[#227A4E]">
                            ₹{b.estimatedTotal.toFixed(0)}
                          </p>
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-[#5A635E]">Custom quote</span>
                      )}
                    </div>
                  </div>

                  {/* Manual ETA Banner */}
                  {(b.status === 'DEALER_ON_THE_WAY' || b.status === 'ARRIVING_SOON') && (
                    <div className="mt-4 p-4 rounded-md bg-[#E4F0E9] border border-[#BCE2C4] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 text-[#14452F]">
                        <span className="w-10 h-10 rounded-full bg-[#227A4E] text-white flex items-center justify-center shrink-0 k-pulse-dot">
                          <Clock className="w-5 h-5" />
                        </span>
                        <div>
                          <p className="text-sm font-extrabold">
                            {b.status === 'ARRIVING_SOON'
                              ? 'Your scrap dealer is arriving soon.'
                              : 'Your scrap dealer is on the way.'}
                          </p>
                          <p className="text-xs text-[#3A4F42] mt-0.5">
                            Estimated arrival:{' '}
                            <strong className="text-[#14452F]">
                              {b.etaMinutes ? `${b.etaMinutes} minutes` : 'Updating soon'}
                            </strong>{' '}
                            (manually updated by dealer)
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tracking Stepper */}
                  {!isTerminalBad && (
                    <div className="mt-5 p-3.5 rounded-md bg-[#F4F1EA] border border-[#E0E8E1]">
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                        {TRACK_STEPS.map((st, idx) => {
                          const completed = idx <= stepIdx;
                          const isCurrent = idx === stepIdx;
                          return (
                            <div key={st.key} className="flex flex-col items-center text-center gap-1.5">
                              <div className="w-full flex items-center gap-1">
                                <span
                                  className={`h-1 flex-1 rounded-full transition-all duration-500 ${
                                    idx === 0
                                      ? 'opacity-0'
                                      : completed
                                      ? 'bg-[#227A4E]'
                                      : 'bg-[#DCE8DE]'
                                  }`}
                                />
                                <span
                                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                                    completed
                                      ? 'bg-[#227A4E] text-white'
                                      : 'bg-[#E4F0E9] border border-[#CFE0D2]'
                                  } ${isCurrent && st.key !== 'COMPLETED' ? 'k-pulse-dot' : ''}`}
                                >
                                  {completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                                </span>
                                <span
                                  className={`h-1 flex-1 rounded-full transition-all duration-500 ${
                                    idx === TRACK_STEPS.length - 1
                                      ? 'opacity-0'
                                      : idx < stepIdx
                                      ? 'bg-[#227A4E]'
                                      : 'bg-[#DCE8DE]'
                                  }`}
                                />
                              </div>
                              <p
                                className={`text-[10px] leading-tight ${
                                  isCurrent
                                    ? 'font-extrabold text-[#14452F]'
                                    : completed
                                    ? 'font-semibold text-[#1E2421]'
                                    : 'font-medium text-[#6B7F73]'
                                }`}
                              >
                                {st.label}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Items & Photos */}
                  <div className="mt-4 pt-4 border-t border-[#E4F0E9] flex flex-wrap gap-2">
                    {b.items.map((item, i) => (
                      <span
                        key={`${item.categoryId}-${i}`}
                        className="px-2.5 py-1 rounded-lg bg-[#F4F1EA] border border-[#E0E8E1] text-xs font-medium text-[#1E2421]"
                      >
                        {item.name}
                        {item.quantity ? `: ${item.quantity} ${item.unitType}` : ''}
                        {item.pricePerUnit !== null && item.unitType !== 'custom'
                          ? ` (₹${item.pricePerUnit}/${item.unitType})`
                          : ''}
                      </span>
                    ))}
                  </div>

                  {b.photos && b.photos.length > 0 && (
                    <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                      {b.photos.map((url, idx) => (
                        <img
                          key={idx}
                          src={url}
                          alt={`Scrap ${idx + 1}`}
                          className="w-16 h-16 rounded-lg object-cover border border-[#E0E8E1] shrink-0"
                        />
                      ))}
                    </div>
                  )}

                  {/* Rejection or Dealer Notes */}
                  {b.rejectionReason && (
                    <p className="mt-3 text-xs text-[#991B1B] bg-[#FEE2E2] px-3 py-2 rounded-lg">
                      Rejection reason: {b.rejectionReason}
                    </p>
                  )}
                  {b.dealerNotes && (
                    <p className="mt-3 text-xs text-[#1E2421] bg-[#E4F0E9] px-3 py-2 rounded-lg">
                      Dealer note: {b.dealerNotes}
                    </p>
                  )}

                  {/* Schedule Info & Actions */}
                  <div className="mt-4 pt-4 border-t border-[#E4F0E9] flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-[#5A635E] flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#227A4E]" />
                        {b.pickupType === 'ASAP'
                          ? 'Pickup ASAP'
                          : `${b.scheduledDate || 'Today'} ${b.scheduledTime || ''}`}
                      </span>
                      {canChat && b.dealer?.phone && (
                        <a
                          href={`tel:${b.dealer.phone}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#1E2421] hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#227A4E]" />
                          {b.dealer.phone}
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canChat && (
                        <button
                          type="button"
                          onClick={() => setChatBooking(b)}
                          className="k-btn-fresh py-2 px-3.5 text-xs"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Chat</span>
                          {typeof b.messageCount === 'number' && b.messageCount > 0 && (
                            <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-white/25 text-[10px] font-bold">
                              {b.messageCount}
                            </span>
                          )}
                        </button>
                      )}
                      {canModify && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setRescheduleTarget(b);
                              setNewDate(b.scheduledDate || new Date().toISOString().split('T')[0]);
                              setNewTime(b.scheduledTime || '11:00');
                            }}
                            className="k-btn-secondary py-2 px-3 text-xs"
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => setCancelTarget(b)}
                            className="px-3 py-2 rounded-md border border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2] text-xs font-semibold transition-colors"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {canReview && (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(b)}
                          className="k-btn-accent py-2 px-3.5 text-xs"
                        >
                          <Star className="w-3.5 h-3.5" />
                          Rate Dealer
                        </button>
                      )}
                      {b.review && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#227A4E]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Rated {b.review.rating}/5
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Chat Drawer */}
      <ChatDrawer
        bookingId={chatBooking?.id || null}
        bookingNumber={chatBooking?.bookingNumber}
        bookingStatus={chatBooking?.status}
        etaMinutes={chatBooking?.etaMinutes}
        counterpartyName={chatBooking?.dealer?.businessName}
        counterpartyPhone={chatBooking?.dealer?.phone}
        canChat={Boolean(chatBooking && CHAT_ALLOWED_STATUSES.has(chatBooking.status))}
        onClose={() => {
          setChatBooking(null);
          loadBookings(true);
        }}
      />

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 backdrop-blur-[2px] k-backdrop-in"
          onClick={() => setCancelTarget(null)}
        >
          <div
            className="k-card max-w-sm w-full p-6 shadow-2xl k-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display font-bold text-lg text-[#1E2421]">Cancel Pickup?</h3>
              <button type="button" onClick={() => setCancelTarget(null)}>
                <X className="w-5 h-5 text-[#5A635E]" />
              </button>
            </div>
            <p className="text-xs text-[#5A635E] leading-relaxed">
              Cancel request <strong className="text-[#1E2421]">#{cancelTarget.bookingNumber}</strong> with{' '}
              <strong className="text-[#1E2421]">{cancelTarget.dealer?.businessName}</strong>? If already accepted, the dealer will be notified automatically in chat.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="k-btn-secondary py-2 px-4 text-xs"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {actionBusy ? 'Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 backdrop-blur-[2px] k-backdrop-in"
          onClick={() => setRescheduleTarget(null)}
        >
          <div
            className="bg-white rounded-md border border-[#E0E8E1] max-w-sm w-full p-6 shadow-2xl k-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-lg text-[#1E2421]">Reschedule Pickup</h3>
              <button type="button" onClick={() => setRescheduleTarget(null)}>
                <X className="w-5 h-5 text-[#5A635E]" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#1E2421] mb-1">New Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="k-input py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E2421] mb-1">New Time</label>
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="k-input py-2 text-sm"
                />
              </div>
              <button
                type="button"
                disabled={actionBusy || !newDate}
                onClick={handleReschedule}
                className="w-full k-btn-primary py-2.5 text-sm mt-2"
              >
                Save New Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 backdrop-blur-[2px] k-backdrop-in"
          onClick={() => setReviewTarget(null)}
        >
          <div
            className="bg-white rounded-md border border-[#E0E8E1] max-w-sm w-full p-6 shadow-2xl k-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-lg text-[#1E2421]">Rate Dealer</h3>
              <button type="button" onClick={() => setReviewTarget(null)}>
                <X className="w-5 h-5 text-[#5A635E]" />
              </button>
            </div>
            <p className="text-xs text-[#5A635E] mb-4">
              How was your pickup with{' '}
              <strong className="text-[#1E2421]">{reviewTarget.dealer?.businessName}</strong>?
            </p>
            <div className="flex items-center justify-center gap-2 mb-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="transition-transform duration-150 hover:scale-125 active:scale-95"
                >
                  <Star
                    className={`w-8 h-8 transition-colors ${
                      star <= rating
                        ? 'fill-[#D99B26] text-[#D99B26]'
                        : 'text-[#CBD5CE]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share honest feedback about weighing, rate, or punctuality..."
              className="k-input text-xs"
            />
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleSubmitReview}
              className="w-full k-btn-primary py-2.5 text-sm mt-4"
            >
              Submit Review
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBookingsPage;
