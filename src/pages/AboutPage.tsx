import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';

export function AboutPage() {
  const { config } = useAuth();
  const { t } = useLanguage();
  const s = config?.settings;

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
      <div className="max-w-3xl">
        <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
          About NATURORA
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1A3C2A] leading-tight">
          {t.pages.aboutTitle}
        </h1>
        <p className="mt-5 text-base text-[#3C4740] leading-relaxed">
          NATURORA is strictly a cooking oil manufacturing and sales company focused on dependable everyday edible oils: Groundnut, Sesame, Coconut, Sunflower, Rice Bran, and Mustard oil. We do not manufacture or sell religious, ritual, or non-culinary products.
        </p>
      </div>

      <section className="grid md:grid-cols-2 gap-8 pt-10 border-t border-[#E3DFD3]">
        <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-8">
          <h2 className="font-display text-3xl font-semibold text-[#1A3C2A]">{t.pages.vision}</h2>
          <p className="mt-3 text-sm sm:text-base text-[#58655C] leading-relaxed">
            To serve household kitchens, caterers, and food businesses with clean, consistently manufactured cooking oils backed by honest pricing and clear product information.
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-8">
          <h2 className="font-display text-3xl font-semibold text-[#1A3C2A]">{t.pages.mission}</h2>
          <p className="mt-3 text-sm sm:text-base text-[#58655C] leading-relaxed">
            Combine disciplined raw material selection, traditional chekku pressing, modern food-grade extraction and filtration, and transparent selling prices that distinguish company pricing from wholesale commodity market references.
          </p>
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-10 pt-10 border-t border-[#E3DFD3]">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1A3C2A]">Manufacturing Approach</h2>
          <p className="mt-3 text-sm sm:text-base text-[#58655C] leading-relaxed">
            Different oilseeds respond best to different extraction methods. NATURORA produces Groundnut, Sesame, Coconut, and Mustard oils using gentle pressing techniques alongside controlled filtration, while Sunflower and Rice Bran oils are produced through modern controlled extraction designed for clean neutral kitchen performance.
          </p>
        </div>
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1A3C2A]">Quality Commitment</h2>
          <p className="mt-3 text-sm sm:text-base text-[#58655C] leading-relaxed">
            Every batch follows structured raw material inspection, mechanical cleaning, controlled extraction, multi-stage filtration, sealed food-grade packaging, and cool-dry storage handling. We avoid exaggerated health claims and present straightforward culinary guidance.
          </p>
        </div>
      </section>

      {/* Editable placeholders for unprovided company specifics */}
      <section className="bg-[#F3F0E7] border border-[#E3DFD3] p-8">
        <h2 className="font-display text-2xl font-semibold text-[#1A3C2A] mb-2">
          Company Record Placeholders
        </h2>
        <p className="text-xs text-[#58655C] mb-6">
          Unknown company history, facility address, registrations, and contact records are intentionally kept as editable placeholders rather than invented. Administrators can update these fields inside the Admin Dashboard under Settings.
        </p>
        <dl className="grid sm:grid-cols-2 gap-5 text-sm">
          <div>
            <dt className="text-xs text-[#58655C]">Registered Facility Address</dt>
            <dd className="font-medium text-[#1F2922] mt-1">
              {s?.companyAddressPlaceholder || '[Manufacturing Facility Address — Edit in Admin Settings]'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#58655C]">Registration / License Details</dt>
            <dd className="font-medium text-[#1F2922] mt-1">
              {s?.companyRegistrationPlaceholder || '[FSSAI / GST Registration Details — Edit in Admin Settings]'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#58655C]">Official Email</dt>
            <dd className="font-medium text-[#1F2922] mt-1">
              {s?.companyEmailPlaceholder || '[Official Email Address — Edit in Admin Settings]'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#58655C]">Official Contact Number</dt>
            <dd className="font-medium text-[#1F2922] mt-1">
              {s?.companyPhonePlaceholder || '[Official Phone Number — Edit in Admin Settings]'}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
