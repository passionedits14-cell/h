import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { GarmentVisual } from '../components/GarmentVisual';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/format';

export function CartPage() {
  const {
    cart,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    appliedCoupon,
    couponDiscount,
    applyCouponCode,
    removeCoupon,
    settings,
    navigate,
  } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);

  const shipping =
    cartSubtotal === 0 || cartSubtotal >= settings.freeDeliveryThreshold
      ? 0
      : settings.deliveryFee;
  const finalTotal = Math.max(0, cartSubtotal - couponDiscount + shipping);

  const onApply = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCouponCode(couponInput);
    setMsg(res);
    if (res.ok) setCouponInput('');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-12 md:py-16">
      <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#111111] mb-8">
        Shopping Bag
      </h1>

      {cart.length === 0 ? (
        <div className="bg-white border border-[#E6E0D6] py-20 text-center px-6">
          <ShoppingBag className="w-10 h-10 text-[#C4BCB0] mx-auto mb-3 stroke-[1.25]" />
          <p className="font-display text-3xl text-[#111111] mb-2">Your bag is empty</p>
          <p className="text-sm text-[#5C564E] mb-6">
            Explore shirts, t-shirts, jeans, trousers, and festive kurtas.
          </p>
          <button
            onClick={() => navigate('shop', { categoryId: 'all', subcategoryId: 'all' })}
            className="px-7 py-3 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors cursor-pointer"
          >
            Browse All Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 bg-white border border-[#E6E0D6] divide-y divide-[#E6E0D6]">
            {cart.map((item) => (
              <div key={item.key} className="p-5 flex gap-5">
                <div className="w-24 h-32 shrink-0 bg-[#F4F0E8] overflow-hidden">
                  <GarmentVisual src={item.imageUrl} alt={item.name} colorHex={item.colorHex} className="w-full h-full" />
                </div>
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <button
                        onClick={() => navigate('product', { productId: item.productId })}
                        className="text-base font-medium text-[#111111] hover:text-[#C86D1F] text-left cursor-pointer"
                      >
                        {item.name}
                      </button>
                      <p className="text-xs text-[#5C564E] mt-1">
                        {item.color} · Size {item.size} · SKU {item.sku}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.key)}
                      className="text-[#8E867B] hover:text-red-600 cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-4">
                    <div className="inline-flex items-center border border-[#D8D1C5]">
                      <button
                        onClick={() => updateCartQty(item.key, item.quantity - 1)}
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#F4F0E8] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateCartQty(item.key, item.quantity + 1)}
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#F4F0E8] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right tabular-nums">
                      <p className="text-sm font-semibold text-[#111111]">
                        {formatINR(item.unitPrice * item.quantity)}
                      </p>
                      <p className="text-[11px] text-[#8E867B]">
                        {formatINR(item.unitPrice)} each
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-white border border-[#E6E0D6] p-7 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-2xl font-semibold text-[#111111]">Order Summary</h2>

            <form onSubmit={onApply} className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon code"
                className="flex-1 px-3 py-2.5 text-xs border border-[#D8D1C5] bg-[#FAF8F4] outline-none uppercase"
              />
              <button
                type="submit"
                className="px-4 py-2.5 border border-[#111111] text-xs font-medium hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
              >
                Apply
              </button>
            </form>

            {appliedCoupon && (
              <div className="flex justify-between text-xs text-[#C86D1F]">
                <span>{appliedCoupon.code} applied</span>
                <button onClick={removeCoupon} className="underline cursor-pointer">
                  Remove
                </button>
              </div>
            )}
            {msg && !appliedCoupon && (
              <p className={`text-xs ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.message}</p>
            )}

            <div className="space-y-2 text-sm border-t border-[#E6E0D6] pt-4">
              <div className="flex justify-between text-[#5C564E]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#C86D1F]">
                  <span>Coupon Discount</span>
                  <span className="tabular-nums">-{formatINR(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5C564E]">
                <span>Shipping</span>
                <span className="tabular-nums">
                  {shipping === 0 ? 'Free' : formatINR(shipping)}
                </span>
              </div>
              {shipping > 0 && (
                <p className="text-[11px] text-[#8E867B]">
                  Add {formatINR(settings.freeDeliveryThreshold - cartSubtotal)} more for free delivery.
                </p>
              )}
              <div className="flex justify-between text-base font-semibold text-[#111111] pt-3 border-t border-[#E6E0D6]">
                <span>Final Amount</span>
                <span className="tabular-nums">{formatINR(finalTotal)}</span>
              </div>
            </div>

            <button
              onClick={() => navigate('checkout')}
              className="w-full py-3.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors cursor-pointer"
            >
              Order on WhatsApp
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
