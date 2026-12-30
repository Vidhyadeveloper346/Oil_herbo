import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

export function LoginPage() {
  const { login } = useAuth();
  const { refreshCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await login(email, password);
      await refreshCart();
      notify(`Signed in as ${user.name}.`);
      navigate(user.role === 'admin' ? '/admin' : '/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-8">
        <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
          Customer Access
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#1A3C2A]">Sign In</h1>
        <p className="mt-2 text-sm text-[#58655C]">
          Access your profile, saved delivery addresses, and order history.
        </p>

        {error && (
          <div className="mt-5 p-3 bg-[#FDF4F3] border border-[#DCABA6] text-sm text-[#7B2821]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Email Address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-[#1A3C2A] text-[#FAF9F5] text-sm font-medium hover:bg-[#12291C] disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E3DFD3] flex flex-col gap-2 text-sm text-[#58655C] text-center">
          <p>
            New customer?{' '}
            <Link to="/register" className="text-[#1A3C2A] font-medium underline underline-offset-4">
              Create an account
            </Link>
          </p>
          <p className="text-xs">
            Administrator?{' '}
            <Link to="/admin" className="text-[#87621B] underline underline-offset-4">
              Go to Admin Dashboard
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
