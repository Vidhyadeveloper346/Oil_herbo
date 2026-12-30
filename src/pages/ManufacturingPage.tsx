const STAGES = [
  {
    step: '01. Raw Material Selection',
    detail: 'Oilseeds and dried copra are inspected for visual soundness, uniform grain maturity, low moisture, and absence of foreign debris before acceptance into storage.',
  },
  {
    step: '02. Cleaning & Grading',
    detail: 'Sieving, aspiration, and manual sorting remove dust, husks, stones, and damaged seeds prior to extraction.',
  },
  {
    step: '03. Extraction',
    detail: 'Groundnut, Sesame, Coconut, and Mustard oils are pressed through traditional chekku mechanisms; Sunflower and Rice Bran oils use modern controlled extraction systems.',
  },
  {
    step: '04. Sedimentation & Filtration',
    detail: 'Freshly extracted oil rests in food-grade stainless steel settling tanks before passing through controlled cloth and micron filtration stages.',
  },
  {
    step: '05. Quality Checking',
    detail: 'Batches are reviewed for clarity, aroma consistency, moisture, colour, and packaging readiness before bottling.',
  },
  {
    step: '06. Packaging',
    detail: 'Clean, dry food-grade containers in 500 ml, 1 L, 2 L, and 5 L sizes are accurately filled, capped, sealed, and marked with batch information.',
  },
  {
    step: '07. Storage & Distribution',
    detail: 'Finished stock is kept in cool, shaded warehouse bays away from moisture and heat prior to dispatch to customers and trade partners.',
  },
];

export function ManufacturingPage() {
  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
      <div className="max-w-3xl">
        <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
          Manufacturing Process
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1A3C2A] leading-tight">
          Traditional Chekku Extraction Meets Modern Process Discipline.
        </h1>
        <p className="mt-4 text-base text-[#3C4740] leading-relaxed">
          NATURORA maintains clear manufacturing workflows tailored to each oilseed type, prioritizing food-grade hygiene, consistent extraction, and reliable packaging across every batch.
        </p>
      </div>

      {/* Two extraction methods */}
      <section className="grid md:grid-cols-2 gap-8">
        <article className="bg-[#FFFFFF] border border-[#E3DFD3] p-8">
          <p className="text-xs font-medium text-[#87621B] mb-2">Method A</p>
          <h2 className="font-display text-3xl font-semibold text-[#1A3C2A]">
            Traditional Chekku Extraction
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#58655C] leading-relaxed">
            Slow mechanical pressing crushes cleaned oilseeds at low rotating speeds to preserve characteristic seed aroma and natural golden colour. This method is used for Groundnut Oil, Sesame Oil, Coconut Oil, and Mustard Oil.
          </p>
          <ul className="mt-5 pt-4 border-t border-[#E3DFD3] space-y-2 text-sm text-[#3C4740]">
            <li>Low-speed crushing suited to aromatic seeds</li>
            <li>Minimal thermal stress during extraction</li>
            <li>Settling and gentle filtration before packing</li>
          </ul>
        </article>

        <article className="bg-[#FFFFFF] border border-[#E3DFD3] p-8">
          <p className="text-xs font-medium text-[#87621B] mb-2">Method B</p>
          <h2 className="font-display text-3xl font-semibold text-[#1A3C2A]">
            Modern Oil Extraction
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#58655C] leading-relaxed">
            Modern controlled extraction combines automated cleaning, temperature-regulated pressing, multi-stage filtration, and closed stainless-steel handling to produce light, uniform cooking oils such as Sunflower Oil and Rice Bran Oil.
          </p>
          <ul className="mt-5 pt-4 border-t border-[#E3DFD3] space-y-2 text-sm text-[#3C4740]">
            <li>Enclosed food-grade transfer lines</li>
            <li>Consistent clarity and mild flavour profile</li>
            <li>Precision volumetric filling for 500 ml to 5 L packs</li>
          </ul>
        </article>
      </section>

      {/* End-to-end steps */}
      <section className="pt-10 border-t border-[#E3DFD3]">
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A3C2A] mb-8">
          Stage-by-Stage Production Flow
        </h2>
        <div className="divide-y divide-[#E3DFD3] border-y border-[#E3DFD3] bg-[#FFFFFF]">
          {STAGES.map((item) => (
            <div key={item.step} className="grid md:grid-cols-12 gap-4 px-6 py-6">
              <h3 className="md:col-span-4 font-display text-2xl font-semibold text-[#1A3C2A]">
                {item.step}
              </h3>
              <p className="md:col-span-8 text-sm sm:text-base text-[#58655C] leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
