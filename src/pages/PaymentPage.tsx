import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { apiRequest, formatInr } from '../services/api.ts';
import { Order } from '../types/index.ts';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function PaymentPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation() as { state?: { email?: string; order?: Order } };
  const { config, user } = useAuth();
  const { notify } = useToast();

  const [order, setOrder] = useState<Order | null>(location.state?.order || null);
  const [emailInput, setEmailInput] = useState(location.state?.email || user?.email || '');
  const [loading, setLoading] = useState(!location.state?.order);
  const [paying, setPaying] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (order || !orderId) return;
    const qs = emailInput ? `?email=${encodeURIComponent(emailInput)}` : '';
    apiRequest<{ order: Order }>(`/api/orders/${encodeURIComponent(orderId)}${qs}`)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load order.'))
      .finally(() => setLoading(false));
  }, [order, orderId, emailInput]);

  const handleRazorpayPay = async () => {
    if (!order) return;
    setPaying(true);
    setError('');
    setStatusMessage('');
    try {
      const rpOrder = await apiRequest<{
        configured: boolean;
        mode: string;
        keyId: string;
        razorpayOrderId: string;
        amount: number;
        currency: string;
        orderNumber: string;
        customer: { name: string; email: string; contact: string };
      }>('/api/payments/razorpay/create-order', {
        method: 'POST',
        body: JSON.stringify({ orderId: order.id, email: emailInput || order.customer.email }),
      });

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error('Could not load Razorpay Checkout script.');
      }

      const rzp = new window.Razorpay({
        key: rpOrder.keyId,
        amount: rpOrder.amount,
        currency: rpOrder.currency,
        name: 'NATURORA',
        description: `Cooking Oil Order ${rpOrder.orderNumber}`,
        order_id: rpOrder.razorpayOrderId,
        prefill: rpOrder.customer,
        theme: { color: '#1A3C2A' },
        handler: async (response: any) => {
          try {
            const verified = await apiRequest<{ verified: boolean; order: Order }>(
              '/api/payments/razorpay/verify',
              {
                method: 'POST',
                body: JSON.stringify({
                  orderId: order.id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              }
            );
            setOrder(verified.order);
            notify('Payment verified and order confirmed.');
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Payment verification failed.');
          }
        },
        modal: {
          ondismiss: () => {
            setStatusMessage('Payment window closed before completion. Your order remains Awaiting Payment.');
          },
        },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment could not be started.');
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-14"><div className="h-72 bg-[#FFFFFF] border border-[#E3DFD3] animate-pulse" /></div>;
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 bg-[#FFFFFF] border border-[#E3DFD3] mt-10 p-8 space-y-4">
        <h1 className="font-display text-3xl text-[#1A3C2A]">Locate Order Payment</h1>
        <p className="text-sm text-[#58655C]">{error || 'Enter the email address used for this order.'}</p>
        <input
          type="email"
          placeholder="Order email"
          value={emailInput}
          onChange={(e) => setEmailInput(e.target.value)}
          className="w-full px-3 py-2 border border-[#D2CCB8]"
        />
        <button
          type="button"
          onClick={() => {
            setError('');
            setLoading(true);
            apiRequest<{ order: Order }>(`/api/orders/${encodeURIComponent(orderId || '')}?email=${encodeURIComponent(emailInput)}`)
              .then((res) => setOrder(res.order))
              .catch((err) => setError(err instanceof Error ? err.message : 'Order not found.'))
              .finally(() => setLoading(false));
          }}
          className="w-full py-2.5 bg-[#1A3C2A] text-[#FAF9F5] text-sm cursor-pointer"
        >
          Load Order
        </button>
      </div>
    );
  }

  const rpConfigured = Boolean(config?.razorpay.configured);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-1">
          Payment
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#1A3C2A]">
          Order {order.orderNumber}
        </h1>
        <p className="text-sm text-[#58655C] mt-1">
          Order Status: <strong className="text-[#1F2922]">{order.orderStatus}</strong> · Payment Status:{' '}
          <strong className="text-[#1F2922]">{order.paymentStatus}</strong>
        </p>
      </div>

      {error && (
        <div className="p-4 bg-[#FDF4F3] border border-[#DCABA6] text-sm text-[#7B2821]">{error}</div>
      )}
      {statusMessage && (
        <div className="p-4 bg-[#FBF4E4] border border-[#E3CFA0] text-sm text-[#87621B]">{statusMessage}</div>
      )}

      <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-6 space-y-5">
        <div className="flex items-baseline justify-between pb-4 border-b border-[#E3DFD3]">
          <span className="text-sm text-[#58655C]">Verified Payable Amount</span>
          <span className="font-mono tabular-nums text-3xl font-medium text-[#1A3C2A]">
            {formatInr(order.totalInr)}
          </span>
        </div>

        <div className="text-sm space-y-1 text-[#58655C]">
          <p className="font-medium text-[#1F2922]">{order.customer.name}</p>
          <p>{order.customer.address}, {order.customer.city}, {order.customer.state} — {order.customer.pinCode}</p>
          <p className="font-mono text-xs">{order.customer.mobile} · {order.customer.email}</p>
        </div>

        <div className="divide-y divide-[#E3DFD3] text-sm border-y border-[#E3DFD3]">
          {order.items.map((item) => (
            <div key={item.packageId} className="py-2.5 flex justify-between">
              <span>{item.productName} ({item.packageLabel}) × {item.quantity}</span>
              <span className="font-mono tabular-nums">{formatInr(item.lineTotalInr)}</span>
            </div>
          ))}
        </div>

        {order.paymentStatus === 'Paid' ? (
          <div className="p-4 bg-[#EBF0EC] border border-[#D8E1DA] text-sm text-[#1A3C2A] space-y-1">
            <p className="font-semibold">Payment Verified</p>
            <p className="font-mono text-xs">Razorpay Payment ID: {order.razorpayPaymentId}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {!rpConfigured && (
              <div className="p-4 bg-[#FBF4E4] border border-[#E3CFA0] text-sm text-[#6E5016] space-y-1">
                <p className="font-semibold">Razorpay Credentials Not Configured</p>
                <p className="leading-relaxed">
                  Online payment processing is prepared with server-side Razorpay order creation and HMAC-SHA256 signature verification, but <code className="font-mono">RAZORPAY_KEY_ID</code> and <code className="font-mono">RAZORPAY_KEY_SECRET</code> are not yet set on this server. No payment is faked or marked Paid. Your order is safely stored as <strong>Awaiting Payment</strong>.
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={paying}
              onClick={handleRazorpayPay}
              className="w-full py-3 bg-[#1A3C2A] text-[#FAF9F5] text-sm font-medium hover:bg-[#12291C] disabled:opacity-50 cursor-pointer"
            >
              {paying
                ? 'Connecting to Razorpay...'
                : rpConfigured
                ? `Pay ${formatInr(order.totalInr)} with Razorpay (${config?.razorpay.mode === 'live' ? 'Live' : 'Test Mode'})`
                : 'Check Razorpay Payment Readiness'}
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          <Link to="/orders" className="px-4 py-2 text-sm border border-[#1A3C2A] text-[#1A3C2A] hover:bg-[#EBF0EC]">
            View My Orders
          </Link>
          <Link to="/products" className="px-4 py-2 text-sm border border-[#D2CCB8] text-[#3C4740] hover:bg-[#F3F0E7]">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
