import React, { useState } from 'react';
import { Shirt } from 'lucide-react';
import type { GarmentIllustrationType, ProductRecord } from '../types';
import { sanitizeImageUrl } from '../lib/format';

interface GarmentVisualProps {
  src?: string;
  alt: string;
  colorHex?: string;
  illustrationType?: GarmentIllustrationType;
  pattern?: ProductRecord['pattern'];
  className?: string;
  imgClassName?: string;
}

export function GarmentVisual({
  src,
  alt,
  colorHex,
  className = '',
  imgClassName = 'object-cover object-top',
}: GarmentVisualProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeImageUrl(src || '');

  if (!safeSrc || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-[#F4F0E8] text-[#5C564E] overflow-hidden ${className}`}
        style={colorHex ? { backgroundImage: `linear-gradient(145deg, #F4F0E8 0%, ${colorHex}26 100%)` } : undefined}
        role="img"
        aria-label={alt}
      >
        <Shirt className="w-10 h-10 stroke-[1.25] opacity-60 mb-2" />
        <span className="text-[11px] px-4 text-center line-clamp-2 opacity-75">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`relative bg-[#F4F0E8] overflow-hidden ${className}`}>
      <img
        src={safeSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        loading="lazy"
        className={`w-full h-full transition-transform duration-500 ease-out ${imgClassName}`}
      />
      {colorHex && (
        <span
          className="absolute bottom-2.5 right-2.5 w-3.5 h-3.5 rounded-full border border-white/80 shadow-sm"
          style={{ backgroundColor: colorHex }}
          title="Selected colour preview"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
