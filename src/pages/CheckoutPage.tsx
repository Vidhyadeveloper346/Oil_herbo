import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { apiRequest, formatInr } from '../services/api.ts';
import { Order, SavedAddress } from '../types/index.ts';

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const { t } = useLanguage();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pinCode: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      const def = user.addresses.find((a) => a.isDefault) || user.addresses[0];
      setForm((prev) => ({
        name: prev.name || def?.fullName || user.name,
        mobile: prev.mobile || def?.mobile || user.mobile,
        email: prev.email || user.email,
        address: prev.address || def?.addressLine || '',
        city: prev.city || def?.city || '',
        state: prev.state || def?.state || '',
        pinCode: prev.pinCode || def?.pinCode || '',
      }));
    }
  }, [user]);

  const applySavedAddress = (addr: SavedAddress) => {
    setForm((prev) => ({
      ...prev,
      name: addr.fullName,
      mobile: addr.mobile,
      address: addr.addressLine,
      city: addr.city,
      state: addr.state,
      pinCode: addr.pinCode,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ customer: form }),
      });
      await refreshCart();
      notify(`Order ${res.order.orderNumber} created.`);
      navigate(`/payment/${encodeURIComponent(res.order.orderNumber)}`, {
        state: { email: form.email, order: res.order },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl text-[#1A3C2A]">Your cart is empty</h1>
        <p className="mt-2 text-sm text-[#58655C]">Add cooking oil products before proceeding to checkout.</p>
        <Link to="/products" className="inline-block mt-6 px-6 py-2.5 bg-[#1A3C2A] text-[#FAF9F5] text-sm">
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-1">
          Checkout
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1A3C2A]">
          {t.pages.checkoutTitle}
        </h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-[#FFFFFF] border border-[#E3DFD3] p-6 sm:p-8 space-y-5"
        >
          {user && user.addresses.length > 0 && (
            <div className="pb-5 border-b border-[#E3DFD3]">
              <p className="text-xs font-semibold text-[#1F2922] mb-2">Use Saved Address</p>
              <div className="flex flex-wrap gap-2">
                {user.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className="px-3 py-1.5 text-xs border border-[#D2CCB8] hover:border-[#1A3C2A] bg-[#FAF9F5] cursor-pointer"
                  >
                    {addr.label} — {addr.city}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 bg-[#FDF4F3] border border-[#DCABA6] text-sm text-[#7B2821]">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-sm">
              <span className="font-medium text-[#1F2922]">Customer Name *</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8]"
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-[#1F2922]">Mobile Number *</span>
              <input
                type="tel"
                required
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8]"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Email Address *</span>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8]"
            />
          </label>

          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Delivery Address *</span>
            <textarea
              required
              rows={3}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8]"
            />
          </label>

          <div className="grid sm:grid-cols-3 gap-4">
            <label className="block text-sm">
              <span className="font-medium text-[#1F2922]">City *</span>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8]"
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-[#1F2922]">State *</span>
              <input
                type="text"
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8]"
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-[#1F2922]">PIN Code *</span>
              <input
                type="text"
                required
                pattern="\d{6}"
                maxLength={6}
                value={form.pinCode}
                onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] font-mono"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting || cart.hasStockIssues}
            className="w-full py-3 bg-[#1A3C2A] text-[#FAF9F5] text-sm font-medium hover:bg-[#12291C] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Validating Prices & Creating Order...' : t.pages.checkoutBtn}
          </button>
        </form>

        <aside className="lg:col-span-5 bg-[#F3F0E7] border border-[#E3DFD3] p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#1A3C2A]">Items Summary</h2>
          <div className="divide-y divide-[#D2CCB8] text-sm">
            {cart.items.map((item) => (
              <div key={item.packageId} className="py-3 flex justify-between gap-3">
                <div>
                  <p className="font-medium text-[#1F2922]">{item.productName}</p>
                  <p className="text-xs text-[#58655C]">
                    {item.packageLabel} × {item.quantity}
                  </p>
                </div>
                <span className="font-mono tabular-nums shrink-0">{formatInr(item.lineTotalInr)}</span>
              </div>
            ))}
          </div>
          <dl className="pt-3 border-t border-[#D2CCB8] space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#58655C]">Subtotal</dt>
              <dd className="font-mono tabular-nums">{formatInr(cart.subtotalInr)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#58655C]">Delivery Charge</dt>
              <dd className="font-mono tabular-nums">
                {cart.deliveryChargeInr === 0 ? 'Free' : formatInr(cart.deliveryChargeInr)}
              </dd>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#D2CCB8] text-base font-semibold text-[#1A3C2A]">
              <dt>Payable Total</dt>
              <dd className="font-mono tabular-nums">{formatInr(cart.totalInr)}</dd>
            </div>
          </dl>
          <p className="text-xs text-[#58655C] leading-relaxed">
            Final order totals are recomputed directly from saved selling prices on the server before payment.
          </p>
        </aside>
      </div>
    </div>
  );
}
