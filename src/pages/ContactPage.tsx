import React from 'react';
import { StoreMapSection } from '../components/StoreMapSection';

export function ContactPage() {
  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-12 md:py-16">
      <div className="mb-10 pb-6 border-b border-[#E6E0D6]">
        <p className="text-xs text-[#C86D1F] font-medium mb-1">Showroom &amp; Support</p>
        <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#111111]">
          Contact Vastra Cloth Store
        </h1>
      </div>
      <StoreMapSection />
    </div>
  );
}
