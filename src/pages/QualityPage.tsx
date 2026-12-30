const STANDARDS = [
  {
    title: '01. Manufacturing Hygiene',
    body: 'Food-contact surfaces, crushers, pipes, settling vessels, and filling nozzles follow scheduled cleaning routines. Raw seed unloading areas are kept separate from filtered oil packing zones to limit cross-contamination.',
  },
  {
    title: '02. Quality Control Procedures',
    body: 'Incoming seed lots and outgoing finished batches undergo basic operational checks including visual clarity, aroma neutrality or typicity, moisture verification, container seal integrity, and fill-volume accuracy.',
  },
  {
    title: '03. Food-Grade Packaging',
    body: 'Cooking oils are packed in clean, dry, food-grade 500 ml, 1 L, 2 L, and 5 L containers with tamper-evident closures designed to protect the oil from moisture, airborne odour, and transit leakage.',
  },
  {
    title: '04. Storage & Shelf Handling',
    body: 'Sealed cartons are stacked off the floor in dry, shaded storage away from direct sunlight and high ambient heat. Customers are advised to recap bottles promptly after use and store away from stovetops.',
  },
];

export function QualityPage() {
  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
      <div className="max-w-3xl">
        <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
          Quality & Safety
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1A3C2A] leading-tight">
          Clean handling, straightforward standards.
        </h1>
        <p className="mt-4 text-base text-[#3C4740] leading-relaxed">
          We document the actual hygiene, quality-checking, packaging, and storage steps followed in cooking oil manufacturing—without exaggerated health claims or unverified certifications.
        </p>
      </div>

      <section className="grid md:grid-cols-2 gap-8">
        {STANDARDS.map((item) => (
          <article key={item.title} className="bg-[#FFFFFF] border border-[#E3DFD3] p-8">
            <h2 className="font-display text-2xl font-semibold text-[#1A3C2A]">{item.title}</h2>
            <p className="mt-3 text-sm sm:text-base text-[#58655C] leading-relaxed">{item.body}</p>
          </article>
        ))}
      </section>

      <section className="bg-[#F3F0E7] border border-[#E3DFD3] p-8">
        <h2 className="font-display text-2xl font-semibold text-[#1A3C2A]">
          Laboratory Reports & Regulatory Records
        </h2>
        <p className="mt-3 text-sm text-[#58655C] leading-relaxed max-w-3xl">
          Specific third-party certifications, batch lab certificates, and FSSAI license numbers are intentionally omitted here until verified documents are supplied by the business owner. They can be published once provided.
        </p>
      </section>
    </div>
  );
}
