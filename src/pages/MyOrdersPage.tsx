import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiRequest, formatDateTime, formatInr } from '../services/api.ts';
import { Order, OrderStatus } from '../types/index.ts';

const STATUS_STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export function MyOrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    apiRequest<{ orders: Order[] }>('/api/orders/my')
      .then((res) => setOrders(res.orders))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load orders.'))
      .finally(() => setLoading(false));
  }, [user]);

  if (authLoading || loading) {
    return <div className="max-w-[1120px] mx-auto px-4 py-14"><div className="h-64 bg-[#FFFFFF] border border-[#E3DFD3] animate-pulse" /></div>;
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl text-[#1A3C2A]">Sign in to track your orders</h1>
        <p className="mt-2 text-sm text-[#58655C]">
          View past purchases, payment status, and step-by-step order progress.
        </p>
        <Link to="/login" className="inline-block mt-6 px-6 py-2.5 bg-[#1A3C2A] text-[#FAF9F5] text-sm">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-1">
            Order History
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1A3C2A]">{t.pages.ordersTitle}</h1>
        </div>
        <Link to="/products" className="text-sm font-medium text-[#1A3C2A] border-b border-[#B88A2E] pb-1 self-start">
          Shop Cooking Oils
        </Link>
      </div>

      {error && (
        <div className="p-4 bg-[#FDF4F3] border border-[#DCABA6] text-sm text-[#7B2821] mb-6">{error}</div>
      )}

      {orders.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-12 text-center">
          <p className="font-display text-2xl text-[#1A3C2A]">No orders placed yet</p>
          <p className="mt-2 text-sm text-[#58655C]">Your cooking oil orders will appear here after checkout.</p>
          <Link to="/products" className="inline-block mt-6 px-6 py-2.5 bg-[#1A3C2A] text-[#FAF9F5] text-sm">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const currentIdx = STATUS_STEPS.indexOf(order.orderStatus);
            const cancelled = order.orderStatus === 'Cancelled';
            return (
              <article key={order.id} className="bg-[#FFFFFF] border border-[#E3DFD3] p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E3DFD3]">
                  <div>
                    <p className="font-mono text-sm font-medium text-[#1A3C2A]">{order.orderNumber}</p>
                    <p className="text-xs text-[#58655C] mt-0.5">
                      Placed {formatDateTime(order.createdAt)} · Status: <strong>{order.orderStatus}</strong> · Payment: <strong>{order.paymentStatus}</strong>
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="font-mono tabular-nums text-xl font-medium text-[#1A3C2A]">
                      {formatInr(order.totalInr)}
                    </p>
                    {order.paymentStatus !== 'Paid' && !cancelled && (
                      <Link
                        to={`/payment/${encodeURIComponent(order.orderNumber)}`}
                        className="text-xs font-medium text-[#87621B] underline underline-offset-4"
                      >
                        Complete Payment
                      </Link>
                    )}
                  </div>
                </div>

                {/* Progress tracker */}
                {cancelled ? (
                  <p className="text-sm text-[#7B2821] font-medium">Order Cancelled</p>
                ) : (
                  <div className="grid grid-cols-5 gap-1.5 sm:gap-2 text-[10px] sm:text-xs">
                    {STATUS_STEPS.map((step, i) => {
                      const reached = currentIdx >= i;
                      return (
                        <div key={step} className="space-y-1.5 min-w-0">
                          <div className={`h-1.5 ${reached ? 'bg-[#1A3C2A]' : 'bg-[#E3DFD3]'}`} />
                          <span className={`block truncate ${reached ? 'text-[#1A3C2A] font-medium' : 'text-[#758279]'}`}>
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="divide-y divide-[#E3DFD3] text-sm">
                  {order.items.map((item) => (
                    <div key={item.packageId} className="py-2 flex justify-between gap-4">
                      <span className="text-[#3C4740]">
                        {item.productName} ({item.packageLabel}) × {item.quantity}
                      </span>
                      <span className="font-mono tabular-nums">{formatInr(item.lineTotalInr)}</span>
                    </div>
                  ))}
                </div>

                <div className="text-xs text-[#58655C]">
                  Deliver to: {order.customer.name}, {order.customer.address}, {order.customer.city}, {order.customer.state} — {order.customer.pinCode}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
