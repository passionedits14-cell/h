import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Star } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { StoreMapSection } from '../components/StoreMapSection';
import { useStore } from '../context/StoreContext';
import { GarmentVisual } from '../components/GarmentVisual';

export function HomePage() {
  const { navigate, banners, categories, products, reviews, coupons } = useStore();
  const [showcaseTab, setShowcaseTab] = useState<'new' | 'trending' | 'best'>('new');

  const activeHero = banners.find((b) => b.active) || banners[0];
  const primaryCats = useMemo(
    () => categories.filter((c) => !c.isVirtual).slice(0, 6),
    [categories]
  );

  const showcasedProducts = useMemo(() => {
    const filtered =
      showcaseTab === 'new'
        ? products.filter((p) => p.isNewArrival)
        : showcaseTab === 'trending'
        ? products.filter((p) => p.isTrending)
        : products.filter((p) => p.isBestSeller);
    return filtered.slice(0, 8);
  }, [products, showcaseTab]);

  const offerProducts = useMemo(
    () => products.filter((p) => p.discountPercent >= 25).slice(0, 4),
    [products]
  );

  const activeCoupon = coupons.find((c) => c.active);

  return (
    <div className="bg-[#FAF8F4]">
      {/* Hero Campaign Banner */}
      <section className="relative w-full h-[540px] md:h-[640px] lg:h-[700px] overflow-hidden bg-[#EAE3D5]">
        <img
          src={activeHero?.imageUrl}
          alt={activeHero?.title || 'Vastra Cloth Store Campaign'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#111111]/72 via-[#111111]/36 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute inset-0 max-w-[1440px] mx-auto px-5 md:px-10 flex items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl text-white"
          >
            <p className="text-xs font-medium tracking-wide text-[#E3A018] mb-3">
              Kamalanagar, Anantapur · New Season
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[64px] font-semibold leading-[1.06] mb-5 [text-wrap:balance]">
              {activeHero?.title || 'Tailored for Everyday India'}
            </h1>
            <p className="text-sm md:text-base text-white/88 leading-relaxed mb-8 max-w-md">
              {activeHero?.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => navigate('shop', { categoryId: 'all', subcategoryId: 'all' })}
                className="px-7 py-3.5 bg-white text-[#111111] text-xs font-semibold hover:bg-[#E3A018] hover:text-[#111111] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                {activeHero?.ctaLabel || 'Explore Collection'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => navigate('categories')}
                className="px-5 py-3.5 text-white text-xs font-medium border border-white/50 hover:bg-white/10 transition-colors cursor-pointer"
              >
                Browse Categories
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="max-w-[1440px] mx-auto px-5 md:px-10 py-16 md:py-20">
        <div className="flex items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs text-[#C86D1F] font-medium mb-1">Curated Wardrobe</p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#111111]">
              Shop by Category
            </h2>
          </div>
          <button
            onClick={() => navigate('categories')}
            className="text-xs font-medium text-[#111111] border-b border-[#111111] pb-0.5 hover:text-[#C86D1F] hover:border-[#C86D1F] transition-colors whitespace-nowrap cursor-pointer"
          >
            All 11 Categories
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-5">
          {primaryCats.map((cat) => (
            <button
              key={cat.id}
              onClick={() => navigate('shop', { categoryId: cat.id, subcategoryId: 'all' })}
              className="group text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C86D1F]"
            >
              <div className="aspect-[3/4] w-full overflow-hidden bg-[#F4F0E8] mb-3">
                <GarmentVisual
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="w-full h-full"
                  imgClassName="object-cover object-top group-hover:scale-[1.04] transition-transform duration-500 ease-out"
                />
              </div>
              <p className="text-sm font-medium text-[#111111] group-hover:text-[#C86D1F] transition-colors">
                {cat.name}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* New Arrivals / Trending / Best Sellers Switcher */}
      <section className="max-w-[1440px] mx-auto px-5 md:px-10 py-14 border-t border-[#E6E0D6]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
          <div>
            <p className="text-xs text-[#C86D1F] font-medium mb-1">Seasonal Selection</p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#111111]">
              {showcaseTab === 'new'
                ? 'New Arrivals'
                : showcaseTab === 'trending'
                ? 'Trending Now'
                : 'Best Sellers'}
            </h2>
          </div>

          <div className="inline-flex items-center p-1 bg-[#F4F0E8] border border-[#E6E0D6] self-start sm:self-auto">
            {(
              [
                ['new', 'New Arrivals'],
                ['trending', 'Trending'],
                ['best', 'Best Sellers'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setShowcaseTab(key)}
                className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  showcaseTab === key
                    ? 'bg-[#111111] text-white'
                    : 'text-[#5C564E] hover:text-[#111111]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-7">
          {showcasedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <button
            onClick={() =>
              navigate('shop', {
                categoryId: showcaseTab === 'new' ? 'new-arrivals' : 'all',
                subcategoryId: 'all',
              })
            }
            className="px-8 py-3 border border-[#111111] text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
          >
            View Complete Catalog ({products.length} Styles)
          </button>
        </div>
      </section>

      {/* Special Offers Band */}
      <section className="bg-white border-y border-[#E6E0D6] py-16 md:py-20">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs text-[#C86D1F] font-medium mb-1">
                Special Offers {activeCoupon ? `· Code ${activeCoupon.code}` : ''}
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#111111]">
                Up to 30% Off Selected Essentials
              </h2>
            </div>
            <button
              onClick={() => navigate('offers')}
              className="text-xs font-medium text-[#111111] border-b border-[#111111] pb-0.5 hover:text-[#C86D1F] hover:border-[#C86D1F] transition-colors self-start md:self-auto cursor-pointer"
            >
              See All Offers &amp; Coupons
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 md:gap-7">
            {offerProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="max-w-[1440px] mx-auto px-5 md:px-10 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs text-[#C86D1F] font-medium mb-1">Customer Impressions</p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#111111]">
              Voices from Anantapur
            </h2>
          </div>
          <p className="text-[11px] text-[#8E867B]">Includes sample reviews until verified</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.slice(0, 3).map((rev) => (
            <div key={rev.id} className="bg-white border border-[#E6E0D6] p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-0.5 text-[#E3A018] mb-4">
                  {Array.from({ length: Math.min(5, Math.max(1, rev.rating)) }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-[#E3A018]" />
                  ))}
                </div>
                <p className="text-sm text-[#111111] leading-relaxed mb-5">“{rev.comment}”</p>
              </div>
              <div className="flex items-center justify-between text-xs text-[#5C564E] border-t border-[#E6E0D6] pt-3.5">
                <span className="font-medium text-[#111111]">{rev.authorName}</span>
                <span>{rev.verified ? 'Verified Buyer' : 'Sample Review'}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Store Location & Embedded Google Map */}
      <section className="max-w-[1440px] mx-auto px-5 md:px-10 pb-20">
        <StoreMapSection />
      </section>
    </div>
  );
}
