import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { GarmentVisual } from '../components/GarmentVisual';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import { formatINR } from '../lib/format';
import type { OrderLineItem } from '../types';

function toAbsoluteUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${window.location.origin}${trimmed}`;
  return '';
}

function triggerExternalLink(url: string) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function buildDirectWhatsAppOrderMessage(params: {
  orderId: string;
  customerName: string;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  items: OrderLineItem[];
}): string {
  const lines: string[] = [
    `*VASTRA CLOTH STORE — NEW ORDER*`,
    `Order ID: ${params.orderId}`,
    `Customer: ${params.customerName}`,
    `Mobile: ${params.phone}`,
    `WhatsApp: ${params.whatsapp}`,
    `Delivery Address: ${params.address}, ${params.city}, ${params.state} - ${params.pincode}`,
    ``,
    `*Ordered Items:*`,
  ];

  params.items.forEach((item, idx) => {
    const lineTotal = item.unitPrice * item.quantity;
    const photoUrl = toAbsoluteUrl(item.imageUrl);
    lines.push(
      `${idx + 1}. ${item.name} | ${item.color} / Size ${item.size} | Qty: ${item.quantity} × ${formatINR(item.unitPrice)} = ${formatINR(lineTotal)}`
    );
    if (photoUrl) {
      lines.push(`   Image: ${photoUrl}`);
    }
  });

  lines.push(``);
  lines.push(`Subtotal: ${formatINR(params.subtotal)}`);
  if (params.discount > 0) {
    lines.push(`Discount: -${formatINR(params.discount)}`);
  }
  lines.push(`Delivery: ${params.shipping === 0 ? 'Free' : formatINR(params.shipping)}`);
  lines.push(`*Total Amount: ${formatINR(params.total)}*`);
  lines.push(``);
  lines.push(`Please confirm my order. Thank you!`);

  return lines.join('\n');
}

export function CheckoutPage() {
  const {
    user,
    cart,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    settings,
    addresses,
    clearCart,
    navigate,
    refreshUserData,
    showToast,
  } = useStore();

  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];

  const [fullName, setFullName] = useState(defaultAddr?.fullName || user?.displayName || '');
  const [phone, setPhone] = useState(defaultAddr?.phone || '');
  const [whatsapp, setWhatsapp] = useState(defaultAddr?.whatsapp || defaultAddr?.phone || '');
  const [address, setAddress] = useState(defaultAddr?.addressLine || '');
  const [city, setCity] = useState(defaultAddr?.city || 'Anantapur');
  const [stateName, setStateName] = useState(defaultAddr?.state || 'Andhra Pradesh');
  const [pincode, setPincode] = useState(defaultAddr?.pincode || '515001');
  const [submitting, setSubmitting] = useState(false);

  const shipping =
    cartSubtotal === 0 || cartSubtotal >= settings.freeDeliveryThreshold
      ? 0
      : settings.deliveryFee;
  const finalTotal = Math.max(0, cartSubtotal - couponDiscount + shipping);
  const storeWaDigits = (settings.whatsappNumber || '919000177713').replace(/\D/g, '');

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Your shopping bag is empty.', 'error');
      return;
    }
    const cleanPhone = phone.trim();
    const cleanWhatsapp = whatsapp.trim() || cleanPhone;
    if (
      fullName.trim().length < 2 ||
      cleanPhone.replace(/\D/g, '').length < 6 ||
      address.trim().length < 5
    ) {
      showToast('Please enter your name, mobile number, and delivery address.', 'error');
      return;
    }

    setSubmitting(true);
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const orderId = `VCS-${today}-${suffix}`;

    const items: OrderLineItem[] = cart.map((c) => ({
      productId: c.productId,
      sku: c.sku,
      name: c.name,
      color: c.color,
      size: c.size,
      quantity: c.quantity,
      unitPrice: c.unitPrice,
      imageUrl: c.imageUrl,
    }));

    const message = buildDirectWhatsAppOrderMessage({
      orderId,
      customerName: fullName.trim(),
      phone: cleanPhone,
      whatsapp: cleanWhatsapp,
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pincode: pincode.trim(),
      subtotal: cartSubtotal,
      discount: couponDiscount,
      shipping,
      total: finalTotal,
      items,
    });

    const whatsappUrl = `https://wa.me/${storeWaDigits}?text=${encodeURIComponent(message)}`;

    // Save silently if customer is signed in (no login required to browse or order)
    let savedToAccount = false;
    if (user) {
      try {
        await setDoc(doc(db, 'orders', orderId), {
          orderId,
          ownerId: user.uid,
          customerName: fullName.trim().slice(0, 120),
          phone: cleanPhone.slice(0, 20),
          whatsapp: cleanWhatsapp.slice(0, 20),
          address: address.trim().slice(0, 400),
          city: city.trim().slice(0, 80),
          state: stateName.trim().slice(0, 80),
          pincode: pincode.trim().slice(0, 12),
          items,
          subtotal: cartSubtotal,
          discount: couponDiscount,
          couponCode: appliedCoupon?.code || '',
          loyaltyPointsUsed: 0,
          loyaltyDiscount: 0,
          total: finalTotal,
          // Kept internal only for existing Firestore rule compatibility; never displayed in UI
          paymentMethod: 'COD',
          paymentStatus: 'COD Pending',
          orderStatus: 'Pending',
          whatsappStatus: 'Click-to-Chat Ready',
          whatsappMessagePreview: message.slice(0, 3900),
          loyaltyPointsCredited: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        savedToAccount = true;
        await refreshUserData();
      } catch {
        // Never block WhatsApp checkout if account save fails
      }
    }

    sessionStorage.setItem(
      `vastra_order_result_${orderId}`,
      JSON.stringify({
        orderId,
        total: finalTotal,
        savedToAccount,
        items,
        message,
        whatsappUrl,
      })
    );

    clearCart();
    setSubmitting(false);
    triggerExternalLink(whatsappUrl);
    navigate('order-status', { orderId });
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-4xl font-semibold text-[#111111] mb-3">
          No items ready for order
        </h1>
        <p className="text-sm text-[#5C564E] mb-6">Add products to your shopping bag first.</p>
        <button
          onClick={() => navigate('shop', { categoryId: 'all', subcategoryId: 'all' })}
          className="px-7 py-3 bg-[#111111] text-white text-xs font-medium cursor-pointer"
        >
          Shop Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-10 md:py-14">
      <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#111111] mb-2">
        Place Order on WhatsApp
      </h1>
      <p className="text-sm text-[#5C564E] mb-8">
        Enter your delivery details below — no account needed. WhatsApp opens with your complete
        order details, sizes, colours, prices, and accessible product image links.
      </p>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E6E0D6] p-7">
          <h2 className="font-display text-2xl font-semibold text-[#111111] mb-5">
            Customer &amp; Delivery Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#5C564E] mb-1">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C564E] mb-1">Mobile Number</label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C564E] mb-1">
                WhatsApp Number
              </label>
              <input
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder={phone || 'Same as mobile number'}
                className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#5C564E] mb-1">
                Full Delivery Address
              </label>
              <textarea
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House/Flat no., Street, Landmark"
                className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C564E] mb-1">City</label>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C564E] mb-1">State</label>
              <input
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C564E] mb-1">PIN Code</label>
              <input
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E6E0D6] p-7 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-semibold text-[#111111]">Order Summary</h2>
          <div className="max-h-72 overflow-y-auto divide-y divide-[#E6E0D6] pr-1">
            {cart.map((item) => (
              <div key={item.key} className="py-3 flex items-center gap-3 text-xs">
                <div className="w-12 h-16 shrink-0 bg-[#F4F0E8] overflow-hidden border border-[#E6E0D6]">
                  <GarmentVisual
                    src={item.imageUrl}
                    alt={item.name}
                    colorHex={item.colorHex}
                    className="w-full h-full"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[#111111] truncate">{item.name}</p>
                  <p className="text-[#5C564E]">
                    {item.color} · Size {item.size} · Qty {item.quantity}
                  </p>
                  <p className="text-[11px] text-[#8E867B] tabular-nums">
                    {formatINR(item.unitPrice)} each
                  </p>
                </div>
                <span className="font-semibold text-[#111111] tabular-nums shrink-0">
                  {formatINR(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm border-t border-[#E6E0D6] pt-4">
            <div className="flex justify-between text-[#5C564E]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-[#C86D1F]">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span className="tabular-nums">-{formatINR(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C564E]">
              <span>Delivery</span>
              <span className="tabular-nums">{shipping === 0 ? 'Free' : formatINR(shipping)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#111111] pt-3 border-t border-[#E6E0D6]">
              <span>Total Amount</span>
              <span className="tabular-nums">{formatINR(finalTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            {submitting
              ? 'Opening WhatsApp...'
              : `Place Order on WhatsApp · ${formatINR(finalTotal)}`}
          </button>

          <div className="flex items-center gap-1.5 text-[11px] text-[#8E867B] justify-center">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Direct WhatsApp order to +{storeWaDigits} · No account required</span>
          </div>
        </div>
      </form>
    </div>
  );
}
