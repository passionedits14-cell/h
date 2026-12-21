import React from 'react';
import { ArrowRight } from 'lucide-react';
import { GarmentVisual } from '../components/GarmentVisual';
import { useStore } from '../context/StoreContext';

export function CategoriesPage() {
  const { categories, subcategories, products, navigate } = useStore();

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-12 md:py-16">
      <div className="mb-12 border-b border-[#E6E0D6] pb-6">
        <p className="text-xs text-[#C86D1F] font-medium mb-1">Complete Directory</p>
        <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#111111] mb-2">
          All Categories &amp; Subcategories
        </h1>
        <p className="text-sm text-[#5C564E] max-w-2xl">
          Explore all 11 Vastra collections and browse directly into every subcategory with live
          size availability from S to XXL.
        </p>
      </div>

      <div className="space-y-14">
        {categories.map((cat) => {
          const subs = subcategories.filter((s) => s.categoryId === cat.id);
          const count =
            cat.id === 'new-arrivals'
              ? products.filter((p) => p.isNewArrival).length
              : cat.id === 'offers'
              ? products.filter((p) => p.discountPercent >= 20).length
              : products.filter((p) => p.categoryId === cat.id).length;

          return (
            <section
              key={cat.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-[#E6E0D6]"
            >
              <div className="lg:col-span-4">
                <button
                  onClick={() => navigate('shop', { categoryId: cat.id, subcategoryId: 'all' })}
                  className="group block w-full text-left cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F4F0E8] mb-3">
                    <GarmentVisual
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="w-full h-full"
                      imgClassName="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </div>
                </button>
              </div>

              <div className="lg:col-span-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between gap-4 mb-2">
                    <h2 className="font-display text-3xl font-semibold text-[#111111]">
                      {cat.name}
                    </h2>
                    <span className="text-xs text-[#5C564E] tabular-nums">{count} styles</span>
                  </div>
                  <p className="text-sm text-[#5C564E] mb-6 max-w-xl leading-relaxed">
                    {cat.description}
                  </p>

                  {subs.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-6">
                      {subs.map((sub) => {
                        const subCount = products.filter((p) => p.subcategoryId === sub.id).length;
                        return (
                          <button
                            key={sub.id}
                            onClick={() =>
                              navigate('shop', { categoryId: cat.id, subcategoryId: sub.id })
                            }
                            className="flex items-center justify-between px-3.5 py-2.5 bg-white border border-[#E6E0D6] hover:border-[#111111] text-left transition-colors cursor-pointer"
                          >
                            <span className="text-xs font-medium text-[#111111] truncate">
                              {sub.name}
                            </span>
                            <span className="text-[11px] text-[#8E867B] tabular-nums ml-2 shrink-0">
                              {subCount}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <button
                    onClick={() => navigate('shop', { categoryId: cat.id, subcategoryId: 'all' })}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#111111] hover:text-[#C86D1F] transition-colors cursor-pointer"
                  >
                    Shop all {cat.name}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
