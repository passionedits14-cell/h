import React, { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Clock, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import {
  STORE_ADDRESS_FULL,
  STORE_OPENING_HOURS,
  STORE_WHATSAPP_DIGITS,
  STORE_WHATSAPP_DISPLAY,
} from '../data/seedCatalog';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const DIRECTIONS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  STORE_ADDRESS_FULL
)}`;

interface ResolvedStorePlace {
  lat: number;
  lng: number;
  displayName: string;
  formattedAddress: string;
}

function StoreMapInner() {
  const placesLib = useMapsLibrary('places');
  const [place, setPlace] = useState<ResolvedStorePlace | null>(null);
  const [infoOpen, setInfoOpen] = useState(true);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (!placesLib || fetchedRef.current) return;
    fetchedRef.current = true;
    let cancelled = false;

    const queryText = 'MHJX+3WV Kamalanagar Anantapur Andhra Pradesh 515001';
    placesLib.Place.searchByText({
      textQuery: queryText,
      fields: ['location', 'displayName', 'formattedAddress'],
      maxResultCount: 1,
      language: 'en',
      region: 'IN',
    })
      .then((res: { places?: Array<{ location?: { lat: () => number; lng: () => number }; displayName?: string | null; formattedAddress?: string | null }> }) => {
        if (cancelled) return;
        const first = res.places?.[0];
        if (first?.location) {
          setPlace({
            lat: first.location.lat(),
            lng: first.location.lng(),
            displayName: first.displayName || 'Vastra Cloth Store',
            formattedAddress: first.formattedAddress || STORE_ADDRESS_FULL,
          });
        } else {
          setLookupError('Location pin unavailable; use Get Directions for turn-by-turn routing.');
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setLookupError('Interactive pin lookup unavailable right now. Use Get Directions below.');
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib]);

  if (!place) {
    return (
      <div className="w-full h-[380px] md:h-[440px] bg-[#F4F0E8] border border-[#E6E0D6] flex flex-col items-center justify-center p-8 text-center">
        <MapPin className="w-9 h-9 text-[#C86D1F] mb-3" />
        <p className="font-display text-2xl font-semibold text-[#111111] mb-2">
          Vastra Cloth Store, Kamalanagar
        </p>
        <p className="text-sm text-[#5C564E] max-w-md mb-5 leading-relaxed">
          {lookupError || STORE_ADDRESS_FULL}
        </p>
        <a
          href={DIRECTIONS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors"
        >
          <Navigation className="w-3.5 h-3.5" />
          Open in Google Maps
        </a>
      </div>
    );
  }

  return (
    <div className="w-full h-[380px] md:h-[440px] border border-[#E6E0D6] overflow-hidden">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        defaultCenter={{ lat: place.lat, lng: place.lng }}
        defaultZoom={16}
        gestureHandling="cooperative"
        className="w-full h-full"
      >
        <AdvancedMarker
          position={{ lat: place.lat, lng: place.lng }}
          onClick={() => setInfoOpen(true)}
          title="Vastra Cloth Store"
        >
          <div className="px-3 py-1.5 bg-[#111111] text-white text-xs font-semibold shadow-lg border-2 border-[#E3A018]">
            Vastra
          </div>
        </AdvancedMarker>

        {infoOpen && (
          <InfoWindow
            position={{ lat: place.lat, lng: place.lng }}
            onCloseClick={() => setInfoOpen(false)}
          >
            <div className="text-[#111111] max-w-[240px] p-1">
              <p className="font-semibold text-sm mb-1">Vastra Cloth Store</p>
              <p className="text-xs text-[#5C564E] leading-relaxed mb-2">
                {STORE_ADDRESS_FULL}
              </p>
              <a
                href={DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-[#C86D1F] underline"
              >
                Get Directions
              </a>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

export function StoreMapSection() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
      <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-[#E6E0D6] p-8">
        <div>
          <p className="text-xs text-[#C86D1F] font-medium mb-2">Flagship Showroom</p>
          <h3 className="font-display text-3xl md:text-4xl font-semibold text-[#111111] mb-4">
            Visit Vastra in Anantapur
          </h3>
          <p className="text-sm text-[#5C564E] leading-relaxed mb-6">
            Experience fabrics, try sizes S to XXL, or pick up your online and WhatsApp orders
            directly at our Kamalanagar store.
          </p>

          <div className="space-y-4 border-t border-[#E6E0D6] pt-6 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#C86D1F] mt-0.5 shrink-0" />
              <span className="text-[#111111] leading-relaxed">{STORE_ADDRESS_FULL}</span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-[#C86D1F] shrink-0" />
              <span className="text-[#111111]">Open daily · {STORE_OPENING_HOURS}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-[#C86D1F] shrink-0" />
              <a
                href={`tel:${STORE_WHATSAPP_DIGITS}`}
                className="text-[#111111] hover:text-[#C86D1F] transition-colors tabular-nums"
              >
                {STORE_WHATSAPP_DISPLAY}
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mt-8">
          <a
            href={DIRECTIONS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5" />
            Get Directions
          </a>
          <a
            href={`https://wa.me/${STORE_WHATSAPP_DIGITS}?text=${encodeURIComponent(
              'Hello Vastra Cloth Store, I would like to visit / check product availability.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 border border-[#111111] text-[#111111] text-xs font-medium hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp Store
          </a>
        </div>
      </div>

      <div className="lg:col-span-7">
        {MAPS_API_KEY ? (
          <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
            <StoreMapInner />
          </APIProvider>
        ) : (
          <div className="w-full h-[380px] md:h-[440px] bg-[#F4F0E8] border border-[#E6E0D6] flex flex-col items-center justify-center p-8 text-center">
            <MapPin className="w-9 h-9 text-[#C86D1F] mb-3" />
            <p className="font-display text-2xl font-semibold text-[#111111] mb-2">
              Kamalanagar, Anantapur
            </p>
            <p className="text-sm text-[#5C564E] max-w-md mb-5">{STORE_ADDRESS_FULL}</p>
            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] text-white text-xs font-medium hover:bg-[#C86D1F] transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              Get Directions
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
