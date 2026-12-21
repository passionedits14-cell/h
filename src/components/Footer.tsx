import React from 'react';
import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  STORE_ADDRESS_FULL,
  STORE_OPENING_HOURS,
  STORE_WHATSAPP_DIGITS,
  STORE_WHATSAPP_DISPLAY,
} from '../data/seedCatalog';

export function Footer() {
  const { navigate, setLeadModalOpen } = useStore();

  return (
    <footer className="bg-[#111111] text-[#FAF8F4] border-t border-[#262626]">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <p className="font-display text-3xl font-semibold mb-3">Vastra</p>
          <p className="text-xs text-[#BDB7AC] leading-relaxed max-w-xs mb-4">
            Contemporary fashion, everyday essentials, and festive wear curated for Kamalanagar,
            Anantapur. Transparent pricing in Indian Rupees (₹) with live store stock.
          </p>
          <button
            onClick={() => setLeadModalOpen(true)}
            className="text-xs text-[#E3A018] hover:underline cursor-pointer"
          >
            Join WhatsApp Festival Updates
          </button>
        </div>

        <div>
          <p className="text-xs font-semibold text-white mb-4">Shop Collections</p>
          <ul className="space-y-2 text-xs text-[#BDB7AC]">
            {[
              ['Shirts', 'shirts'],
              ['T-Shirts', 't-shirts'],
              ['Jeans', 'jeans'],
              ['Trousers', 'trousers'],
              ['Traditional Wear', 'traditional-wear'],
              ['Jackets & Outerwear', 'jackets'],
            ].map(([label, id]) => (
              <li key={id}>
                <button
                  onClick={() => navigate('shop', { categoryId: id, subcategoryId: 'all' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold text-white mb-4">Customer Care</p>
          <ul className="space-y-2 text-xs text-[#BDB7AC]">
            <li>
              <button onClick={() => navigate('offers')} className="hover:text-white cursor-pointer">
                Seasonal Offers &amp; Coupons
              </button>
            </li>
            <li>
              <button onClick={() => navigate('account')} className="hover:text-white cursor-pointer">
                My Account &amp; Rewards
              </button>
            </li>
            <li>
              <button onClick={() => navigate('orders')} className="hover:text-white cursor-pointer">
                Track My Orders
              </button>
            </li>
            <li>
              <button onClick={() => navigate('about')} className="hover:text-white cursor-pointer">
                About Vastra Cloth Store
              </button>
            </li>
            <li>
              <button onClick={() => navigate('contact')} className="hover:text-white cursor-pointer">
                Store Map &amp; Contact
              </button>
            </li>
            <li>
              <button
                onClick={() => navigate('admin')}
                className="text-[#E3A018] hover:text-white cursor-pointer"
              >
                Owner Admin Dashboard
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold text-white mb-4">Showroom Details</p>
          <div className="space-y-3 text-xs text-[#BDB7AC] leading-relaxed">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-3.5 h-3.5 text-[#E3A018] mt-0.5 shrink-0" />
              <span>{STORE_ADDRESS_FULL}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-3.5 h-3.5 text-[#E3A018] shrink-0" />
              <span>Open daily · {STORE_OPENING_HOURS}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-3.5 h-3.5 text-[#E3A018] shrink-0" />
              <a href={`tel:${STORE_WHATSAPP_DIGITS}`} className="hover:text-white tabular-nums">
                {STORE_WHATSAPP_DISPLAY}
              </a>
            </div>
            <a
              href={`https://wa.me/${STORE_WHATSAPP_DIGITS}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-2 px-4 py-2 border border-[#E3A018]/60 text-[#E3A018] hover:bg-[#E3A018] hover:text-[#111111] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-[#262626]">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#8E867B]">
          <p>© {new Date().getFullYear()} Vastra Cloth Store, Kamalanagar, Anantapur.</p>
          <p>Demo inventory photos shown until verified by the store owner.</p>
        </div>
      </div>
    </footer>
  );
}
