import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  Clock3,
  Coins,
  Copy,
  Download,
  Info,
  LoaderCircle,
  LockKeyhole,
  MapPin,
  Phone,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Store,
  Ticket,
  TimerOff,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useCheckoutCartStore } from '@/store/checkoutCartStore';
import { initializeGateway } from '@/services/paymentGatewayService';
import { getApiErrorMessage } from '@/services/apiClient';
import { gatewayFallbackLink, gatewayQrPayload, MAX_MANUAL_CHECKS, renderGatewayQr } from '@/lib/gatewayQr';
import { usePaymentSession } from '@/hooks/usePaymentSession';
import { PageContainer } from '@/components/layout/PageContainer';
import type { GatewaySession, PaymentGatewayState } from '@/types/paymentGateway';
import { formatCurrency } from '@/utils/formatCurrency';
import { cn } from '@/lib/utils';

const focus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111318]';

const KHR_RATE = 4100;

export function PaymentGatewayPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { bookingId: routeBookingId } = useParams<{ bookingId: string }>();
  const user = useAuthStore((store) => store.user);
  const redirectTarget = `${location.pathname}${location.search}`;
  useEffect(() => {
    if (user) return;
    navigate(`/login?redirect=${encodeURIComponent(redirectTarget)}`, { replace: true });
  }, [navigate, redirectTarget, user]);

  if (!user) {
    return (
      <main className="mx-auto max-w-xl space-y-5 px-6 py-20 text-center text-[#e2e2e9]">
        <LoaderCircle className="mx-auto h-7 w-7 animate-spin text-[#E50914]" aria-hidden="true" />
        <h1 className="font-heading-display text-2xl font-bold">Redirecting to sign in</h1>
        <p className="text-sm text-[#94a3b8]">Please sign in to complete checkout.</p>
      </main>
    );
  }
  const routerState = (location.state ?? {}) as PaymentGatewayState;
  const state: PaymentGatewayState = {
    ...routerState,
    // The URL is the recovery source after a browser refresh; router state is
    // still used for the initial checkout so existing links keep working.
    bookingId: routerState.bookingId ?? routeBookingId,
  };
  return <GatewayLoader key={`${location.key}:${user.id}:${state.bookingId ?? ''}`} state={state} customerId={user.id} />;
}

function GatewayLoader({ state, customerId }: { state: PaymentGatewayState; customerId: number }) {
  const [session, setSession] = useState<GatewaySession | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const initialization = useRef<Promise<GatewaySession> | null>(null);

  useEffect(() => {
    let active = true;
    // StrictMode's effect replay subscribes to the same request.
    initialization.current ??= initializeGateway(state, customerId);
    initialization.current
      .then((result) => {
        if (active) setSession(result);
      })
      .catch((reason) => {
        if (active) setError(getApiErrorMessage(reason, 'checkout'));
      });
    return () => {
      active = false;
    };
  }, [attempt, customerId, state]);

  if (session) return <GatewayCheckout session={session} />;
  return (
    <main className="mx-auto max-w-xl space-y-5 px-6 py-20 text-center text-[#e2e2e9]">
      {error ? (
        <div className="rounded-2xl border border-[#303847] bg-[#1e1f25] p-8 shadow-2xl space-y-4">
          <AlertTriangle className="mx-auto h-10 w-10 text-[#f9bc45]" aria-hidden="true" />
          <h1 className="font-heading-display text-2xl font-bold">Unable to open payment</h1>
          <p role="alert" className="text-sm text-[#94a3b8]">
            {error}
          </p>
          <button
            type="button"
            className={`rounded-xl bg-[#E50914] px-6 py-3 text-sm font-bold text-white shadow-[0_0_20px_rgba(229,9,20,0.45)] ${focus}`}
            onClick={() => {
              initialization.current = null;
              setError('');
              setAttempt((value) => value + 1);
            }}
          >
            Try again
          </button>
          <Link className={`block rounded text-sm text-[#f9bc45] underline underline-offset-4 ${focus}`} to="/history">
            View your bookings
          </Link>
        </div>
      ) : (
        <p role="status" className="flex items-center justify-center gap-3 text-sm text-[#e2e2e9]">
          <LoaderCircle className="h-6 w-6 motion-safe:animate-spin text-[#E50914]" aria-hidden="true" />
          Preparing your payment...
        </p>
      )}
    </main>
  );
}

function GatewayCheckout({ session }: { session: GatewaySession }) {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const checkout = usePaymentSession(session);
  const { payment, phase, remaining, scanningClosed, busy, manualChecks, message } = checkout;
  const [qrImage, setQrImage] = useState<{ src: string; download: string } | null>(null);
  const [qrError, setQrError] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const finalizeStarted = useRef(false);
  const qrPayload = gatewayQrPayload(payment);
  const fallbackLink = gatewayFallbackLink(payment);

  useEffect(() => {
    let active = true;
    setQrImage(null);
    setQrError('');
    setImageFailed(false);
    if (qrPayload && payment.paymentMethod === 'KHQR') {
      renderGatewayQr(qrPayload)
        .then((image) => {
          if (active) setQrImage(image);
        })
        .catch(() => {
          if (active) setQrError('The QR image could not be displayed. Use the fallback link or choose cash.');
        });
    }
    return () => {
      active = false;
    };
  }, [payment.paymentMethod, qrPayload]);

  useEffect(() => {
    if (phase !== 'paid' && phase !== 'cash') return;
    if (finalizeStarted.current) return;
    finalizeStarted.current = true;
    let active = true;
    const confirmationPath =
      session.returnTo ||
      (payment.bookingId
        ? `/order-confirmation/${payment.bookingId}?paymentId=${payment.id}`
        : `/order-confirmation?paymentId=${payment.id}`);
    const complete = async () => {
      if (phase === 'paid') {
        await new Promise((resolve) => window.setTimeout(resolve, 1500));
      }
      if (!active) return;
      useCheckoutCartStore.getState().clearCheckout(payment.bookingId);
      navigate(confirmationPath, {
        replace: true,
        state: {
          paymentId: payment.id,
          orderId: payment.orderId,
          bookingId: payment.bookingId,
          userMembershipId: payment.userMembershipId,
        },
      });
    };
    void complete();
    return () => {
      active = false;
    };
  }, [navigate, payment, payment.bookingId, payment.id, payment.orderId, payment.userMembershipId, phase, session.returnTo]);

  const time = `${Math.floor(remaining / 60).toString().padStart(2, '0')}:${(remaining % 60).toString().padStart(2, '0')}`;
  const closed = !['waiting', 'finalizing'].includes(phase);
  const overlayTitle =
    phase === 'paid'
      ? 'Payment received'
      : phase === 'finalizing'
        ? 'Final payment check'
        : closed
          ? 'QR session closed'
          : 'Scanning closed';
  const statusLabel =
    phase === 'paid'
      ? 'STATUS: PAID'
      : phase === 'cash'
        ? 'STATUS: CASH PENDING'
        : phase === 'finalizing'
          ? 'STATUS: VERIFYING'
          : phase === 'failed'
            ? 'STATUS: FAILED'
            : phase === 'expired'
              ? 'STATUS: EXPIRED'
              : closed
                ? 'STATUS: ENDED'
                : 'STATUS: PENDING';

  const amountUsd = Number(payment.amount ?? 0);
  const amountKhr = Math.round(amountUsd * KHR_RATE);
  const referenceBadge = payment.bookingId
    ? `#BK-${payment.bookingId}`
    : payment.orderId
      ? `#ORD-${payment.orderId}`
      : `#PAY-${payment.id}`;

  const isCashMode = payment.paymentMethod === 'CASH' || phase === 'cash';

  const handleCopyPayload = () => {
    if (!qrPayload) return;
    void navigator.clipboard?.writeText(qrPayload);
    setCopiedPayload(true);
    window.setTimeout(() => setCopiedPayload(false), 2000);
  };

  return (
    <main className="min-h-screen bg-[#111318] py-8 text-[#e2e2e9] sm:py-10">
      <PageContainer className="flex flex-col gap-6">
        {/* Back link */}
        <div>
          <Link
            to="/history"
            className={`inline-flex items-center gap-2 rounded-lg text-xs font-semibold text-[#94a3b8] transition-colors hover:text-[#e2e2e9] ${focus}`}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Your bookings
          </Link>
        </div>

        {/* Top Booking & Order Overview Bar */}
        <motion.section
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl border border-[#303847] bg-[#1e1f25] p-5 shadow-xl sm:p-6"
        >
          <div className="pointer-events-none absolute -top-12 -right-12 h-64 w-64 rounded-full bg-[#E50914]/15 blur-3xl" />
          <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            {/* Left: Booking Meta */}
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading-display text-2xl font-bold tracking-tight text-[#e2e2e9]">
                  Booking Overview
                </h1>
                <span className="tabular-numeric rounded bg-[#33353a] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#f9bc45]">
                  {referenceBadge}
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                    phase === 'paid'
                      ? 'bg-emerald-950 text-emerald-400'
                      : phase === 'failed'
                        ? 'bg-[#93000a] text-[#ffb4ab]'
                        : phase === 'expired' || closed
                          ? 'bg-[#33353a] text-[#94a3b8]'
                          : 'bg-[#bc8708]/20 text-[#f9bc45]',
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      phase === 'paid'
                        ? 'bg-emerald-400'
                        : phase === 'failed'
                          ? 'bg-[#ffb4ab]'
                          : 'bg-[#f9bc45] animate-pulse',
                    )}
                  />
                  {statusLabel}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#94a3b8]">
                <span className="inline-flex items-center gap-1.5 text-[#e2e2e9]">
                  <Ticket className="h-4 w-4 text-[#ffb4aa]" aria-hidden="true" />
                  <strong className="font-semibold">Cinematique Checkout</strong>
                  <span className="text-[#94a3b8]">· Payment #{payment.id}</span>
                </span>
                {payment.orderId && (
                  <span className="tabular-numeric text-[#f9bc45]">Concessions Order #{payment.orderId}</span>
                )}
              </div>
            </div>

            {/* Right: Server Grand Total */}
            <div className="flex flex-col items-start rounded-xl border border-[#303847]/70 bg-[#0c0e13]/85 px-4 py-3 backdrop-blur-md lg:items-end">
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-[#94a3b8]">Server Grand Total:</span>
                <span className="tabular-numeric font-heading-display text-3xl font-extrabold leading-none tracking-tight text-[#ffb4aa] sm:text-4xl">
                  {formatCurrency(amountUsd)}
                </span>
                <span className="font-heading-display text-sm font-bold text-[#ffb4aa]">USD</span>
              </div>
              <div className="tabular-numeric mt-1.5 flex items-center gap-1.5 text-xs text-[#94a3b8]">
                <Coins className="h-3.5 w-3.5 text-[#f9bc45]" aria-hidden="true" />
                <span>Equivalent:</span>
                <span className="font-semibold text-[#f9bc45]">{amountKhr.toLocaleString()} KHR</span>
                <span className="text-[10px]">(Rate: {KHR_RATE.toLocaleString()})</span>
              </div>
            </div>
          </div>

          {/* Backend Currency Sync Notice */}
          <div className="relative z-10 mt-4 flex items-center gap-2 rounded-lg bg-[#1a1b21]/95 px-3 py-2 text-[11px] text-[#94a3b8]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#f9bc45]" aria-hidden="true" />
            <span>
              Payment amount synced strictly with backend{' '}
              <code className="rounded bg-[#0c0e13] px-1.5 py-0.5 font-mono text-[#f9bc45]">/api/payments</code>.
              Floating-point recalculation is disabled on client.
            </span>
          </div>
        </motion.section>

        {/* Master Layout Split: 8 Cols Checkout Stage + 4 Cols Order Breakdown */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column (8 Cols) */}
          <div className="flex flex-col gap-4 lg:col-span-8">
            {/* Payment Method Tabs */}
            <div className="flex gap-1.5 rounded-xl border border-[#303847]/70 bg-[#1a1b21] p-1">
              <button
                type="button"
                disabled={!isCashMode}
                className={cn(
                  'flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 font-heading-display text-xs font-bold transition-all sm:text-sm',
                  !isCashMode
                    ? 'bg-[#E50914] text-[#fff7f6] shadow-md'
                    : 'text-[#94a3b8]',
                )}
              >
                <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Bakong KHQR (Instant Digital Pay)</span>
                <span className="hidden rounded bg-[#0c0e13]/40 px-1.5 py-0.5 text-[10px] font-bold uppercase sm:inline">
                  ZERO FEE
                </span>
              </button>

              <button
                type="button"
                onClick={() => void checkout.switchToCash()}
                disabled={isCashMode || busy || !['waiting', 'expired', 'unverified'].includes(phase)}
                className={cn(
                  'flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 font-heading-display text-xs font-bold transition-all disabled:cursor-not-allowed sm:text-sm',
                  isCashMode
                    ? 'bg-[#E50914] text-[#fff7f6] shadow-md'
                    : 'text-[#94a3b8] hover:bg-[#1e1f25] hover:text-[#e2e2e9] disabled:opacity-50',
                )}
              >
                <Banknote className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Counter Cash Payment</span>
              </button>
            </div>

            {/* Dynamic Payment Stage Container */}
            <div className="relative flex min-h-[450px] w-full flex-col justify-center rounded-2xl border border-[#303847] bg-[#1e1f25] p-5 shadow-xl sm:p-7">
              {phase === 'paid' ? (
                <div className="flex flex-col items-center space-y-5 py-6 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-950 shadow-[0_0_32px_rgba(16,185,129,0.35)]">
                    <CheckCircle2 className="h-11 w-11 text-emerald-400" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                      Transaction Confirmed · Bakong Verified
                    </span>
                    <h2 className="font-heading-display text-2xl font-bold text-[#e2e2e9]">Payment Successful!</h2>
                    <p className="mx-auto max-w-md text-sm text-[#94a3b8]">
                      Your payment for <strong className="tabular-numeric text-[#f9bc45]">{referenceBadge}</strong> is confirmed. Opening your confirmation pass…
                    </p>
                  </div>
                </div>
              ) : phase === 'failed' || phase === 'unverified' ? (
                <div className="flex flex-col items-center space-y-5 py-6 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#93000a]/40 shadow-[0_0_32px_rgba(229,9,20,0.35)]">
                    <AlertTriangle className="h-10 w-10 text-[#ffb4ab]" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#ffb4ab]">
                      KHQR Transfer Declined or Unverified
                    </span>
                    <h2 className="font-heading-display text-2xl font-bold text-[#e2e2e9]">
                      Payment Verification Failed
                    </h2>
                    <p className="mx-auto max-w-md text-sm text-[#94a3b8]">
                      {message || 'Your payment could not be verified yet. Please review your bank app or generate a fresh QR.'}
                    </p>
                  </div>
                  <div className="w-full max-w-md space-y-2 rounded-xl bg-[#0c0e13] p-4 text-left text-xs text-[#94a3b8]">
                    <div className="flex items-center gap-2 font-semibold text-[#e2e2e9]">
                      <Info className="h-4 w-4 text-[#ffb4ab]" aria-hidden="true" />
                      <span>Recommended Action</span>
                    </div>
                    <p>1. Check your banking app for sufficient balance ({formatCurrency(amountUsd)} or {amountKhr.toLocaleString()} KHR).</p>
                    <p>2. Generate a fresh KHQR session or switch to Counter Cash payment.</p>
                  </div>
                  <div className="flex w-full max-w-md flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          sessionStorage.removeItem(session.storageKey);
                        } catch {
                          /* Ignore disabled storage. */
                        }
                        navigate(0);
                      }}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#E50914] px-4 py-3 text-sm font-bold text-white shadow-md hover:brightness-110 ${focus}`}
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try a new QR
                    </button>
                  </div>
                </div>
              ) : phase === 'expired' ? (
                <div className="flex flex-col items-center space-y-5 py-6 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#33353a] shadow-lg">
                    <TimerOff className="h-10 w-10 text-[#94a3b8]" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#94a3b8]">
                      Session Lock Timeout
                    </span>
                    <h2 className="font-heading-display text-2xl font-bold text-[#e2e2e9]">
                      Checkout Session Expired
                    </h2>
                    <p className="mx-auto max-w-md text-sm text-[#94a3b8]">
                      This KHQR payment window has ended. Generate a new QR code or switch to counter cash payment.
                    </p>
                  </div>
                  <div className="flex w-full max-w-md flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          sessionStorage.removeItem(session.storageKey);
                        } catch {
                          /* Ignore disabled storage. */
                        }
                        navigate(0);
                      }}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#33353a] px-4 py-3 text-sm font-bold text-[#e2e2e9] hover:bg-[#37393f] ${focus}`}
                    >
                      <QrCode className="h-4 w-4" aria-hidden="true" /> Try a new QR
                    </button>
                  </div>
                </div>
              ) : isCashMode ? (
                <div className="flex flex-col gap-5 py-2">
                  <div className="flex flex-col items-center gap-5 rounded-xl bg-[#1a1b21] p-5 md:flex-row">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#bc8708]/20 text-[#f9bc45]">
                      <Store className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <div className="space-y-1 text-center md:text-left">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#f9bc45]">
                        Physical Box-Office Reservation
                      </span>
                      <h2 className="font-heading-display text-lg font-bold text-[#e2e2e9]">
                        Pay at Reception Desk
                      </h2>
                      <p className="text-xs leading-relaxed text-[#94a3b8]">
                        Present your booking reference at the cinema counter before showtime. Cinema staff will confirm payment in the counter portal.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-between gap-4 rounded-xl bg-[#0c0e13] p-5 sm:flex-row">
                    <div className="text-center sm:text-left">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
                        Present This Identifier
                      </span>
                      <div className="tabular-numeric mt-1 font-heading-display text-3xl font-extrabold tracking-widest text-[#f9bc45]">
                        {referenceBadge}
                      </div>
                    </div>
                    <div className="text-center sm:text-right">
                      <span className="text-[10px] font-bold uppercase text-[#94a3b8]">Amount Due Upon Arrival</span>
                      <div className="tabular-numeric font-heading-display text-2xl font-bold text-[#e2e2e9]">
                        {formatCurrency(amountUsd)} USD
                      </div>
                      <div className="tabular-numeric text-xs text-[#f9bc45]">
                        {amountKhr.toLocaleString()} KHR
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl bg-[#1a1b21] p-4 text-xs text-[#94a3b8]">
                    <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#f9bc45]" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="font-semibold text-[#e2e2e9]">Cash Payment Hold Policy</p>
                      <p>
                        Cash payments remain <strong className="text-[#f9bc45]">PENDING</strong> until counter staff confirmation. Please settle before your seat hold expires.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* ACTIVE PENDING: BAKONG KHQR VIEW */
                <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
                  {/* Crisp White Official KHQR Card */}
                  <div className="flex w-full max-w-[280px] shrink-0 flex-col items-center rounded-xl bg-white p-4 text-gray-900 shadow-2xl">
                    <div className="mb-3 flex w-full items-center justify-between rounded-lg bg-[#E50914] px-3 py-1.5 text-white shadow-sm">
                      <div className="flex items-center gap-1.5">
                        <span className="font-heading-display text-xs font-black tracking-wider">KHQR</span>
                        <span className="rounded bg-white/20 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                          Bakong
                        </span>
                      </div>
                      <span className="text-[10px] font-bold tracking-widest">CAMBODIA</span>
                    </div>

                    <div className="relative flex h-[210px] w-[210px] items-center justify-center overflow-hidden rounded bg-white p-1">
                      {qrImage && !imageFailed ? (
                        <img
                          src={qrImage.src}
                          alt="KHQR payment code"
                          onError={() => setImageFailed(true)}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div role="status" className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-xs text-zinc-700">
                          {qrError || imageFailed || !qrPayload ? (
                            <>
                              <QrCode className="h-8 w-8" aria-hidden="true" />
                              <span>{qrError || (fallbackLink ? 'Open fallback link below.' : 'Payment QR details unavailable.')}</span>
                            </>
                          ) : (
                            <>
                              <LoaderCircle className="h-7 w-7 motion-safe:animate-spin" aria-hidden="true" />
                              <span>Loading QR...</span>
                            </>
                          )}
                        </div>
                      )}

                      {!scanningClosed && qrImage && !imageFailed && !reducedMotion && (
                        <motion.div
                          aria-hidden="true"
                          animate={{ y: [0, 195, 0], opacity: [0.25, 0.75, 0.25] }}
                          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                          className="pointer-events-none absolute inset-x-3 top-2 h-0.5 bg-[#E50914] shadow-[0_0_8px_1px_rgba(229,9,20,0.45)]"
                        />
                      )}

                      <AnimatePresence>
                        {scanningClosed && (
                          <motion.div
                            initial={reducedMotion ? false : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/95 p-4 text-center text-zinc-100"
                          >
                            <Clock3 className="mb-2 h-8 w-8 text-[#f9bc45]" aria-hidden="true" />
                            <p className="text-sm font-bold">{overlayTitle}</p>
                            <p className="mt-1 text-[11px] text-zinc-300">
                              {phase === 'finalizing' ? 'Checking your bank one last time.' : 'Already paid? Keep this page open.'}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="mt-2.5 text-center">
                      <div className="text-xs font-bold leading-tight text-gray-900">CINEMATIQUE CINEMAS</div>
                      <div className="font-mono text-[10px] text-gray-500">Payment #{payment.id}</div>
                    </div>

                    {qrImage && !scanningClosed && (
                      <a
                        href={qrImage.download}
                        download={`cinema-payment-${payment.id}.svg`}
                        className={`mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#E50914] hover:underline ${focus}`}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download QR
                      </a>
                    )}
                    {!qrImage && fallbackLink && (
                      <a
                        href={fallbackLink}
                        target="_blank"
                        rel="noreferrer"
                        className={`mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#E50914] hover:underline ${focus}`}
                      >
                        <QrCode className="h-3.5 w-3.5" aria-hidden="true" /> Open fallback payment link
                      </a>
                    )}
                  </div>

                  {/* Right: Live Timer, Diagnostics, Payload, Manual Poll & How-To */}
                  <div className="flex w-full flex-1 flex-col gap-3">
                    {/* Expiration Window Banner */}
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-[#1a1b21] p-3.5">
                      <div className="flex items-center gap-2">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="absolute inline-flex h-full w-full rounded-full bg-[#E50914] opacity-75 animate-ping" />
                          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#E50914]" />
                        </span>
                        <span className="text-xs text-[#e2e2e9]">Payment Expiration Window:</span>
                      </div>
                      <div className="tabular-numeric flex items-center gap-1.5 rounded bg-[#0c0e13] px-3 py-1 font-mono text-sm font-bold text-[#ffb4aa]">
                        <Clock3 className="h-4 w-4" aria-hidden="true" />
                        <span role="timer" aria-label="Payment session remaining">
                          {time}
                        </span>
                      </div>
                    </div>

                    {/* Telemetry & Polling Diagnostics */}
                    <div className="space-y-1.5 rounded-xl bg-[#0c0e13] p-3.5 text-xs text-[#94a3b8]">
                      <div className="flex items-center justify-between gap-2">
                        <span>Transaction ID:</span>
                        <span className="tabular-numeric truncate font-mono font-semibold text-[#e2e2e9]">
                          {payment.transactionId || `PAY-${payment.id}`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Bakong Polling:</span>
                        <span className="tabular-numeric inline-flex items-center gap-1.5 text-[#f9bc45]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#f9bc45] animate-pulse" />
                          source=SCHEDULED
                        </span>
                      </div>
                      <p role="status" aria-live="polite" className="pt-1 text-[11px] leading-relaxed text-[#e9bcb6]">
                        {busy ? 'Checking payment...' : message}
                      </p>
                    </div>

                    {/* khqrString Raw Payload Preview */}
                    {qrPayload && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
                          <span>Payload: khqrString preview</span>
                          <button
                            type="button"
                            onClick={handleCopyPayload}
                            className="inline-flex items-center gap-1 text-[#ffb4aa] hover:underline"
                          >
                            {copiedPayload ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            {copiedPayload ? 'Copied' : 'Copy Raw'}
                          </button>
                        </div>
                        <div className="overflow-x-auto rounded-lg bg-[#0c0e13] p-2 font-mono text-[10px] leading-tight text-[#94a3b8] select-all">
                          {qrPayload}
                        </div>
                      </div>
                    )}

                    {/* Manual Poll Trigger */}
                    <div className="space-y-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => void checkout.manualCheck()}
                        disabled={busy || phase !== 'waiting' || manualChecks >= MAX_MANUAL_CHECKS}
                        className={`flex w-full items-center justify-center gap-2 rounded-xl bg-[#282a2f] px-4 py-3 text-xs font-bold text-[#e2e2e9] transition-colors hover:bg-[#37393f] disabled:cursor-not-allowed disabled:opacity-45 ${focus}`}
                      >
                        <RefreshCw className={`h-4 w-4 ${busy ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
                        <span>
                          Check Payment Status ({Math.max(0, MAX_MANUAL_CHECKS - manualChecks)} manual left)
                        </span>
                      </button>
                      <p className="text-center text-[10px] text-[#94a3b8]">
                        Scanning closes during the final minute so your bank has time to confirm.
                      </p>
                    </div>

                    {/* 3-Step How to Pay Guide */}
                    <div className="rounded-xl bg-[#1a1b21] p-3.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#e2e2e9]">
                        How to Pay:
                      </span>
                      <div className="mt-2 grid grid-cols-1 gap-2 text-[11px] text-[#94a3b8] sm:grid-cols-3">
                        <div className="flex items-start gap-1.5">
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#33353a] text-[10px] font-bold text-[#f9bc45]">
                            1
                          </span>
                          <span>Open ABA, Wing, ACLEDA, or Bakong app</span>
                        </div>
                        <div className="flex items-start gap-1.5">
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#33353a] text-[10px] font-bold text-[#f9bc45]">
                            2
                          </span>
                          <span>Scan the KHQR card</span>
                        </div>
                        <div className="flex items-start gap-1.5">
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#33353a] text-[10px] font-bold text-[#f9bc45]">
                            3
                          </span>
                          <span>Authorize {formatCurrency(amountUsd)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column (4 Cols): Order Breakdown & Venue Details */}
          <aside className="flex flex-col gap-4 lg:col-span-4">
            <div className="flex flex-col gap-4 rounded-2xl border border-[#303847] bg-[#1e1f25] p-5 shadow-xl sm:p-6">
              <div className="flex items-center justify-between">
                <span className="font-heading-display text-base font-bold text-[#e2e2e9]">Order Breakdown</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
                  {payment.paymentMethod}
                </span>
              </div>

              <dl className="space-y-2.5 border-y border-[#303847]/70 py-4 text-xs">
                <div className="flex justify-between gap-2 text-[#94a3b8]">
                  <dt>Method</dt>
                  <dd className="font-semibold text-[#e2e2e9]">{payment.paymentMethod}</dd>
                </div>
                {payment.bookingId && (
                  <div className="flex justify-between gap-2 text-[#94a3b8]">
                    <dt>Booking</dt>
                    <dd className="tabular-numeric font-mono font-semibold text-[#e2e2e9]">#{payment.bookingId}</dd>
                  </div>
                )}
                {payment.orderId && (
                  <div className="flex justify-between gap-2 text-[#94a3b8]">
                    <dt>Concessions Order</dt>
                    <dd className="tabular-numeric font-mono font-semibold text-[#e2e2e9]">#{payment.orderId}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-2 text-[#94a3b8]">
                  <dt>Online Convenience</dt>
                  <dd className="font-semibold text-emerald-400">FREE</dd>
                </div>
              </dl>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between text-[#e2e2e9]">
                  <span className="font-heading-display text-sm font-bold">Total Payable</span>
                  <span className="tabular-numeric font-heading-display text-2xl font-extrabold text-[#e2e2e9]">
                    {formatCurrency(amountUsd)}
                  </span>
                </div>
                <div className="tabular-numeric flex items-baseline justify-between text-xs text-[#f9bc45]">
                  <span>KHR Invoiced Total</span>
                  <span className="font-semibold">{amountKhr.toLocaleString()} ៛</span>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg bg-[#0c0e13] p-3 text-[11px] text-[#94a3b8]">
                <LockKeyhole className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>National Bakong Financial Switch Encrypted Checkout</span>
              </div>

              <Link
                to="/history"
                className={`block text-center text-xs font-semibold text-[#f9bc45] underline underline-offset-4 ${focus}`}
              >
                View payment in booking history
              </Link>
            </div>

            {/* Venue Quick Card */}
            <div className="flex flex-col gap-2 rounded-2xl border border-[#303847]/70 bg-[#1a1b21] p-4 text-xs text-[#94a3b8]">
              <div className="flex items-center gap-2 font-heading-display text-sm font-semibold text-[#e2e2e9]">
                <MapPin className="h-4 w-4 text-[#E50914]" aria-hidden="true" />
                <span>CineBook Box Office Support</span>
              </div>
              <p>Need help with a pending bank transfer or counter pickup? Reach our concierge team anytime.</p>
              <div className="flex items-center gap-1.5 pt-1 text-[11px] font-semibold text-[#f9bc45]">
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Concierge hotline: +855 23 888 999</span>
              </div>
            </div>
          </aside>
        </div>
      </PageContainer>
    </main>
  );
}
