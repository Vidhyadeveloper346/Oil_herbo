import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { apiRequest } from '../services/api.ts';
import { User } from '../types/index.ts';

export function ProfilePage() {
  const { user, loading, logout, setUser } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: user?.name || '',
    mobile: user?.mobile || '',
    addressLine: '',
    city: '',
    state: '',
    pinCode: '',
    isDefault: true,
  });
  const [savingAddr, setSavingAddr] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setMobile(user.mobile);
    setAddrForm((prev) => ({
      ...prev,
      fullName: prev.fullName || user.name,
      mobile: prev.mobile || user.mobile,
    }));
  }, [user]);

  if (loading) {
    return <div className="max-w-[1000px] mx-auto px-4 py-14"><div className="h-64 bg-[#FFFFFF] border border-[#E3DFD3] animate-pulse" /></div>;
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl text-[#1A3C2A]">Sign in to view your profile</h1>
        <p className="mt-2 text-sm text-[#58655C]">Manage saved delivery addresses and order history.</p>
        <Link to="/login" className="inline-block mt-6 px-6 py-2.5 bg-[#1A3C2A] text-[#FAF9F5] text-sm">
          Sign In
        </Link>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, mobile }),
      });
      if (res.user) setUser(res.user);
      notify('Profile updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/profile/addresses', {
        method: 'POST',
        body: JSON.stringify(addrForm),
      });
      if (res.user) setUser(res.user);
      setAddrForm({
        label: 'Home',
        fullName: user.name,
        mobile: user.mobile,
        addressLine: '',
        city: '',
        state: '',
        pinCode: '',
        isDefault: false,
      });
      notify('Delivery address saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save address.', 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      const res = await apiRequest<{ user: User }>(`/api/profile/addresses/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.user) setUser(res.user);
      notify('Address removed.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not remove address.', 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    notify('You have signed out.');
    navigate('/');
  };

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E3DFD3] pb-6">
        <div>
          <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-1">
            Customer Account
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#1A3C2A]">{user.name}</h1>
          <p className="text-sm text-[#58655C] mt-1">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/orders" className="px-4 py-2 text-sm border border-[#1A3C2A] text-[#1A3C2A] hover:bg-[#EBF0EC]">
            My Orders
          </Link>
          {user.role === 'admin' && (
            <Link to="/admin" className="px-4 py-2 text-sm bg-[#B88A2E] text-[#FAF9F5] hover:bg-[#9A7221]">
              Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 text-sm border border-[#D2CCB8] text-[#3C4740] hover:bg-[#F3F0E7] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleSaveProfile} className="lg:col-span-5 bg-[#FFFFFF] border border-[#E3DFD3] p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#1A3C2A]">Profile Details</h2>
          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Full Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8]"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-[#1F2922]">Mobile Number</span>
            <input
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="mt-1.5 w-full px-3 py-2 bg-[#FAF9F5] border border-[#D2CCB8]"
            />
          </label>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 bg-[#1A3C2A] text-[#FAF9F5] text-sm cursor-pointer disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-6">
            <h2 className="font-display text-2xl font-semibold text-[#1A3C2A] mb-4">Saved Delivery Addresses</h2>
            {user.addresses.length === 0 ? (
              <p className="text-sm text-[#58655C]">No saved addresses yet.</p>
            ) : (
              <div className="divide-y divide-[#E3DFD3]">
                {user.addresses.map((addr) => (
                  <div key={addr.id} className="py-4 flex items-start justify-between gap-4 text-sm">
                    <div>
                      <p className="font-semibold text-[#1F2922]">
                        {addr.label} · {addr.fullName}
                        {addr.isDefault ? ' (Default)' : ''}
                      </p>
                      <p className="text-[#58655C] mt-0.5">{addr.addressLine}</p>
                      <p className="text-[#58655C]">
                        {addr.city}, {addr.state} — {addr.pinCode}
                      </p>
                      <p className="font-mono text-xs text-[#758279] mt-0.5">{addr.mobile}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      aria-label={`Remove ${addr.label} address`}
                      className="text-[#7B2821] hover:opacity-75 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleAddAddress} className="bg-[#F3F0E7] border border-[#E3DFD3] p-6 space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#1A3C2A]">Add Delivery Address</h3>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <input
                placeholder="Label (Home, Office)"
                required
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
              <input
                placeholder="Recipient Full Name"
                required
                value={addrForm.fullName}
                onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
              <input
                placeholder="Mobile Number"
                required
                value={addrForm.mobile}
                onChange={(e) => setAddrForm({ ...addrForm, mobile: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
              <input
                placeholder="6-digit PIN Code"
                required
                pattern="\d{6}"
                value={addrForm.pinCode}
                onChange={(e) => setAddrForm({ ...addrForm, pinCode: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
            </div>
            <input
              placeholder="Street Address, House / Flat No."
              required
              value={addrForm.addressLine}
              onChange={(e) => setAddrForm({ ...addrForm, addressLine: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#D2CCB8]"
            />
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <input
                placeholder="City"
                required
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
              <input
                placeholder="State"
                required
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                className="px-3 py-2 bg-[#FFFFFF] border border-[#D2CCB8]"
              />
            </div>
            <button
              type="submit"
              disabled={savingAddr}
              className="px-5 py-2.5 bg-[#1A3C2A] text-[#FAF9F5] text-sm cursor-pointer disabled:opacity-50"
            >
              {savingAddr ? 'Saving...' : 'Save Address'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
