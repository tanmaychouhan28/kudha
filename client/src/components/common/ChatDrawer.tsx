import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { apiRequest } from '../../api/client';
import { ChatMessage } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from './StatusBadge';
import {
  X,
  Send,
  MessageCircle,
  Lock,
  Loader2,
  Phone,
  Check,
  CheckCheck,
  Clock,
  Truck,
  MapPin,
  Scale,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

interface ChatDrawerProps {
  bookingId: string | null;
  bookingNumber?: string;
  bookingStatus?: string;
  etaMinutes?: number | null;
  counterpartyName?: string;
  counterpartyPhone?: string;
  canChat: boolean;
  onClose: () => void;
}

const CUSTOMER_QUICK_REPLIES = [
  'Please call at gate',
  'Lift is available',
  'Bring digital scale',
  'Got it, thanks!',
];

const DEALER_QUICK_REPLIES = [
  'On my way!',
  'Reached main gate',
  '10 min away',
  'Calling you now',
];

function getDateLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOf(now) - startOf(d)) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getStatusIcon(text: string) {
  const lower = text.toLowerCase();
  if (lower.includes('on the way')) return <Truck className="w-3.5 h-3.5 text-[#227A4E] shrink-0" />;
  if (lower.includes('arriving soon')) return <MapPin className="w-3.5 h-3.5 text-[#227A4E] shrink-0" />;
  if (lower.includes('collected') || lower.includes('weighed')) return <Scale className="w-3.5 h-3.5 text-[#227A4E] shrink-0" />;
  if (lower.includes('rescheduled')) return <Calendar className="w-3.5 h-3.5 text-[#227A4E] shrink-0" />;
  return <CheckCircle2 className="w-3.5 h-3.5 text-[#227A4E] shrink-0" />;
}

interface DisplayMessage extends ChatMessage {
  pending?: boolean;
}

export const ChatDrawer: React.FC<ChatDrawerProps> = ({
  bookingId,
  bookingNumber,
  bookingStatus,
  etaMinutes,
  counterpartyName,
  counterpartyPhone,
  canChat,
  onClose,
}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [lockedFromServer, setLockedFromServer] = useState(false);

  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeBookingRef = useRef<string | null>(null);
  const lastServerCountRef = useRef(0);
  const shouldStickBottomRef = useRef(true);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const scrollToBottom = useCallback((smooth = true) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  const fetchMessages = useCallback(async (targetId: string) => {
    try {
      const res = await apiRequest<{ messages: ChatMessage[]; locked?: boolean }>(
        `/bookings/${targetId}/messages`
      );
      if (activeBookingRef.current !== targetId) return;
      setLockedFromServer(Boolean(res.locked));
      const incoming = res.messages || [];
      setMessages((prev) => {
        const pending = prev.filter((m) => m.pending);
        // Drop optimistic copies once server returns matching text
        const stillPending = pending.filter(
          (p) => !incoming.some((s) => s.body === p.body && s.senderRole === p.senderRole)
        );
        return [...incoming, ...stillPending];
      });
      setError('');
    } catch (err: any) {
      if (activeBookingRef.current !== targetId) return;
      setError(err.message || 'Could not load messages.');
    } finally {
      if (activeBookingRef.current === targetId) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!bookingId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bookingId]);

  useEffect(() => {
    activeBookingRef.current = bookingId;
    if (!bookingId) {
      setMessages([]);
      setInput('');
      setError('');
      setLockedFromServer(false);
      lastServerCountRef.current = 0;
      return;
    }

    if (!canChat) {
      setMessages([]);
      setLoading(false);
      setLockedFromServer(true);
      lastServerCountRef.current = 0;
      return;
    }

    setMessages([]);
    setError('');
    setLockedFromServer(false);
    setLoading(true);
    shouldStickBottomRef.current = true;
    lastServerCountRef.current = 0;
    fetchMessages(bookingId);

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && activeBookingRef.current === bookingId) {
        fetchMessages(bookingId);
      }
    }, 2500);

    window.setTimeout(() => inputRef.current?.focus(), 200);
    return () => window.clearInterval(timer);
  }, [bookingId, canChat, fetchMessages]);

  useEffect(() => {
    if (messages.length > lastServerCountRef.current && shouldStickBottomRef.current) {
      scrollToBottom(lastServerCountRef.current > 0);
    }
    lastServerCountRef.current = messages.length;
  }, [messages.length, scrollToBottom]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    shouldStickBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
  };

  const sendText = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!bookingId || !trimmed || !canChat || lockedFromServer || !user) return;

    const tempId = `temp-${Date.now()}-${Math.random()}`;
    const optimistic: DisplayMessage = {
      id: tempId,
      bookingId,
      senderUserId: user.id,
      senderRole: user.role,
      senderName: user.fullName,
      body: trimmed,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    shouldStickBottomRef.current = true;
    setMessages((prev) => [...prev, optimistic]);
    setInput('');
    setError('');
    setSending(true);
    // Keep cursor inside input so rapid chatting feels effortless
    window.setTimeout(() => inputRef.current?.focus(), 0);

    try {
      const res = await apiRequest<{ message: ChatMessage }>(`/bookings/${bookingId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: trimmed }),
      });
      if (activeBookingRef.current === bookingId && res.message) {
        setMessages((prev) => prev.map((m) => (m.id === tempId ? res.message : m)));
      }
    } catch (err: any) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(trimmed);
      setError(err.message || 'Message failed to send.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendText(input);
  };

  // Group messages by day for clean date divider pills
  const groupedItems = useMemo(() => {
    const out: Array<{ kind: 'date'; label: string; key: string } | { kind: 'msg'; msg: DisplayMessage; sameAsPrev: boolean; key: string }> = [];
    let lastDate = '';
    let prevSender: string | null = null;
    for (const msg of messages) {
      const isStatus = msg.body.startsWith('Status Update:');
      const dLabel = getDateLabel(msg.createdAt);
      if (dLabel !== lastDate) {
        out.push({ kind: 'date', label: dLabel, key: `d-${dLabel}-${msg.id}` });
        lastDate = dLabel;
        prevSender = null;
      }
      const sameAsPrev = !isStatus && prevSender === msg.senderRole;
      out.push({ kind: 'msg', msg, sameAsPrev, key: msg.id });
      prevSender = isStatus ? null : msg.senderRole;
    }
    return out;
  }, [messages]);

  if (!bookingId) return null;

  const isLocked = !canChat || lockedFromServer;
  const quickReplies = user?.role === 'DEALER' ? DEALER_QUICK_REPLIES : CUSTOMER_QUICK_REPLIES;
  const initial = (counterpartyName || 'K').trim().charAt(0).toUpperCase();

  return createPortal(
    <div
      role="dialog"
      aria-label="Booking chat"
      className="fixed bottom-20 right-3 md:bottom-4 md:right-4 z-[60] w-[calc(100vw-1.5rem)] max-w-[380px] h-[70vh] max-h-[540px] rounded-md bg-white border border-[#DCE8DE] shadow-[0_12px_40px_rgba(14,77,45,0.2)] flex flex-col overflow-hidden"
    >
        {/* Crisp Header */}
        <div className="px-4 py-3.5 bg-[#14452F] text-white shrink-0">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-10 h-10 rounded-full bg-[#E4F0E9] text-[#14452F] font-display font-extrabold text-sm flex items-center justify-center shrink-0">
                {initial}
                {!isLocked && (
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#4ADE80] border-2 border-[#14452F]" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-sm truncate leading-tight">
                  {counterpartyName || 'Pickup Chat'}
                </h3>
                <p className="text-[11px] text-[#E4F0E9] mt-0.5 truncate">
                  {bookingNumber ? `#${bookingNumber}` : 'Live chat'}
                  {etaMinutes && bookingStatus && !['COMPLETED', 'CANCELLED', 'REJECTED'].includes(bookingStatus)
                    ? ` · ~${etaMinutes} min`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {!isLocked && counterpartyPhone && (
                <a
                  href={`tel:${counterpartyPhone}`}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                  title={`Call ${counterpartyPhone}`}
                  aria-label="Call"
                >
                  <Phone className="w-4 h-4" />
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {bookingStatus && (
            <div className="mt-2.5 pt-2.5 border-t border-white/15 flex items-center justify-between gap-2">
              <StatusBadge status={bookingStatus} />
              <span className="text-[10px] text-[#E4F0E9]/90 font-medium">
                Auto-sync active
              </span>
            </div>
          )}
        </div>

        {/* Message List with soft wallpaper tint */}
        <div
          ref={listRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-3.5 py-3 space-y-1 bg-[#F2F6F3]"
          style={{
            backgroundImage: 'radial-gradient(rgba(14,77,45,0.06) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        >
          {isLocked ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6">
              <div className="w-12 h-12 rounded-md bg-white border border-[#DCE8DE] shadow-sm flex items-center justify-center mb-3">
                <Lock className="w-5 h-5 text-[#14452F]" />
              </div>
              <p className="font-display font-bold text-sm text-[#1E2421]">Chat locked</p>
              <p className="text-xs text-[#5A635E] mt-1 leading-relaxed">
                Available once the dealer accepts this pickup request.
              </p>
            </div>
          ) : loading ? (
            <div className="space-y-3 py-4">
              <div className="h-11 w-2/3 rounded-md k-shimmer" />
              <div className="h-11 w-3/5 ml-auto rounded-md k-shimmer" />
              <div className="h-9 w-1/2 rounded-md k-shimmer" />
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6">
              <div className="w-12 h-12 rounded-md bg-white border border-[#DCE8DE] shadow-sm flex items-center justify-center mb-3">
                <MessageCircle className="w-5 h-5 text-[#227A4E]" />
              </div>
              <p className="font-display font-bold text-sm text-[#1E2421]">Start the conversation</p>
              <p className="text-xs text-[#5A635E] mt-1">
                Tap a quick reply below or type a message.
              </p>
            </div>
          ) : (
            groupedItems.map((item) => {
              if (item.kind === 'date') {
                return (
                  <div key={item.key} className="flex justify-center py-2">
                    <span className="px-3 py-0.5 rounded-full bg-white/90 border border-[#DCE8DE] text-[10px] font-bold text-[#5A635E] shadow-sm">
                      {item.label}
                    </span>
                  </div>
                );
              }

              const { msg, sameAsPrev } = item;
              const isStatusUpdate = msg.body.startsWith('Status Update:');
              if (isStatusUpdate) {
                const cleanText = msg.body.replace(/^Status Update:\s*/, '');
                return (
                  <div key={item.key} className="flex justify-center py-2">
                    <div className="max-w-[92%] px-3 py-2 rounded-md bg-white border border-[#BCE2C4] shadow-sm flex items-start gap-2">
                      <span className="mt-0.5">{getStatusIcon(cleanText)}</span>
                      <div className="text-[11.5px] leading-snug text-[#1E2421]">
                        <span className="font-semibold text-[#14452F]">{cleanText}</span>
                        <span className="ml-1.5 text-[10px] text-[#6B7F73]">
                          {new Date(msg.createdAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }

              const isMine = msg.senderUserId === user?.id || msg.senderRole === user?.role;
              const timeStr = new Date(msg.createdAt).toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={item.key}
                  className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${
                    sameAsPrev ? 'mt-0.5' : 'mt-2.5'
                  }`}
                >
                  <div
                    className={`max-w-[82%] px-3 py-2 text-[13.5px] leading-snug shadow-sm break-words ${
                      isMine
                        ? `bg-[#14452F] text-white ${
                            sameAsPrev ? 'rounded-md rounded-tr-md' : 'rounded-md rounded-br-sm'
                          }`
                        : `bg-white border border-[#E0E8E1] text-[#1E2421] ${
                            sameAsPrev ? 'rounded-md rounded-tl-md' : 'rounded-md rounded-bl-sm'
                          }`
                    } ${msg.pending ? 'opacity-75' : ''}`}
                  >
                    <p>{msg.body}</p>
                    <div
                      className={`mt-1 flex items-center justify-end gap-1 text-[9.5px] ${
                        isMine ? 'text-[#E4F0E9]/85' : 'text-[#6B7F73]'
                      }`}
                    >
                      <span>{timeStr}</span>
                      {isMine &&
                        (msg.pending ? (
                          <Clock className="w-2.5 h-2.5" />
                        ) : (
                          <CheckCheck className="w-3 h-3 text-[#86EFAC]" />
                        ))}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Error strip */}
        {error && (
          <div className="px-3.5 py-2 bg-[#FEE2E2] text-[#991B1B] text-[11px] font-medium border-t border-[#FECACA]">
            {error}
          </div>
        )}

        {/* Quick replies (shown cleanly only when input is empty) */}
        {!isLocked && !input.trim() && (
          <div className="px-3 pt-2 pb-1 bg-white border-t border-[#E0E8E1] flex gap-1.5 overflow-x-auto">
            {quickReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => sendText(reply)}
                className="px-2.5 py-1 rounded-full bg-[#E4F0E9] hover:bg-[#227A4E] hover:text-white text-[#14452F] text-[11px] font-semibold whitespace-nowrap transition-colors shrink-0"
              >
                {reply}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className={`p-2.5 bg-white flex items-center gap-2 shrink-0 ${
            !isLocked && input.trim() ? 'border-t border-[#E0E8E1]' : ''
          }`}
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLocked}
            placeholder={isLocked ? 'Chat locked' : 'Message...'}
            className="flex-1 px-4 py-2.5 rounded-full bg-[#F2F6F3] border border-[#DCE8DE] text-sm text-[#1E2421] placeholder:text-[#6B7F73] focus:outline-none focus:bg-white focus:border-[#227A4E] transition-colors"
          />
          <button
            type="submit"
            disabled={isLocked || !input.trim()}
            className="w-10 h-10 rounded-full bg-[#14452F] hover:bg-[#227A4E] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-all active:scale-95"
            aria-label="Send message"
          >
            {sending && !messages.some((m) => m.pending) ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : input.trim() ? (
              <Send className="w-4 h-4" />
            ) : (
              <Check className="w-4 h-4 opacity-60" />
            )}
          </button>
        </form>
    </div>,
    document.body
  );
};

export default ChatDrawer;
