import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { formatInr } from '../services/api.ts';
import { Product } from '../types/index.ts';
import { MarketPriceBlock } from './MarketPriceBlock.tsx';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { language, t } = useLanguage();
  const { addToCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();

  const defaultPkg =
    product.packages.find((pk) => pk.label === '1 L') || product.packages[0] || null;
  const [selectedPkgId, setSelectedPkgId] = useState(defaultPkg?.id || '');
  const [busy, setBusy] = useState(false);

  const selectedPkg =
    product.packages.find((pk) => pk.id === selectedPkgId) || defaultPkg;

  const displayName = language === 'ta' && product.nameTa ? product.nameTa : product.name;
  const displayMethod =
    language === 'ta' && product.extractionMethodTa
      ? product.extractionMethodTa
      : product.extractionMethod;

  const stockLabel = !selectedPkg || selectedPkg.stock === 0
    ? t.product.outOfStock
    : selectedPkg.stock <= selectedPkg.lowStockThreshold
    ? `${t.product.lowStock} (${selectedPkg.stock})`
    : t.product.inStock;

  const handleAdd = async (goToCheckout = false) => {
    if (!selectedPkg || selectedPkg.stock <= 0) return;
    setBusy(true);
    try {
      await addToCart(product.id, selectedPkg.id, 1);
      notify(`${product.name} (${selectedPkg.label}) added to cart.`);
      if (goToCheckout) navigate('/checkout');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update cart.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="bg-[#FFFFFF] border border-[#E3DFD3] flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm">
      <Link to={`/products/${product.slug}`} className="block aspect-[4/3] overflow-hidden bg-[#F3F0E7]">
        <ProductVisual
          src={product.imageUrl}
          alt={product.name}
          visualKey={product.visualKey}
          className="w-full h-full transition-transform duration-300 hover:scale-[1.02]"
        />
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <div className="text-xs text-[#58655C] mb-1.5 flex items-center justify-between gap-2">
          <span className="truncate">{displayMethod}</span>
          <span
            className={`shrink-0 ${
              !selectedPkg || selectedPkg.stock === 0
                ? 'text-[#7B2821]'
                : selectedPkg.stock <= selectedPkg.lowStockThreshold
                ? 'text-[#87621B]'
                : 'text-[#1A3C2A]'
            }`}
          >
            {stockLabel}
          </span>
        </div>

        <Link to={`/products/${product.slug}`}>
          <h3 className="font-display text-2xl font-semibold text-[#1F2922] hover:text-[#1A3C2A] transition-colors leading-tight">
            {displayName}
          </h3>
        </Link>

        {/* Package size selector */}
        <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label={t.product.selectSize}>
          {product.packages.map((pk) => {
            const active = selectedPkg?.id === pk.id;
            return (
              <button
                key={pk.id}
                type="button"
                onClick={() => setSelectedPkgId(pk.id)}
                className={`px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1A3C2A] text-[#FAF9F5] border-[#1A3C2A]'
                    : 'bg-[#FAF9F5] text-[#3C4740] border-[#D2CCB8] hover:border-[#1A3C2A]'
                }`}
              >
                {pk.label}
              </button>
            );
          })}
        </div>

        {/* Dual pricing readout */}
        <div className="mt-4 pt-4 border-t border-[#E3DFD3] space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-[#58655C]">{t.product.sellingPrice}</span>
            <span className="font-mono tabular-nums text-lg font-medium text-[#1A3C2A]">
              {selectedPkg ? formatInr(selectedPkg.sellingPriceInr) : '—'}
            </span>
          </div>
          <MarketPriceBlock marketPrice={product.marketPrice} compact />
        </div>

        {/* Actions */}
        <div className="mt-auto pt-5 flex gap-2">
          <button
            type="button"
            disabled={busy || !selectedPkg || selectedPkg.stock === 0}
            onClick={() => handleAdd(false)}
            className="flex-1 px-3 py-2.5 text-xs font-medium border border-[#1A3C2A] text-[#1A3C2A] hover:bg-[#EBF0EC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.product.addToCart}
          </button>
          <button
            type="button"
            disabled={busy || !selectedPkg || selectedPkg.stock === 0}
            onClick={() => handleAdd(true)}
            className="flex-1 px-3 py-2.5 text-xs font-medium bg-[#1A3C2A] text-[#FAF9F5] hover:bg-[#12291C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.product.buyNow}
          </button>
        </div>
      </div>
    </article>
  );
}
