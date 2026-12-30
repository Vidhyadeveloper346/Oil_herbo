import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { formatInr } from '../services/api.ts';

export function CartPage() {
  const { cart, loading, updateQuantity, removeItem } = useCart();
  const { language, t } = useLanguage();
  const { notify } = useToast();

  const handleQty = async (packageId: string, qty: number) => {
    try {
      await updateQuantity(packageId, qty);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update quantity.', 'error');
    }
  };

  const handleRemove = async (packageId: string) => {
    try {
      await removeItem(packageId);
      notify('Item removed from cart.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to remove item.', 'error');
    }
  };

  if (loading && !cart) {
    return (
      <div className="max-w-[1120px] mx-auto px-4 py-14">
        <div className="h-64 bg-[#FFFFFF] border border-[#E3DFD3] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1A3C2A] mb-8">
        {t.cart.title}
      </h1>

      {!cart || cart.items.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E3DFD3] p-12 text-center">
          <h2 className="font-display text-2xl text-[#1A3C2A]">{t.cart.emptyTitle}</h2>
          <p className="mt-2 text-sm text-[#58655C]">{t.cart.emptyDesc}</p>
          <Link
            to="/products"
            className="inline-block mt-6 px-6 py-3 bg-[#1A3C2A] text-[#FAF9F5] text-sm font-medium hover:bg-[#12291C]"
          >
            {t.cart.continueShopping}
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E3DFD3] divide-y divide-[#E3DFD3]">
            {cart.items.map((item) => {
              const name = language === 'ta' && item.productNameTa ? item.productNameTa : item.productName;
              return (
                <div key={item.packageId} className="p-5 flex gap-5">
                  <Link to={`/products/${item.slug}`} className="w-24 h-20 shrink-0 bg-[#F3F0E7] border border-[#E3DFD3] overflow-hidden">
                    <ProductVisual
                      src={item.imageUrl}
                      alt={item.productName}
                      visualKey={item.visualKey}
                      className="w-full h-full"
                    />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <Link to={`/products/${item.slug}`} className="font-display text-xl font-semibold text-[#1F2922] hover:text-[#1A3C2A]">
                        {name}
                      </Link>
                      <p className="text-xs text-[#58655C] mt-0.5">
                        Size: {item.packageLabel} · Unit: <span className="font-mono tabular-nums">{formatInr(item.unitPriceInr)}</span>
                      </p>
                      {!item.inStock && (
                        <p className="text-xs text-[#7B2821] mt-1">
                          Only {item.maxAllowedQuantity} unit(s) available in stock. Please reduce quantity.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="inline-flex items-center border border-[#D2CCB8]">
                        <button
                          type="button"
                          onClick={() => handleQty(item.packageId, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-10 h-10 flex items-center justify-center hover:bg-[#EBF0EC] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center font-mono tabular-nums text-sm">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQty(item.packageId, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="w-10 h-10 flex items-center justify-center hover:bg-[#EBF0EC] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="min-w-[4.5rem] text-right font-mono tabular-nums font-medium text-[#1A3C2A]">
                        {formatInr(item.lineTotalInr)}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemove(item.packageId)}
                        aria-label={`Remove ${item.productName}`}
                        className="text-[#758279] hover:text-[#7B2821] cursor-pointer p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 bg-[#F3F0E7] border border-[#E3DFD3] p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#1A3C2A]">Order Summary</h2>
            <dl className="space-y-3 text-sm pt-2 border-t border-[#E3DFD3]">
              <div className="flex justify-between">
                <dt className="text-[#58655C]">{t.cart.subtotal}</dt>
                <dd className="font-mono tabular-nums font-medium">{formatInr(cart.subtotalInr)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#58655C]">{t.cart.delivery}</dt>
                <dd className="font-mono tabular-nums font-medium">
                  {cart.deliveryChargeInr === 0 ? t.cart.freeDelivery : formatInr(cart.deliveryChargeInr)}
                </dd>
              </div>
              {cart.deliveryChargeInr > 0 && (
                <p className="text-xs text-[#58655C]">
                  Free delivery applies on orders of {formatInr(cart.freeDeliveryThresholdInr)} or above.
                </p>
              )}
              <div className="flex justify-between pt-3 border-t border-[#D2CCB8] text-base font-semibold text-[#1A3C2A]">
                <dt>{t.cart.total}</dt>
                <dd className="font-mono tabular-nums">{formatInr(cart.totalInr)}</dd>
              </div>
            </dl>

            <p className="text-xs text-[#58655C] leading-relaxed">{t.cart.serverValidated}</p>

            <Link
              to={cart.hasStockIssues ? '#' : '/checkout'}
              aria-disabled={cart.hasStockIssues}
              className={`block w-full text-center py-3 text-sm font-medium transition-colors ${
                cart.hasStockIssues
                  ? 'bg-[#D2CCB8] text-[#58655C] pointer-events-none'
                  : 'bg-[#1A3C2A] text-[#FAF9F5] hover:bg-[#12291C]'
              }`}
            >
              {t.cart.checkout}
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
