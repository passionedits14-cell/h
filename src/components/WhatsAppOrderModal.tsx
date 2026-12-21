import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Copy, MessageCircle, Minus, Plus, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import { formatINR, getProductImageForColor, getStockFor } from '../lib/format';
import type { GarmentSize } from '../types';
import { GarmentVisual } from './GarmentVisual';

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

export function WhatsAppOrderModal() {
  const {
    user,
    addresses,
    settings,
    quickOrderDraft,
    closeQuickWhatsAppOrder,
    refreshUserData,
    showToast,
  } = useStore();

  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState<GarmentSize>('M');
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Anantapur');
  const [stateName, setStateName] = useState('Andhra Pradesh');
  const [pincode, setPincode] = useState('515001');
  const [busy, setBusy] = useState(false);
  const [readyOrder, setReadyOrder] = useState<{
    orderId: string;
    whatsappUrl: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!quickOrderDraft) {
      setReadyOrder(null);
      return;
    }
    const { product } = quickOrderDraft;
    const initColor =
      quickOrderDraft.colorName && product.colors.some((c) => c.name === quickOrderDraft.colorName)
        ? quickOrderDraft.colorName
        : product.colors[0]?.name || '';
    const initSize =
      quickOrderDraft.size && product.sizes.includes(quickOrderDraft.size)
        ? quickOrderDraft.size
        : product.sizes[1] || product.sizes[0] || 'M';
    setSelectedColor(initColor);
    setSelectedSize(initSize);
    setQuantity(Math.max(1, quickOrderDraft.quantity || 1));
    setCustomerName(defaultAddr?.fullName || user?.displayName || '');
    setPhone(defaultAddr?.phone || '');
    setWhatsapp(defaultAddr?.whatsapp || defaultAddr?.phone || '');
    setAddress(defaultAddr?.addressLine || '');
    setCity(defaultAddr?.city || 'Anantapur');
    setStateName(defaultAddr?.state || 'Andhra Pradesh');
    setPincode(defaultAddr?.pincode || '515001');
    setReadyOrder(null);
  }, [quickOrderDraft, defaultAddr, user?.displayName]);

  if (!quickOrderDraft) return null;

  const { product } = quickOrderDraft;
  const activeColorName = product.colors.some((c) => c.name === selectedColor)
    ? selectedColor
    : product.colors[0]?.name || '';
  const activeColorObj =
    product.colors.find((c) => c.name === activeColorName) || product.colors[0];
  const imgSrc = getProductImageForColor(product, activeColorName);
  const stockForSelection = getStockFor(product, activeColorName, selectedSize);
  const totalAmount = product.sellingPrice * quantity;
  const storeWaDigits = (settings.whatsappNumber || '919000177713').replace(/\D/g, '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customerName.trim();
    const cleanPhone = phone.trim();
    const cleanWhatsapp = whatsapp.trim() || cleanPhone;
    const cleanAddr = address.trim();
    const cleanCity = city.trim() || 'Anantapur';
    const cleanState = stateName.trim() || 'Andhra Pradesh';
    const cleanPincode = pincode.trim() || '515001';

    if (cleanName.length < 2) {
      showToast('Please enter your full name.', 'error');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 6) {
      showToast('Please enter a valid mobile number.', 'error');
      return;
    }
    if (cleanAddr.length < 5) {
      showToast('Please enter your full delivery address.', 'error');
      return;
    }
    if (stockForSelection <= 0 || product.isSoldOut) {
      showToast('Selected size is currently out of stock.', 'error');
      return;
    }

    setBusy(true);
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const orderId = `VCS-${today}-${suffix}`;
    const absoluteImg = toAbsoluteUrl(imgSrc);

    const lines = [
      `*VASTRA CLOTH STORE — WHATSAPP ORDER*`,
      `Order ID: ${orderId}`,
      ``,
      `*Product Details:*`,
      `Product: ${product.name}`,
      `SKU: ${product.sku}`,
      `Colour: ${activeColorName}`,
      `Size: ${selectedSize}`,
      `Quantity: ${quantity}`,
      `Unit Price: ${formatINR(product.sellingPrice)}`,
      `*Total Amount: ${formatINR(totalAmount)}*`,
      absoluteImg ? `Image: ${absoluteImg}` : '',
      ``,
      `*Customer Details:*`,
      `Name: ${cleanName}`,
      `Mobile: ${cleanPhone}`,
      `WhatsApp: ${cleanWhatsapp}`,
      `Delivery Address: ${cleanAddr}, ${cleanCity}, ${cleanState} - ${cleanPincode}`,
      ``,
      `Please confirm my order. Thank you!`,
    ].filter((l) => l !== '');

    const message = lines.join('\n');
    const whatsappUrl = `https://wa.me/${storeWaDigits}?text=${encodeURIComponent(message)}`;

    // Save silently if customer happens to be signed in (no account required for guests)
    if (user) {
      try {
        await setDoc(doc(db, 'orders', orderId), {
          orderId,
          ownerId: user.uid,
          customerName: cleanName.slice(0, 120),
          phone: cleanPhone.slice(0, 20),
          whatsapp: cleanWhatsapp.slice(0, 20),
          address: cleanAddr.slice(0, 400),
          city: cleanCity.slice(0, 80),
          state: cleanState.slice(0, 80),
          pincode: cleanPincode.slice(0, 12),
          items: [
            {
              productId: product.id,
              sku: product.sku,
              name: product.name,
              color: activeColorName,
              size: selectedSize,
              quantity,
              unitPrice: product.sellingPrice,
              imageUrl: imgSrc,
            },
          ],
          subtotal: totalAmount,
          discount: 0,
          couponCode: '',
          loyaltyPointsUsed: 0,
          loyaltyDiscount: 0,
          total: totalAmount,
          paymentMethod: 'COD',
          paymentStatus: 'COD Pending',
          orderStatus: 'Pending',
          whatsappStatus: 'Click-to-Chat Ready',
          whatsappMessagePreview: message.slice(0, 3900),
          loyaltyPointsCredited: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await refreshUserData();
      } catch {
        // Keep WhatsApp ordering seamless even if Firestore save fails
      }
    }

    setReadyOrder({ orderId, whatsappUrl, message });
    setBusy(false);
    triggerExternalLink(whatsappUrl);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={closeQuickWhatsAppOrder}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white border border-[#E6E0D6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-[#E6E0D6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-[#C86D1F]" />
            <h2 className="font-display text-2xl font-semibold text-[#111111]">
              Order on WhatsApp
            </h2>
          </div>
          <button
            type="button"
            onClick={closeQuickWhatsAppOrder}
            className="w-8 h-8 flex items-center justify-center text-[#5C564E] hover:text-[#111111] cursor-pointer"
            aria-label="Close order modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Product Summary */}
          <div className="flex gap-4 pb-4 border-b border-[#E6E0D6]">
            <div className="w-20 h-24 shrink-0 bg-[#F4F0E8] overflow-hidden">
              <GarmentVisual
                src={imgSrc}
                alt={product.name}
                colorHex={activeColorObj?.hex}
                className="w-full h-full"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] text-[#8E867B] tabular-nums">{product.sku}</p>
              <p className="text-sm font-semibold text-[#111111] line-clamp-2">{product.name}</p>
              <div className="flex items-baseline gap-2 mt-1.5 tabular-nums">
                <span className="text-base font-semibold text-[#111111]">
                  {formatINR(product.sellingPrice)}
                </span>
                {product.originalPrice > product.sellingPrice && (
                  <span className="text-xs text-[#8E867B] line-through">
                    {formatINR(product.originalPrice)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {readyOrder ? (
            <div className="space-y-4">
              <div className="p-5 bg-[#FAF8F4] border border-[#E6E0D6] space-y-2.5 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
                <p className="font-display text-2xl font-semibold text-[#111111]">
                  WhatsApp Order Ready
                </p>
                <p className="text-xs text-[#5C564E] leading-relaxed">
                  Order <strong className="text-[#111111]">{readyOrder.orderId}</strong> is ready
                  with your product details, image link, size, quantity, price, and delivery
                  address. If WhatsApp did not open automatically, tap below.
                </p>
              </div>
              <a
                href={readyOrder.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Open WhatsApp &amp; Send Order
              </a>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(readyOrder.message);
                    showToast('Order message copied.', 'success');
                  }}
                  className="py-2.5 border border-[#111111] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#F4F0E8] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Message
                </button>
                <button
                  type="button"
                  onClick={closeQuickWhatsAppOrder}
                  className="py-2.5 border border-[#D8D1C5] text-xs text-[#5C564E] hover:border-[#111111] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Colour */}
              {product.colors.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#111111] mb-2">
                    Colour: <span className="font-normal text-[#5C564E]">{activeColorName}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => {
                          setSelectedColor(c.name);
                          setQuantity(1);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs cursor-pointer ${
                          activeColorName === c.name
                            ? 'border-[#111111] bg-[#FAF8F4] font-medium'
                            : 'border-[#E6E0D6] text-[#5C564E] hover:border-[#111111]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/15"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-[#111111]">
                    Size: <span className="font-normal text-[#5C564E]">{selectedSize}</span>
                  </p>
                  <span
                    className={`text-[11px] font-medium tabular-nums ${
                      stockForSelection === 0
                        ? 'text-red-700'
                        : stockForSelection <= 3
                        ? 'text-[#C86D1F]'
                        : 'text-emerald-700'
                    }`}
                  >
                    {stockForSelection === 0 ? 'Out of stock' : `${stockForSelection} available`}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {product.sizes.map((sz) => {
                    const szStock = getStockFor(product, activeColorName, sz);
                    const disabled = szStock === 0 || product.isSoldOut;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          setSelectedSize(sz);
                          setQuantity(1);
                        }}
                        className={`py-2 border text-xs font-medium cursor-pointer transition-colors ${
                          selectedSize === sz
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : disabled
                            ? 'bg-[#F4F0E8] text-[#A8A095] border-[#E6E0D6] line-through'
                            : 'bg-white border-[#D8D1C5] hover:border-[#111111]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-medium text-[#111111]">Quantity</span>
                <div className="inline-flex items-center border border-[#D8D1C5] bg-[#FAF8F4]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 flex items-center justify-center hover:bg-[#EAE3D5] cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-xs font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, stockForSelection), q + 1))
                    }
                    className="w-9 h-9 flex items-center justify-center hover:bg-[#EAE3D5] cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Customer Details — No account required */}
              <div className="border-t border-[#E6E0D6] pt-4 space-y-3">
                <p className="text-xs font-semibold text-[#111111]">
                  Your Delivery Details (No account needed)
                </p>
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3.5 py-2.5 text-xs border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Mobile Number"
                    className="w-full px-3.5 py-2.5 text-xs border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
                  />
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder={phone || 'WhatsApp Number (if different)'}
                    className="w-full px-3.5 py-2.5 text-xs border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Full Delivery Address (House no., Street, Landmark)"
                  className="w-full px-3.5 py-2.5 text-xs border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="w-full px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
                  />
                  <input
                    required
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    className="w-full px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
                  />
                  <input
                    required
                    type="text"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="PIN"
                    className="w-full px-3 py-2 text-xs border border-[#D8D1C5] bg-[#FAF8F4] outline-none focus:border-[#111111]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-sm font-semibold text-[#111111] pt-2 border-t border-[#E6E0D6]">
                <span>Total Price</span>
                <span className="tabular-nums">{formatINR(totalAmount)}</span>
              </div>

              <button
                type="submit"
                disabled={busy || stockForSelection === 0 || product.isSoldOut}
                className="w-full py-3.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#C86D1F] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                {stockForSelection === 0 || product.isSoldOut
                  ? 'Out of Stock'
                  : busy
                  ? 'Opening WhatsApp...'
                  : `Order on WhatsApp · ${formatINR(totalAmount)}`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
