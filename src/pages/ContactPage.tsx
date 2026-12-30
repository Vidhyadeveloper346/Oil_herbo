import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { apiRequest } from '../services/api.ts';

export function ContactPage() {
  const { config } = useAuth();
  const { t } = useLanguage();
  const { notify } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<{ enquiry: { id: string } }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSubmittedRef(res.enquiry.id);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
      notify('Your enquiry has been saved. Our team will respond shortly.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const s = config?.settings;

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="max-w-2xl mb-12">
        <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
          {t.pages.contactKicker}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1A3C2A] leading-tight">
          {t.pages.contactTitle}
        </h1>
        <p className="mt-3 text-base text-[#58655C]">
          Submit your question below. Every enquiry is stored securely in our database and reviewed directly inside the Admin Dashboard.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-10 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-[#FFFFFF] border border-[#E3DFD3] p-6 sm:p-8 space-y-5"
        >
          {submittedRef && (
            <div className="p-4 bg-[#EBF0EC] border border-[#D8E1DA] text-sm text-[#1A3C2A]">
              Enquiry received and saved. Reference ID: <span className="font-mono">{submittedRef}</span>
            </div>
          )}
          {error && (
            <div className="p-4 bg-[#FDF4F3] border border-[#DCABA6] text-sm text-[#7B2821]">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-sm">
              <span className="text-[#1F2922] font-medium">Full Name *</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
              />
            </label>
            <label className="block text-sm">
              <span className="text-[#1F2922] font-medium">Email Address *</span>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-sm">
              <span className="text-[#1F2922] font-medium">Phone Number</span>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
              />
            </label>
            <label className="block text-sm">
              <span className="text-[#1F2922] font-medium">Subject *</span>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Order help, wholesale pack sizes..."
                className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="text-[#1F2922] font-medium">Message *</span>
            <textarea
              required
              minLength={10}
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="mt-1.5 w-full px-3 py-2.5 bg-[#FAF9F5] border border-[#D2CCB8] focus:border-[#1A3C2A] focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 bg-[#1A3C2A] text-[#FAF9F5] text-sm font-medium hover:bg-[#12291C] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? '...' : t.pages.contactSubmit}
          </button>
        </form>

        <aside className="lg:col-span-5 bg-[#F3F0E7] border border-[#E3DFD3] p-6 sm:p-8 space-y-5 text-sm">
          <h2 className="font-display text-2xl font-semibold text-[#1A3C2A]">
            Official Contact Details
          </h2>
          <p className="text-xs text-[#58655C]">
            Editable placeholders until verified business details are added in Admin Settings.
          </p>
          <dl className="space-y-4">
            <div>
              <dt className="text-xs text-[#58655C]">Address</dt>
              <dd className="font-medium text-[#1F2922] mt-0.5">{s?.companyAddressPlaceholder}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#58655C]">Email</dt>
              <dd className="font-medium text-[#1F2922] mt-0.5">{s?.companyEmailPlaceholder}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#58655C]">Phone</dt>
              <dd className="font-medium text-[#1F2922] mt-0.5">{s?.companyPhonePlaceholder}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#58655C]">Hours</dt>
              <dd className="font-medium text-[#1F2922] mt-0.5">{s?.companyHoursPlaceholder}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
