import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiRequest } from '../services/api.ts';
import { Product } from '../types/index.ts';

const HERO_IMAGE = '/src/assets/images/hero_naturora_kitchen_1798596417546.jpg';

export function HomePage() {
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<{ products: Product[] }>('/api/products')
      .then((res) => {
        if (active) setProducts(res.products);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* 1. Editorial Hero */}
      <section className="relative bg-[#1A3C2A] text-[#FAF9F5] overflow-hidden">
        <div className="max-w-[1280px] mx-auto grid lg:grid-cols-12 items-stretch min-h-[540px]">
          <div className="lg:col-span-6 px-4 sm:px-6 lg:px-8 py-16 lg:py-20 flex flex-col justify-center">
            <p className="text-xs tracking-[0.16em] uppercase text-[#EBC667] font-medium mb-4">
              {t.home.heroKicker}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.08] tracking-tight text-[#FAF9F5] max-w-xl">
              {t.home.heroTitle}
            </h1>
            <p className="mt-5 text-base text-[#D8E1DA] leading-relaxed max-w-lg">
              {t.home.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 bg-[#B88A2E] text-[#FAF9F5] px-6 py-3 text-sm font-medium hover:bg-[#9A7221] transition-colors whitespace-nowrap"
              >
                <span>{t.home.heroPrimaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/manufacturing"
                className="inline-flex items-center px-6 py-3 text-sm font-medium border border-[#FAF9F5]/40 text-[#FAF9F5] hover:bg-[#FAF9F5]/10 transition-colors whitespace-nowrap"
              >
                {t.home.heroSecondaryCta}
              </Link>
            </div>
            <p className="mt-10 text-xs text-[#D8E1DA]/80 tracking-wide">
              {t.tagline}
            </p>
          </div>

          <div className="lg:col-span-6 relative min-h-[300px] lg:min-h-full">
            <img
              src={HERO_IMAGE}
              alt="Golden cooking oil pouring into a ceramic bowl beside peanuts, sesame seeds, coconut, and sunflower seeds"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div
              className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#1A3C2A] to-transparent pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* 2. Featured Product Collection */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
              {t.home.collectionKicker}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A3C2A] leading-tight">
              {t.home.collectionTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#58655C] leading-relaxed">
              {t.home.collectionSubtitle}
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1A3C2A] border-b border-[#B88A2E] pb-1 whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>{t.home.viewAllProducts}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="bg-[#FFFFFF] border border-[#E3DFD3] h-[440px] animate-pulse" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="p-6 border border-[#DCABA6] bg-[#FDF4F3] text-sm text-[#7B2821]">
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Transparent Dual-Pricing Section */}
      <section className="bg-[#F3F0E7] border-y border-[#E3DFD3]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
                {t.home.dualPriceKicker}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A3C2A] leading-tight">
                {t.home.dualPriceTitle}
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#58655C] leading-relaxed">
                {t.home.dualPriceDesc}
              </p>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-6">
              <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-6">
                <p className="text-xs text-[#1A3C2A] font-medium mb-2">01. Company Price</p>
                <h3 className="font-display text-2xl font-semibold text-[#1F2922]">
                  {t.home.sellingColTitle}
                </h3>
                <p className="mt-3 text-sm text-[#58655C] leading-relaxed">
                  {t.home.sellingColDesc}
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-6">
                <p className="text-xs text-[#87621B] font-medium mb-2">02. Benchmark Indicator</p>
                <h3 className="font-display text-2xl font-semibold text-[#1F2922]">
                  {t.home.marketColTitle}
                </h3>
                <p className="mt-3 text-sm text-[#58655C] leading-relaxed">
                  {t.home.marketColDesc}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Manufacturing Summary */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-4">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
              {t.home.processKicker}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A3C2A] leading-tight">
              {t.home.processTitle}
            </h2>
            <p className="mt-4 text-base text-[#58655C] leading-relaxed max-w-2xl">
              {t.home.processDesc}
            </p>
            <div className="mt-6">
              <Link
                to="/manufacturing"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#1A3C2A] border-b border-[#B88A2E] pb-1"
              >
                <span>{t.home.exploreProcess}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4 text-sm">
            {[
              '01. Raw Seed Selection',
              '02. Mechanical Cleaning',
              '03. Chekku & Modern Extraction',
              '04. Controlled Filtration',
              '05. Batch Quality Checks',
              '06. Sealed Food-Grade Packs',
            ].map((step) => (
              <div key={step} className="border-t border-[#D2CCB8] pt-3 pb-2 text-[#1F2922] font-medium">
                {step}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
