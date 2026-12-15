'use client';

import React, { useEffect, useRef, useState } from 'react';
import type * as Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Plus, Minus, LocateFixed, Navigation, ArrowUpRight, RotateCw } from 'lucide-react';
import { BUSINESS_INFO } from '../data/barbershopData';
import { useTheme } from '../hooks/useActivity';

// Pin coordinates from the supplied Google Maps place listing.
const SALON_COORDS: [number, number] = [22.2842631, 70.7610153];
const DEFAULT_ZOOM = 16;

const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

async function loadLeafletWithRetry(attempts = 3): Promise<typeof Leaflet> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const mod = await import('leaflet');
      return (mod.default ?? mod) as typeof Leaflet;
    } catch (err) {
      lastError = err;
      if (i < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (i + 1)));
      }
    }
  }
  throw lastError;
}

export const NitaSalonMap: React.FC = () => {
  const theme = useTheme();
  const isLight = theme === 'light';

  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const tileLayerRef = useRef<Leaflet.TileLayer | null>(null);
  const [zoomLevel, setZoomLevel] = useState(DEFAULT_ZOOM);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [mapStatus, setMapStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [retryCount, setRetryCount] = useState(0);

  // Trigger Leaflet load only once the Visit & Book section approaches the viewport
  // so it never competes with initial page hydration or the 3D entrance animation.
  useEffect(() => {
    if (shouldLoad) return;
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '500px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoad]);

  useEffect(() => {
    if (!shouldLoad) return;
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    let cancelled = false;
    setMapStatus('loading');

    loadLeafletWithRetry()
      .then((L) => {
        if (cancelled || !containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
          center: SALON_COORDS,
          zoom: DEFAULT_ZOOM,
          zoomControl: false,
          scrollWheelZoom: false,
          attributionControl: true,
        });

        const tiles = L.tileLayer(OSM_TILES, {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);

        const pinIcon = L.divIcon({
          className: 'joie-map-pin-wrapper',
          iconSize: [44, 52],
          iconAnchor: [22, 48],
          popupAnchor: [0, -46],
          html: `
            <div style="position:relative;width:44px;height:52px;display:flex;align-items:center;justify-content:center;">
              <span style="position:absolute;bottom:2px;width:24px;height:24px;border-radius:999px;background:rgba(115,123,76,0.34);animation:ping 2s cubic-bezier(0,0,0.2,1) infinite;"></span>
              <div style="position:relative;width:36px;height:36px;border-radius:999px 999px 999px 0;transform:rotate(-45deg);background:#394638;border:2.5px solid #F7F5EE;box-shadow:0 8px 20px rgba(34,36,32,0.38);display:flex;align-items:center;justify-content:center;">
                <span style="transform:rotate(45deg);color:#F7F5EE;font-weight:800;font-size:13px;font-family:sans-serif;letter-spacing:-0.02em;">N</span>
              </div>
            </div>
          `,
        });

        const marker = L.marker(SALON_COORDS, { icon: pinIcon }).addTo(map);
        marker.bindPopup(
          `
          <div style="font-family:system-ui,-apple-system,sans-serif;min-width:190px;padding:2px 0;">
            <div style="font-weight:700;font-size:13px;color:#394638;letter-spacing:0.03em;">NITA’S SALON · FOR LADIES</div>
            <div style="font-size:11.5px;color:#545A4F;margin-top:3px;line-height:1.4;">Jyoti Nagar Main Road, Near Masoom School, Behind Crystal Mall, Rajkot</div>
            <div style="font-size:11px;color:#79543C;margin-top:4px;">Mon–Sun · 10:00 AM – 8:00 PM</div>
          </div>
          `,
          { closeButton: false }
        );

        map.on('zoomend', () => {
          setZoomLevel(map.getZoom());
        });

        const pane = map.getPane('tilePane');
        if (pane) {
          pane.style.filter = isLight
            ? 'saturate(0.9) contrast(1.02)'
            : 'invert(1) hue-rotate(195deg) brightness(0.88) contrast(1.08) saturate(0.4)';
        }

        mapRef.current = map;
        tileLayerRef.current = tiles;
        setMapStatus('ready');
      })
      .catch(() => {
        if (!cancelled) {
          setMapStatus('error');
        }
      });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      tileLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldLoad, retryCount]);

  // Apply dark-map filter cleanly on tile pane in dark mode (zero external API key needed)
  useEffect(() => {
    const pane = mapRef.current?.getPane('tilePane');
    if (!pane) return;
    pane.style.filter = isLight
      ? 'saturate(0.9) contrast(1.02)'
      : 'invert(1) hue-rotate(195deg) brightness(0.88) contrast(1.08) saturate(0.4)';
  }, [isLight]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleRecenter = () => {
    mapRef.current?.setView(SALON_COORDS, DEFAULT_ZOOM, { animate: true });
  };
  const handleRetry = () => {
    setRetryCount((count) => count + 1);
  };

  return (
    <div
      ref={wrapperRef}
      className="relative w-full h-full min-h-[360px] sm:min-h-[410px] rounded-xl overflow-hidden bg-black/5"
    >
      <div ref={containerRef} className="w-full h-full min-h-[360px] sm:min-h-[410px] z-0" />

      {(mapStatus === 'idle' || mapStatus === 'loading') && (
        <div className="pointer-events-none absolute inset-0 z-[300] flex items-center justify-center text-xs uppercase tracking-widest opacity-60">
          Loading interactive map...
        </div>
      )}

      {mapStatus === 'error' && (
        <div
          className={`absolute inset-0 z-[350] flex flex-col items-center justify-center gap-3 p-6 text-center ${
            isLight ? 'bg-[#F5F2EA] text-[#222420]' : 'bg-[#1D241D] text-[#F7F5EE]'
          }`}
        >
          <p className="text-sm font-medium opacity-85">
            Interactive map could not load right now.
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wide bg-[#737B4C] text-white hover:bg-[#394638] transition-colors cursor-pointer"
          >
            <RotateCw size={13} aria-hidden="true" />
            <span>Retry map</span>
          </button>
        </div>
      )}

      {/* Top-Left Live Location Badge */}
      <div
        className={`pointer-events-none absolute top-3.5 left-3.5 z-[400] inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-semibold tracking-wide backdrop-blur-md border shadow-sm ${
          isLight
            ? 'bg-[#FFFFFF]/92 text-[#222420] border-[#394638]/18'
            : 'bg-[#212A21]/92 text-[#F7F5EE] border-[#A3AC96]/25'
        }`}
      >
        <span className="w-2 h-2 rounded-full bg-[#737B4C] animate-pulse" />
        <span>Jyoti Nagar · Rajkot</span>
      </div>

      {/* Bottom-Right Custom Zoom & Recenter Controls */}
      <div
        className={`absolute bottom-10 right-3.5 z-[400] flex flex-col gap-1.5 p-1 rounded-xl border backdrop-blur-md shadow-md ${
          isLight
            ? 'bg-[#FFFFFF]/92 border-[#394638]/18 text-[#222420]'
            : 'bg-[#212A21]/92 border-[#A3AC96]/25 text-[#F7F5EE]'
        }`}
        role="group"
        aria-label="Map zoom controls"
      >
        <button
          type="button"
          onClick={handleZoomIn}
          disabled={zoomLevel >= 19 || mapStatus !== 'ready'}
          aria-label="Zoom in map"
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#737B4C]/12 disabled:opacity-35 transition-colors cursor-pointer"
        >
          <Plus size={15} />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          disabled={zoomLevel <= 11 || mapStatus !== 'ready'}
          aria-label="Zoom out map"
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#737B4C]/12 disabled:opacity-35 transition-colors cursor-pointer"
        >
          <Minus size={15} />
        </button>
        <div className={`h-px mx-1 ${isLight ? 'bg-[#394638]/12' : 'bg-[#A3AC96]/20'}`} />
        <button
          type="button"
          onClick={handleRecenter}
          disabled={mapStatus !== 'ready'}
          aria-label="Recenter map on Nita’s Salon"
          title="Recenter on Nita’s Salon"
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#737B4C]/12 disabled:opacity-35 transition-colors cursor-pointer"
        >
          <LocateFixed size={14} />
        </button>
      </div>

      {/* Bottom-Left Quick Directions Pill */}
      <a
        href={BUSINESS_INFO.googleMapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`absolute bottom-3.5 left-3.5 z-[400] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[11px] font-semibold tracking-wide shadow-md transition-transform hover:-translate-y-0.5 ${
          isLight
            ? 'bg-[#737B4C] text-[#FFFFFF] hover:bg-[#394638]'
            : 'bg-[#737B4C] text-[#FFFFFF] border border-[#B9A36A]/35 hover:bg-[#394638]'
        }`}
      >
        <Navigation size={12} aria-hidden="true" />
        <span>Open in Google Maps</span>
        <ArrowUpRight size={12} aria-hidden="true" />
      </a>
    </div>
  );
};
