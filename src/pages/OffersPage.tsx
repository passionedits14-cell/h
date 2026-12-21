import React from 'react';
import { Copy } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/format';

export function OffersPage() {
  const { coupons, products, showToast } = useStore();
  const activeCoupons = coupons.filter((c) => c.active);
  const discounted = products
    .filter((p) => p.discountPercent >= 20)
    .sort((a, b) => b.discountPercent - a.discountPercent)
    .slice(0, 24);

  const copyCode = (code: string) => {
    void navigator.clipboard?.writeText(code);
    showToast(`Copied coupon code ${code}.`, 'success');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-12 md:py-16">
      <div className="mb-10 border-b border-[#E6E0D6] pb-6">
        <p className="text-xs text-[#C86D1F] font-medium mb-1">Seasonal Savings</p>
        <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#111111]">
          Offers &amp; Active Coupons
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-14">
        {activeCoupons.map((coupon) => (
          <div key={coupon.id} className="bg-white border border-[#E6E0D6] p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs text-[#C86D1F] font-medium mb-2">
                {coupon.discountType === 'percent'
                  ? `${coupon.value}% Off`
                  : `Flat ${formatINR(coupon.value)} Off`}
              </p>
              <p className="font-display text-3xl font-semibold text-[#111111] mb-2">
                {coupon.code}
              </p>
              <p className="text-xs text-[#5C564E] leading-relaxed mb-4">
                {coupon.description || `Valid on orders above ${formatINR(coupon.minOrder)}.`}
              </p>
            </div>
            <button
              onClick={() => copyCode(coupon.code)}
              className="inline-flex items-center justify-center gap-2 py-2.5 border border-[#111111] text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Code
            </button>
          </div>
        ))}
      </div>

      <h2 className="font-display text-3xl font-semibold text-[#111111] mb-8">
        Markdown Edit ({discounted.length} Featured Styles)
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-7">
        {discounted.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
