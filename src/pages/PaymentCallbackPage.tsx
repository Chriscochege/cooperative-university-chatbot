import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, Clock, CreditCard, Search, XCircle } from 'lucide-react';

function statusClasses(status?: string) {
  if (status === 'success') return 'bg-green-100 text-green-700';
  if (status === 'pending') return 'bg-yellow-100 text-yellow-700';
  return 'bg-red-100 text-red-700';
}

function statusIcon(status?: string) {
  if (status === 'success') return <CheckCircle className="h-8 w-8 text-green-600" />;
  if (status === 'pending') return <Clock className="h-8 w-8 text-yellow-600" />;
  return <XCircle className="h-8 w-8 text-red-600" />;
}

function friendlyPaymentRef(value?: string) {
  if (!value) return 'Pending confirmation';
  if (value.startsWith('ws_CO_')) return `Tracking #${value.slice(-6)}`;
  return value;
}

export default function PaymentCallbackPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialReference = searchParams.get('checkoutRequestId') || searchParams.get('reference') || '';
  const [reference, setReference] = useState(initialReference);
  const [payment, setPayment] = useState<any>(null);
  const [message, setMessage] = useState(initialReference ? 'Checking payment status...' : 'Enter a checkout request ID or receipt number.');
  const [isLoading, setIsLoading] = useState(false);

  const lookupPayment = async (value = reference) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setMessage('Enter a checkout request ID or receipt number.');
      return;
    }

    setIsLoading(true);
    setMessage('Checking payment status...');
    try {
      const res = await fetch(`/api/payment/status/${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (data.success) {
        setPayment(data.payment);
        setMessage('Payment record found.');
        setSearchParams({ checkoutRequestId: trimmed });
      } else {
        setPayment(null);
        setMessage(data.message || 'Payment not found.');
      }
    } catch (error) {
      setPayment(null);
      setMessage('Unable to check payment status right now.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialReference) lookupPayment(initialReference);
  }, []);

  useEffect(() => {
    if (!payment || payment.status !== 'pending') return;

    const intervalId = window.setInterval(() => {
      lookupPayment(payment.checkout_request_id || payment.reference || reference);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [payment?.status, payment?.checkout_request_id, payment?.reference, reference]);

  useEffect(() => {
    if (payment?.status !== 'success' || !window.opener) return;

    const timeoutId = window.setTimeout(() => {
      window.close();
    }, 3500);

    return () => window.clearTimeout(timeoutId);
  }, [payment?.status]);

  return (
    <div className="min-h-[70vh] bg-cuk-gray px-4 py-12">
      <div className="mx-auto max-w-3xl bg-cuk-white rounded-3xl border border-black/5 shadow-xl overflow-hidden">
        <div className="bg-cuk-green p-8 text-cuk-white">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-cuk-gold flex items-center justify-center">
              <CreditCard className="h-6 w-6 text-cuk-green" />
            </div>
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tight">Payment Callback</h1>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-cuk-gold">M-Pesa transaction status</p>
            </div>
          </div>
        </div>

        <div className="p-8 space-y-6">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              lookupPayment();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                className="w-full rounded-2xl bg-cuk-gray py-4 pl-11 pr-4 text-sm font-bold outline-none focus:ring-2 focus:ring-cuk-green/20"
                placeholder="Tracking ID or M-Pesa receipt"
              />
            </div>
            <button className="rounded-2xl bg-cuk-green px-6 py-4 text-xs font-black uppercase tracking-widest text-cuk-white disabled:opacity-60" disabled={isLoading}>
              {isLoading ? 'Checking...' : 'Check Status'}
            </button>
          </form>

          <p className="text-xs font-bold text-gray-500">{message}</p>

          {payment && (
            <div className="rounded-3xl border border-black/5 bg-cuk-gray/40 p-6">
              <div className="flex items-start gap-4">
                {statusIcon(payment.status)}
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-lg font-black text-cuk-charcoal">{payment.full_name || 'Student payment'}</h2>
                    <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${statusClasses(payment.status)}`}>
                      {payment.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-gray-400">{payment.admission_number}</p>
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <Detail label="Amount" value={`KES ${Number(payment.amount || 0).toLocaleString()}`} />
                    <Detail label="Phone" value={payment.phone || 'N/A'} />
                    <Detail label="Reference" value={friendlyPaymentRef(payment.mpesa_receipt || payment.reference || payment.checkout_request_id)} />
                    <Detail label="Tracking" value={friendlyPaymentRef(payment.checkout_request_id || payment.reference)} />
                    <Detail label="Callback Time" value={payment.callback_received_at ? new Date(payment.callback_received_at).toLocaleString() : 'Awaiting callback'} />
                    <Detail label="Result" value={payment.result_desc || 'Pending confirmation'} />
                  </div>
                  <div className="mt-6 flex flex-col sm:flex-row gap-3">
                    {payment.status === 'success' && (
                      <button
                        type="button"
                        onClick={() => window.open(`/api/student/receipt/download/${payment.id}`, '_blank')}
                        className="rounded-2xl bg-cuk-green px-5 py-3 text-[10px] font-black uppercase tracking-widest text-white hover:bg-cuk-charcoal transition-all"
                      >
                        Download Receipt
                      </button>
                    )}
                    {payment.status !== 'success' && (
                      <button
                        type="button"
                        onClick={() => lookupPayment(payment.checkout_request_id || payment.reference || reference)}
                        className="rounded-2xl bg-cuk-gold px-5 py-3 text-[10px] font-black uppercase tracking-widest text-cuk-green hover:bg-cuk-green hover:text-white transition-all"
                      >
                        Try Again
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (window.opener) window.close();
                        else window.history.back();
                      }}
                      className="rounded-2xl bg-white px-5 py-3 text-[10px] font-black uppercase tracking-widest text-cuk-charcoal border border-black/5 hover:bg-cuk-charcoal hover:text-white transition-all"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <Link to="/student-portal" className="inline-flex text-[10px] font-black uppercase tracking-widest text-cuk-green hover:underline">
            Back to student portal
          </Link>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">{label}</p>
      <p className="mt-1 break-words font-bold text-cuk-charcoal">{value}</p>
    </div>
  );
}
