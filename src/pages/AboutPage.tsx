import React from 'react';
import { STUDIO_IMAGES, STORE_ADDRESS_FULL, STORE_OPENING_HOURS } from '../data/seedCatalog';
import { useStore } from '../context/StoreContext';

export function AboutPage() {
  const { navigate } = useStore();
  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-12 md:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6">
          <p className="text-xs text-[#C86D1F] font-medium mb-2">Our Story</p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#111111] mb-6">
            Contemporary Apparel Rooted in Anantapur
          </h1>
          <div className="space-y-4 text-sm text-[#5C564E] leading-relaxed">
            <p>
              Vastra Cloth Store brings minimal, well-tailored everyday clothing and festive Indian
              wear together under one roof in Kamalanagar, Anantapur.
            </p>
            <p>
              From crisp windowpane check shirts and 260 GSM oversized tees to selvedge denim,
              structured trousers, utility overshirts, and raw silk festive kurtas, every piece is
              selected for breathable comfort and honest pricing in Indian Rupees (₹).
            </p>
            <p>
              Shop seamlessly online with live per-size inventory, instant WhatsApp ordering with
              product photos and no account required, or visit us in person daily from{' '}
              <span className="text-[#111111] font-medium">{STORE_OPENING_HOURS}</span>.
            </p>
            <p className="text-xs text-[#8E867B] pt-2">{STORE_ADDRESS_FULL}</p>
          </div>
          <div className="mt-8 flex gap-3">
            <button
              onClick={() => navigate('shop', { categoryId: 'all', subcategoryId: 'all' })}
              className="px-6 py-3 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors cursor-pointer"
            >
              Explore Collection
            </button>
            <button
              onClick={() => navigate('contact')}
              className="px-6 py-3 border border-[#111111] text-xs font-medium hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
            >
              Visit Store
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 aspect-[4/3] overflow-hidden bg-[#F4F0E8]">
          <img
            src={STUDIO_IMAGES.hero}
            alt="Vastra Cloth Store editorial"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}
