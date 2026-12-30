import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

export function RegisterPage() {
  const { register } = useAuth();
  const { refreshCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', mobile: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(form);
      await refreshCart();
      notify('Account created. Welcome to NATURORA.');
      navigate('/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-8">
        <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
          Customer Account
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#1A3C2A]">Create Account</h1>
        <p className="mt-2 text-sm text-[#58655C]">
          Save delivery addresses, track orders, and manage repeat cooking oil purchases.
        </p>

        {error && (
          <div className="mt-5 p-3 bg-[#FDF4F3] border border-[#DCABA6] text-sm text-[#7B2821]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Full Name</span>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Email Address</span>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Mobile Number</span>
            <input
              type="tel"
              required
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Password (min 8 characters)</span>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-[#1A3C2A] text-[#FAF9F5] text-sm font-medium hover:bg-[#12291C] disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p className="mt-6 text-sm text-[#58655C] text-center">
          Already registered?{' '}
          <Link to="/login" className="text-[#1A3C2A] font-medium underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
