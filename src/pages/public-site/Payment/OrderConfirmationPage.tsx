import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock3, Home, LoaderCircle, Ticket } from 'lucide-react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { paymentService } from '@/services/paymentService';
import { getApiErrorMessage } from '@/services/apiClient';
import { formatCurrency } from '@/utils/formatCurrency';
import { PageContainer } from '@/components/layout/PageContainer';
import type { Payment } from '@/types/payment';

export function OrderConfirmationPage() {
  const location = useLocation();
  const { bookingId: routeBookingId } = useParams<{ bookingId: string }>();
  const [params] = useSearchParams();
  const id = Number(params.get('paymentId') || (location.state as { paymentId?: number } | null)?.paymentId);
  const expectedBookingId = Number(routeBookingId || (location.state as { bookingId?: number } | null)?.bookingId);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setPayment(null);
    setError('');
    if (!Number.isSafeInteger(id) || id <= 0) {
      setError('Open a payment from your booking history to view its confirmation.');
    } else {
      paymentService
        .getById(id)
        .then((result) => {
          if (!active) return;
          if (
            Number.isSafeInteger(expectedBookingId) &&
            expectedBookingId > 0 &&
            result.bookingId &&
            result.bookingId !== expectedBookingId
          ) {
            setError('This payment does not match the requested booking.');
            return;
          }
          setPayment(result);
        })
        .catch((reason) => {
          if (active) setError(getApiErrorMessage(reason, 'payment'));
        });
    }
    return () => {
      active = false;
    };
  }, [expectedBookingId, id]);

  const paid = payment?.status === 'PAID';
  const cash = payment?.paymentMethod === 'CASH' && payment.status === 'PENDING';
  const title = error
    ? 'Confirmation unavailable'
    : paid
      ? 'Payment successful'
      : cash
        ? 'Cash payment pending'
        : 'Payment not confirmed';

  return (
    <main className="min-h-screen bg-[#111318] py-12 text-[#e2e2e9]">
      <PageContainer>
        <section className="mx-auto max-w-xl rounded-2xl border border-[#303847] bg-[#1e1f25] p-7 text-center shadow-2xl sm:p-10">
          {!payment && !error ? (
            <p role="status" className="flex items-center justify-center gap-3 text-sm text-[#e2e2e9]">
              <LoaderCircle className="h-6 w-6 motion-safe:animate-spin text-[#E50914]" />
              Checking your confirmation...
            </p>
          ) : (
            <>
              {paid ? (
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-950 shadow-[0_0_32px_rgba(16,185,129,0.35)]">
                  <CheckCircle2 className="h-11 w-11 text-emerald-400" aria-hidden="true" />
                </div>
              ) : cash ? (
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#bc8708]/20">
                  <Clock3 className="h-11 w-11 text-[#f9bc45]" aria-hidden="true" />
                </div>
              ) : (
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#93000a]/40">
                  <AlertTriangle className="h-10 w-10 text-[#ffb4ab]" aria-hidden="true" />
                </div>
              )}

              <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.2em] text-[#f9bc45]">
                Cinematique / Confirmation
              </p>
              <h1 className="mt-2 font-heading-display text-3xl font-extrabold text-[#e2e2e9]">{title}</h1>
              <p role={error ? 'alert' : 'status'} className="mt-3 text-sm leading-6 text-[#94a3b8]">
                {error ||
                  (paid
                    ? 'Your payment has been verified. Your booking is ready in your history.'
                    : cash
                      ? 'Pay at the cinema counter before your seat hold expires. Staff will confirm the booking after receiving cash.'
                      : 'Your payment is not confirmed yet. Check your bank and booking history before paying again.')}
              </p>

              {payment && (
                <dl className="mt-7 space-y-3 rounded-xl border border-[#303847]/70 bg-[#0c0e13] p-4 text-left text-sm">
                  {payment.bookingId && (
                    <div className="flex justify-between">
                      <dt className="text-[#94a3b8]">Booking</dt>
                      <dd className="tabular-numeric font-mono font-semibold text-[#f9bc45]">#{payment.bookingId}</dd>
                    </div>
                  )}
                  {payment.orderId && (
                    <div className="flex justify-between">
                      <dt className="text-[#94a3b8]">Order</dt>
                      <dd className="tabular-numeric font-mono font-semibold text-[#e2e2e9]">#{payment.orderId}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-[#94a3b8]">Amount</dt>
                    <dd className="tabular-numeric font-bold text-[#e2e2e9]">
                      {formatCurrency(Number(payment.amount))}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#94a3b8]">Method / Status</dt>
                    <dd className="font-semibold text-[#e2e2e9]">
                      {payment.paymentMethod} / {payment.status}
                    </dd>
                  </div>
                </dl>
              )}
            </>
          )}
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <Link
              to="/history"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E50914] px-4 py-3 text-sm font-bold text-white shadow-[0_0_20px_-4px_rgba(229,9,20,0.5)] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <Ticket className="h-4 w-4" /> View bookings
            </Link>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#303847] bg-[#33353a] px-4 py-3 text-sm font-bold text-[#e2e2e9] transition hover:bg-[#37393f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <Home className="h-4 w-4" /> Back home
            </Link>
          </div>
        </section>
      </PageContainer>
    </main>
  );
}
