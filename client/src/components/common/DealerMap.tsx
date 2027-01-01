import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useMap,
} from '@vis.gl/react-google-maps';
import { DealerListing } from '../../types';
import { MapPin, Navigation, LocateFixed, Star, BadgeCheck, ExternalLink } from 'lucide-react';

interface DealerMapProps {
  centerLat: number;
  centerLng: number;
  locationLabel?: string;
  dealers: DealerListing[];
  selectedDealerId?: string | null;
  onSelectDealer?: (dealer: DealerListing) => void;
  onUseMyLocation?: () => void;
  locating?: boolean;
  height?: string;
}

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

const formatDirectionUrl = (originLat: number, originLng: number, destLat: number, destLng: number) =>
  `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${destLat},${destLng}`;

const GoogleBoundsFitter: React.FC<{
  centerLat: number;
  centerLng: number;
  dealers: DealerListing[];
}> = ({ centerLat, centerLng, dealers }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || typeof google === 'undefined') return;
    if (dealers.length === 0) {
      map.panTo({ lat: centerLat, lng: centerLng });
      map.setZoom(13);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    bounds.extend({ lat: centerLat, lng: centerLng });
    dealers.forEach((d) => bounds.extend({ lat: d.latitude, lng: d.longitude }));
    map.fitBounds(bounds, 52);
  }, [map, centerLat, centerLng, dealers]);

  return null;
};

const GoogleDealerMap: React.FC<DealerMapProps> = ({
  centerLat,
  centerLng,
  locationLabel = 'Your Location',
  dealers,
  selectedDealerId,
  onSelectDealer,
  onUseMyLocation,
  locating,
  height = '380px',
}) => {
  const [infoDealer, setInfoDealer] = useState<DealerListing | null>(null);

  useEffect(() => {
    if (!selectedDealerId) return;
    const found = dealers.find((d) => d.id === selectedDealerId);
    if (found) setInfoDealer(found);
  }, [selectedDealerId, dealers]);

  return (
    <div className="relative rounded-md overflow-hidden border border-[#E0E8E1] bg-[#E4F0E9]" style={{ height }}>
      <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="en" region="IN">
        <GoogleMap
          defaultCenter={{ lat: centerLat, lng: centerLng }}
          defaultZoom={13}
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_git_agentskills_v1']}
          gestureHandling="cooperative"
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
          className="w-full h-full"
        >
          <GoogleBoundsFitter centerLat={centerLat} centerLng={centerLng} dealers={dealers} />

          {/* Customer location marker */}
          <AdvancedMarker position={{ lat: centerLat, lng: centerLng }} title={locationLabel}>
            <div className="flex flex-col items-center">
              <div className="px-2 py-0.5 rounded-full bg-[#14452F] text-[#E4F0E9] text-[10px] font-bold shadow border border-white">
                YOU
              </div>
              <div className="w-3.5 h-3.5 rounded-full bg-[#227A4E] border-2 border-white shadow -mt-0.5" />
            </div>
          </AdvancedMarker>

          {/* Nearby household dealer markers */}
          {dealers.map((dealer) => {
            const isSelected = dealer.id === selectedDealerId || dealer.id === infoDealer?.id;
            const isBest = dealer.isBestPrice;
            return (
              <AdvancedMarker
                key={dealer.id}
                position={{ lat: dealer.latitude, lng: dealer.longitude }}
                title={dealer.businessName}
                onClick={() => {
                  setInfoDealer(dealer);
                  onSelectDealer?.(dealer);
                }}
              >
                <div
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold shadow-md border transition-transform cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#14452F] text-[#E4F0E9] border-[#E4F0E9] scale-110'
                      : isBest
                      ? 'bg-[#E4F0E9] text-[#1E2421] border-[#14452F]'
                      : 'bg-white text-[#1E2421] border-[#227A4E]'
                  }`}
                >
                  {dealer.estimatedTotal !== null ? `₹${Math.round(dealer.estimatedTotal)}` : `${dealer.distanceKm} km`}
                </div>
              </AdvancedMarker>
            );
          })}

          {infoDealer && (
            <InfoWindow
              position={{ lat: infoDealer.latitude, lng: infoDealer.longitude }}
              onCloseClick={() => setInfoDealer(null)}
            >
              <div className="min-w-[200px] p-1 font-sans text-[#1E2421]">
                <div className="flex items-center gap-1.5 font-bold text-sm text-[#1E2421]">
                  <span>{infoDealer.businessName}</span>
                  {infoDealer.isVerified && <BadgeCheck className="w-3.5 h-3.5 text-[#227A4E] shrink-0" />}
                </div>
                <p className="text-xs text-[#5A635E] mt-0.5">
                  {infoDealer.area} · {infoDealer.distanceKm} km away
                </p>
                <div className="flex items-center gap-2 mt-1.5 text-xs">
                  {infoDealer.avgRating !== null ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#1E2421]">
                      <Star className="w-3 h-3 fill-[#D99B26] text-[#D99B26]" />
                      {infoDealer.avgRating.toFixed(1)}
                    </span>
                  ) : (
                    <span className="text-[#5A635E]">New dealer</span>
                  )}
                  <span className="text-[#5A635E]">•</span>
                  <span className="font-medium text-[#227A4E]">~{infoDealer.estimatedArrivalMinutes} min ETA</span>
                </div>
                {infoDealer.estimatedTotal !== null && (
                  <p className="mt-1.5 text-xs font-bold text-[#1E2421]">
                    Est. total: ₹{infoDealer.estimatedTotal.toFixed(0)}
                  </p>
                )}
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectDealer?.(infoDealer)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#14452F] text-white text-xs font-semibold"
                  >
                    Select
                  </button>
                  <a
                    href={formatDirectionUrl(centerLat, centerLng, infoDealer.latitude, infoDealer.longitude)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#E0E8E1] text-xs font-semibold text-[#1E2421]"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Route
                  </a>
                </div>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </APIProvider>

      {onUseMyLocation && (
        <button
          type="button"
          onClick={onUseMyLocation}
          disabled={locating}
          className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white text-[#1E2421] border border-[#E0E8E1] shadow-md text-xs font-semibold hover:bg-[#F8FAF7] disabled:opacity-60"
        >
          <LocateFixed className="w-3.5 h-3.5 text-[#227A4E]" />
          {locating ? 'Detecting GPS...' : 'Use my location'}
        </button>
      )}
      <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 border border-[#E0E8E1] text-[11px] font-semibold text-[#1E2421] shadow-sm">
        <MapPin className="w-3 h-3 text-[#227A4E]" />
        {locationLabel}
      </div>
    </div>
  );
};

const LeafletDealerMap: React.FC<DealerMapProps> = ({
  centerLat,
  centerLng,
  locationLabel = 'Your Location',
  dealers,
  selectedDealerId,
  onSelectDealer,
  onUseMyLocation,
  locating,
  height = '380px',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: 13,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const userIcon = L.divIcon({
      className: 'kudha-user-pin',
      html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="background:#1E2421;color:#E4F0E9;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;border:1.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.2);">YOU</div>
        <div style="width:12px;height:12px;border-radius:999px;background:#227A4E;border:2px solid #fff;margin-top:-2px;box-shadow:0 1px 4px rgba(0,0,0,0.25);"></div>
      </div>`,
      iconSize: [0, 0],
    });

    L.marker([centerLat, centerLng], { icon: userIcon })
      .bindPopup(`<div style="font-family:Inter,sans-serif;padding:4px 6px;"><strong style="color:#1E2421;">${locationLabel}</strong></div>`)
      .addTo(group);

    const boundsPoints: [number, number][] = [[centerLat, centerLng]];

    dealers.forEach((dealer) => {
      boundsPoints.push([dealer.latitude, dealer.longitude]);
      const isSelected = dealer.id === selectedDealerId;
      const isBest = dealer.isBestPrice;
      const bg = isSelected ? '#1E2421' : isBest ? '#E4F0E9' : '#FFFFFF';
      const fg = isSelected ? '#E4F0E9' : '#1E2421';
      const border = isSelected ? '#E4F0E9' : isBest ? '#1E2421' : '#227A4E';
      const label =
        dealer.estimatedTotal !== null
          ? `₹${Math.round(dealer.estimatedTotal)}`
          : `${dealer.distanceKm} km`;

      const dealerIcon = L.divIcon({
        className: 'kudha-dealer-pin',
        html: `<div style="transform:translate(-50%,-50%);background:${bg};color:${fg};border:2px solid ${border};font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;white-space:nowrap;box-shadow:0 2px 8px rgba(18,61,50,0.18);cursor:pointer;">${label}</div>`,
        iconSize: [0, 0],
      });

      const marker = L.marker([dealer.latitude, dealer.longitude], { icon: dealerIcon });
      const ratingStr = dealer.avgRating !== null ? `★ ${dealer.avgRating.toFixed(1)}` : 'New';
      const demoTag = dealer.isDemo ? '<span style="font-size:10px;background:#E4F0E9;color:#1E2421;padding:1px 5px;border-radius:4px;margin-left:4px;">Demo</span>' : '';
      const dirUrl = formatDirectionUrl(centerLat, centerLng, dealer.latitude, dealer.longitude);

      marker.bindPopup(
        `<div style="font-family:Inter,sans-serif;min-width:190px;padding:6px 8px;color:#1E2421;">
          <div style="font-weight:700;font-size:13px;color:#1E2421;">${dealer.businessName}${demoTag}</div>
          <div style="font-size:11px;color:#5A635E;margin-top:2px;">${dealer.area} · ${dealer.distanceKm} km · ${ratingStr}</div>
          <div style="font-size:11px;color:#227A4E;font-weight:600;margin-top:2px;">ETA ~${dealer.estimatedArrivalMinutes} min</div>
          ${
            dealer.estimatedTotal !== null
              ? `<div style="font-size:12px;font-weight:700;color:#1E2421;margin-top:4px;">Est. total: ₹${dealer.estimatedTotal.toFixed(0)}</div>`
              : ''
          }
          <a href="${dirUrl}" target="_blank" rel="noreferrer" style="display:inline-block;margin-top:6px;font-size:11px;font-weight:600;color:#1E2421;text-decoration:underline;">Open directions ↗</a>
        </div>`
      );

      marker.on('click', () => {
        onSelectDealer?.(dealer);
      });

      marker.addTo(group);
    });

    if (boundsPoints.length > 1) {
      map.fitBounds(boundsPoints, { padding: [44, 44], maxZoom: 14 });
    } else {
      map.setView([centerLat, centerLng], 13);
    }
  }, [centerLat, centerLng, locationLabel, dealers, selectedDealerId]);

  return (
    <div className="relative rounded-md overflow-hidden border border-[#E0E8E1] bg-[#E4F0E9]" style={{ height }}>
      <div ref={containerRef} className="w-full h-full z-0" />

      {onUseMyLocation && (
        <button
          type="button"
          onClick={onUseMyLocation}
          disabled={locating}
          className="absolute bottom-3 left-3 z-[400] inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white text-[#1E2421] border border-[#E0E8E1] shadow-md text-xs font-semibold hover:bg-[#F8FAF7] disabled:opacity-60"
        >
          <LocateFixed className="w-3.5 h-3.5 text-[#227A4E]" />
          {locating ? 'Detecting GPS...' : 'Use my location'}
        </button>
      )}

      <div className="absolute top-3 left-3 z-[400] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 border border-[#E0E8E1] text-[11px] font-semibold text-[#1E2421] shadow-sm">
        <Navigation className="w-3 h-3 text-[#227A4E]" />
        <span>{locationLabel}</span>
      </div>

      <div className="absolute top-3 right-3 z-[400] hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#14452F]/95 text-[#F8FAF7] text-[10px] font-medium shadow-sm">
        <span>OpenStreetMap preview</span>
      </div>
    </div>
  );
};

export const DealerMap: React.FC<DealerMapProps> = (props) => {
  const hasGoogleKey = useMemo(() => Boolean(GOOGLE_MAPS_API_KEY), []);
  if (hasGoogleKey) {
    return <GoogleDealerMap {...props} />;
  }
  return <LeafletDealerMap {...props} />;
};

export default DealerMap;
