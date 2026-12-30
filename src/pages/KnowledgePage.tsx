import { useState } from 'react';

const ARTICLES = [
  {
    id: 'art_1',
    category: 'Cooking Oils',
    readTime: '4 min read',
    title: 'Choosing the right cooking oil for everyday Indian meals',
    summary:
      'Match oil flavour and heat tolerance to the dish you are preparing rather than relying on a single bottle for every recipe.',
    paragraphs: [
      'Traditional aromatic oils such as Groundnut Oil, Sesame Oil, Coconut Oil, and Mustard Oil add distinct flavour notes to tempering, curries, chutneys, and pickles.',
      'Neutral oils such as Sunflower Oil and Rice Bran Oil work quietly in the background when you want spices, vegetables, or baked ingredients to remain the primary flavour.',
      'Avoid overheating any cooking oil past its visible smoking point, and avoid repeatedly reusing deep-frying oil for fresh batches.',
    ],
  },
  {
    id: 'art_2',
    category: 'Extraction Methods',
    readTime: '5 min read',
    title: 'Traditional chekku pressing versus modern oil extraction',
    summary:
      'Understanding how mechanical pressing and controlled modern extraction differ in aroma, clarity, and batch consistency.',
    paragraphs: [
      'Chekku (wood-pressed or slow expeller) pressing crushes cleaned oilseeds gradually at lower speeds. The resulting oil retains characteristic natural aroma and slight sediment that settles before gentle filtration.',
      'Modern controlled extraction uses enclosed stainless-steel machinery, precise temperature management, and multi-stage filtration to deliver light colour, neutral taste, and uniform kitchen stability for oils such as Sunflower and Rice Bran.',
      'Neither method replaces good raw material selection—seed freshness, moisture control, and clean storage remain essential in both processes.',
    ],
  },
  {
    id: 'art_3',
    category: 'Storage',
    readTime: '3 min read',
    title: 'How to store opened cooking oil bottles properly',
    summary:
      'Heat, light, air, and moisture accelerate rancidity. Simple pantry habits keep oil fresh longer.',
    paragraphs: [
      'Keep sealed reserve cans (2 L and 5 L) inside a cool, dry cabinet away from sunlit windows and oven vents. Decant a smaller quantity into a clean, dry pouring bottle for daily stove-side use.',
      'Pure coconut oil naturally solidifies when room temperatures dip below roughly 24°C. Placing the sealed bottle briefly in a bowl of warm water returns it to liquid form without affecting quality.',
      'Always tighten the cap immediately after pouring so water vapour and kitchen odours do not enter the container.',
    ],
  },
  {
    id: 'art_4',
    category: 'Market Pricing',
    readTime: '4 min read',
    title: 'Why commodity market prices differ from bottled selling prices',
    summary:
      'Understanding wholesale mandi reference rates, unit conversions, and retail packaging costs.',
    paragraphs: [
      'Wholesale edible oil benchmarks published through sources such as AGMARKNET (data.gov.in) are commonly quoted in INR per Quintal (100 kg) for bulk trade.',
      'Converting wholesale weight prices into INR per litre requires multiplying the per-kilogram rate by each oil’s specific density (approximately 0.914–0.924 kg/L).',
      'Company selling prices additionally account for raw seed grading, small-batch processing, filtration losses, food-grade containers (500 ml to 5 L), sealing, warehousing, and customer delivery. For this reason, NATURORA never lets live market feeds silently overwrite its selling prices.',
    ],
  },
];

export function KnowledgePage() {
  const [selectedId, setSelectedId] = useState(ARTICLES[0].id);
  const current = ARTICLES.find((a) => a.id === selectedId) || ARTICLES[0];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="max-w-3xl mb-12">
        <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
          Knowledge Centre
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1A3C2A] leading-tight">
          Practical guides on cooking oils, extraction, and market pricing.
        </h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-5 divide-y divide-[#E3DFD3] border-y border-[#E3DFD3] bg-[#FFFFFF]">
          {ARTICLES.map((article) => {
            const active = article.id === current.id;
            return (
              <button
                key={article.id}
                type="button"
                onClick={() => setSelectedId(article.id)}
                className={`w-full text-left p-5 transition-colors cursor-pointer ${
                  active ? 'bg-[#EBF0EC]' : 'hover:bg-[#FAF9F5]'
                }`}
              >
                <div className="text-xs text-[#58655C] mb-1">
                  {article.category} · {article.readTime}
                </div>
                <h2 className={`font-display text-xl font-semibold leading-snug ${active ? 'text-[#1A3C2A]' : 'text-[#1F2922]'}`}>
                  {article.title}
                </h2>
              </button>
            );
          })}
        </aside>

        <article className="lg:col-span-7 bg-[#FFFFFF] border border-[#E3DFD3] p-8 sm:p-10">
          <div className="text-xs text-[#87621B] mb-2">
            {current.category} · {current.readTime}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A3C2A] leading-tight">
            {current.title}
          </h2>
          <p className="mt-4 text-base font-medium text-[#3C4740] leading-relaxed">
            {current.summary}
          </p>
          <div className="mt-6 pt-6 border-t border-[#E3DFD3] space-y-4 text-sm sm:text-base text-[#58655C] leading-relaxed">
            {current.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
