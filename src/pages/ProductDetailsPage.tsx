import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { MarketPriceBlock } from '../components/MarketPriceBlock.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { apiRequest, formatInr } from '../services/api.ts';
import { Product } from '../types/index.ts';

export function ProductDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { language, t } = useLanguage();
  const { addToCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedPkgId, setSelectedPkgId] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError('');
    apiRequest<{ product: Product }>(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        setProduct(res.product);
        const preferred =
          res.product.packages.find((pk) => pk.label === '1 L') || res.product.packages[0];
        setSelectedPkgId(preferred?.id || '');
        setQty(1);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Product not found.');
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="h-[520px] bg-[#FFFFFF] border border-[#E3DFD3] animate-pulse" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="font-display text-3xl text-[#1A3C2A]">Product Unavailable</h1>
        <p className="mt-2 text-sm text-[#58655C]">{error || 'This cooking oil could not be found.'}</p>
        <Link to="/products" className="inline-block mt-6 px-5 py-2.5 bg-[#1A3C2A] text-[#FAF9F5] text-sm">
          Back to Products
        </Link>
      </div>
    );
  }

  const selectedPkg =
    product.packages.find((pk) => pk.id === selectedPkgId) || product.packages[0];

  const name = language === 'ta' && product.nameTa ? product.nameTa : product.name;
  const desc = language === 'ta' && product.descriptionTa ? product.descriptionTa : product.description;
  const method =
    language === 'ta' && product.extractionMethodTa
      ? product.extractionMethodTa
      : product.extractionMethod;
  const culinary =
    language === 'ta' && product.culinaryNotesTa ? product.culinaryNotesTa : product.culinaryNotes;
  const storage =
    language === 'ta' && product.storageNotesTa ? product.storageNotesTa : product.storageNotes;

  const handleAction = async (goCheckout: boolean) => {
    if (!selectedPkg || selectedPkg.stock < qty) return;
    setBusy(true);
    try {
      await addToCart(product.id, selectedPkg.id, qty);
      notify(`${product.name} (${selectedPkg.label}) × ${qty} added to cart.`);
      if (goCheckout) navigate('/checkout');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to add item to cart.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/products"
        className="inline-flex items-center gap-2 text-sm text-[#58655C] hover:text-[#1A3C2A] mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>All Cooking Oils</span>
      </Link>

      <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Sticky left visual */}
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <div className="aspect-[4/3] bg-[#F3F0E7] border border-[#E3DFD3] overflow-hidden">
            <ProductVisual
              src={product.imageUrl}
              alt={product.name}
              visualKey={product.visualKey}
              className="w-full h-full"
            />
          </div>
        </div>

        {/* Right contiguous purchase module */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <p className="text-xs tracking-[0.14em] uppercase text-[#87621B] font-medium mb-2">
              {method}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1A3C2A] leading-tight">
              {name}
            </h1>
            {language === 'en' && product.nameTa && (
              <p className="text-base text-[#58655C] mt-1">{product.nameTa}</p>
            )}
            <p className="mt-4 text-base text-[#3C4740] leading-relaxed">{desc}</p>
          </div>

          {/* Package selector */}
          <div className="pt-5 border-t border-[#E3DFD3]">
            <p className="text-xs font-semibold text-[#1F2922] mb-3">{t.product.selectSize}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {product.packages.map((pk) => {
                const active = selectedPkg?.id === pk.id;
                return (
                  <button
                    key={pk.id}
                    type="button"
                    onClick={() => {
                      setSelectedPkgId(pk.id);
                      setQty(1);
                    }}
                    className={`p-3 text-left border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1A3C2A] text-[#FAF9F5] border-[#1A3C2A]'
                        : 'bg-[#FFFFFF] text-[#1F2922] border-[#D2CCB8] hover:border-[#1A3C2A]'
                    }`}
                  >
                    <div className="text-sm font-semibold">{pk.label}</div>
                    <div className={`font-mono tabular-nums text-xs mt-1 ${active ? 'text-[#EBC667]' : 'text-[#58655C]'}`}>
                      {formatInr(pk.sellingPriceInr)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dual price comparison panel */}
          <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#E3DFD3]">
              <div>
                <p className="text-xs text-[#58655C]">{t.product.sellingPrice} ({selectedPkg?.label})</p>
                <p className="text-xs text-[#758279] mt-0.5">
                  SKU: <span className="font-mono">{selectedPkg?.sku}</span>
                </p>
              </div>
              <div className="text-right">
                <div className="font-mono tabular-nums text-3xl font-medium text-[#1A3C2A]">
                  {selectedPkg ? formatInr(selectedPkg.sellingPriceInr) : '—'}
                </div>
                <p className={`text-xs mt-0.5 ${
                  !selectedPkg || selectedPkg.stock === 0
                    ? 'text-[#7B2821]'
                    : selectedPkg.stock <= selectedPkg.lowStockThreshold
                    ? 'text-[#87621B]'
                    : 'text-[#1A3C2A]'
                }`}>
                  {!selectedPkg || selectedPkg.stock === 0
                    ? t.product.outOfStock
                    : `${selectedPkg.stock} units in stock`}
                </p>
              </div>
            </div>

            <div>
              <MarketPriceBlock marketPrice={product.marketPrice} />
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="inline-flex items-center border border-[#D2CCB8] bg-[#FFFFFF] self-start">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-11 h-11 flex items-center justify-center hover:bg-[#EBF0EC] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-12 text-center font-mono tabular-nums text-sm font-medium">
                {qty}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQty((q) => Math.min(selectedPkg?.stock || 1, q + 1))
                }
                aria-label="Increase quantity"
                className="w-11 h-11 flex items-center justify-center hover:bg-[#EBF0EC] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={busy || !selectedPkg || selectedPkg.stock === 0}
              onClick={() => handleAction(false)}
              className="flex-1 h-11 px-6 text-sm font-medium border border-[#1A3C2A] text-[#1A3C2A] hover:bg-[#EBF0EC] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              {t.product.addToCart}
            </button>
            <button
              type="button"
              disabled={busy || !selectedPkg || selectedPkg.stock === 0}
              onClick={() => handleAction(true)}
              className="flex-1 h-11 px-6 text-sm font-medium bg-[#1A3C2A] text-[#FAF9F5] hover:bg-[#12291C] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              {t.product.buyNow}
            </button>
          </div>

          {/* Kitchen & storage details */}
          <dl className="pt-6 border-t border-[#E3DFD3] grid sm:grid-cols-2 gap-6 text-sm">
            <div>
              <dt className="font-semibold text-[#1F2922] mb-1">{t.product.culinaryNotes}</dt>
              <dd className="text-[#58655C] leading-relaxed">{culinary}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#1F2922] mb-1">{t.product.storageNotes}</dt>
              <dd className="text-[#58655C] leading-relaxed">{storage}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#1F2922] mb-1">{t.product.extractionMethod}</dt>
              <dd className="text-[#58655C] leading-relaxed">{method}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#1F2922] mb-1">Unit Conversion Density</dt>
              <dd className="text-[#58655C] font-mono tabular-nums">
                {product.densityKgPerLitre} kg / litre
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
