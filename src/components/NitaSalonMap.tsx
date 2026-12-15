'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Layers,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RotateCw,
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/barbershopData';
import { useTheme } from '../hooks/useActivity';
import {
  MapLandmarkId,
  RAJKOT_LANDMARKS,
  RajkotMapEngine,
} from './map-3d/RajkotMapEngine';

const LANDMARK_PILLS: { id: MapLandmarkId; label: string }[] = [
  { id: 'nitas', label: 'Nita’s Salon' },
  { id: 'kotecha-circle', label: 'Kotecha Cir' },
  { id: 'bhalodiya-college', label: 'Bhalodiya Col.' },
  { id: 'honest-plaza', label: 'Honest · SH23' },
];

export const NitaSalonMap: React.FC = () => {
  const theme = useTheme();
  const isLight = theme === 'light';
  const initialIsLightRef = useRef(isLight);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RajkotMapEngine | null>(null);

  const [shouldLoad, setShouldLoad] = useState(false);
  const [mapStatus, setMapStatus] = useState<'idle' | 'ready' | 'error'>('idle');
  const [retryCount, setRetryCount] = useState(0);
  const [selectedLandmark, setSelectedLandmark] = useState<MapLandmarkId>('nitas');
  const [isTopView, setIsTopView] = useState(false);
  const [isDockOpen, setIsDockOpen] = useState(true);

  const activeLandmark = RAJKOT_LANDMARKS[selectedLandmark];

  // Lazy-mount the WebGL diorama once the Visit & Book section approaches the viewport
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
      { rootMargin: '280px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoad]);

  // Initialize Three.js RajkotMapEngine once inside the isolated empty canvas container
  useEffect(() => {
    if (!shouldLoad) return;
    const mountEl = canvasMountRef.current;
    if (!mountEl || engineRef.current) return;

    try {
      const engine = new RajkotMapEngine(
        mountEl,
        initialIsLightRef.current,
        (landmarkId) => {
          setSelectedLandmark(landmarkId);
          setIsTopView(false);
        }
      );
      engineRef.current = engine;
      setMapStatus('ready');
    } catch {
      setMapStatus('error');
    }

    return () => {
      if (engineRef.current) {
        engineRef.current.dispose();
        engineRef.current = null;
      }
    };
  }, [shouldLoad, retryCount]);

  // Sync light/dark theme dynamically without tearing down the WebGL context
  useEffect(() => {
    initialIsLightRef.current = isLight;
    engineRef.current?.setTheme(isLight);
  }, [isLight]);

  const handleSelectLandmark = (id: MapLandmarkId) => {
    setSelectedLandmark(id);
    setIsTopView(false);
    engineRef.current?.focusLandmark(id);
  };

  const handleToggleView = () => {
    const next = !isTopView;
    setIsTopView(next);
    engineRef.current?.setTopView(next);
  };

  const handleZoomIn = () => engineRef.current?.zoomBy(0.8);
  const handleZoomOut = () => engineRef.current?.zoomBy(1.25);

  const handleRecenter = () => {
    setSelectedLandmark('nitas');
    setIsTopView(false);
    engineRef.current?.recenter();
  };

  const handleRetry = () => {
    setMapStatus('idle');
    setRetryCount((count) => count + 1);
  };

  const hudSurface = isLight
    ? 'bg-[#FDFBF6]/96 text-[#222420] border-[#394638]/16'
    : 'bg-[#1A221B]/96 text-[#F7F5EE] border-[#B9A36A]/26';

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full h-full min-h-[380px] rounded-xl overflow-hidden select-none ${
        isLight ? 'bg-[#F2F4F7]' : 'bg-[#131A16]'
      }`}
    >
      {/* Dedicated empty WebGL mount node — never mixed with React children */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D neighborhood map of Nita’s Building at Kotecha Chowk, Kailash Nagar, Rajkot"
      />

      {/* Initial loading veil before WebGL mounts */}
      {mapStatus === 'idle' && (
        <div
          className={`pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 text-xs uppercase tracking-[0.18em] ${
            isLight ? 'text-[#394638]/75' : 'text-[#D9C38C]/80'
          }`}
        >
          <span>Building 3D Kotecha Chowk Map...</span>
        </div>
      )}

      {/* Graceful WebGL fallback */}
      {mapStatus === 'error' && (
        <div
          className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 p-6 text-center ${
            isLight ? 'bg-[#F5F2EA] text-[#222420]' : 'bg-[#1D241D] text-[#F7F5EE]'
          }`}
        >
          <MapPin size={22} className="text-[#737B4C]" aria-hidden="true" />
          <p className="text-sm font-semibold">Nita’s Building · Kotecha Chowk, Rajkot</p>
          <p className="max-w-xs text-xs opacity-75 leading-relaxed">
            {BUSINESS_INFO.fullAddress}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wide bg-[#394638] !text-[#F7F5EE] hover:bg-[#2A3429] transition-colors cursor-pointer"
            >
              <RotateCw size={13} aria-hidden="true" />
              <span>Retry 3D Map</span>
            </button>
            <a
              href={BUSINESS_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wide bg-[#737B4C] !text-white hover:bg-[#394638] transition-colors"
            >
              <Navigation size={12} aria-hidden="true" />
              <span>Open in Google Maps</span>
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      {/* Top-Left Static Location Context Pill (No backdrop-blur, no pulsing dots) */}
      {mapStatus === 'ready' && (
        <div
          className={`pointer-events-none absolute top-3 left-3 z-10 max-w-[calc(100%-24px)] sm:max-w-[320px] px-3 py-2 rounded-xl border shadow-sm ${hudSurface}`}
        >
          <div className="flex items-center gap-2">
            <MapPin
              size={13}
              className={isLight ? 'shrink-0 text-[#394638]' : 'shrink-0 text-[#C9B174]'}
              aria-hidden="true"
            />
            <span className="truncate text-[11.5px] font-semibold tracking-wide">
              {activeLandmark.name}
            </span>
          </div>
          <p
            className={`mt-0.5 pl-[21px] truncate text-[10.5px] ${
              isLight ? 'text-[#545A4F]' : 'text-[#C8CFC2]'
            }`}
          >
            {activeLandmark.distanceNote}
          </p>
        </div>
      )}

      {/* Consolidated Collapsible Bottom Control Dock — keeps center 3D scene 100% clear */}
      {mapStatus === 'ready' && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[calc(100%-24px)] max-w-[590px] flex flex-col items-center">
          {/* Collapse / Expand Handle */}
          <button
            type="button"
            onClick={() => setIsDockOpen((open) => !open)}
            aria-expanded={isDockOpen}
            aria-label={isDockOpen ? 'Hide map controls' : 'Show map controls'}
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-t-lg border border-b-0 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer ${hudSurface}`}
          >
            {isDockOpen ? (
              <>
                <span>Controls</span>
                <ChevronDown size={11} aria-hidden="true" />
              </>
            ) : (
              <>
                <span>Map Controls</span>
                <ChevronUp size={11} aria-hidden="true" />
              </>
            )}
          </button>

          {isDockOpen && (
            <div
              className={`w-full rounded-xl border shadow-md px-2.5 py-2 flex flex-col gap-2 ${hudSurface}`}
            >
              {/* Row 1: Rajkot Landmark Focus Chips */}
              <div
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
                role="group"
                aria-label="Focus neighborhood landmarks"
              >
                {LANDMARK_PILLS.map((item) => {
                  const isActive = selectedLandmark === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectLandmark(item.id)}
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold tracking-wide transition-colors cursor-pointer ${
                        isActive
                          ? isLight
                            ? 'bg-[#394638] !text-[#F7F5EE]'
                            : 'bg-[#C9B174] !text-[#181F18]'
                          : isLight
                            ? 'bg-[#394638]/8 !text-[#2A3429] hover:bg-[#394638]/16'
                            : 'bg-[#F7F5EE]/10 !text-[#E4E7DC] hover:bg-[#F7F5EE]/18'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Row 2: Camera Controls + Direct Google Maps Directions */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleToggleView}
                    aria-label={isTopView ? 'Switch to 3D angled view' : 'Switch to top-down map view'}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      isLight
                        ? 'bg-[#394638]/8 text-[#222420] hover:bg-[#394638]/16'
                        : 'bg-[#F7F5EE]/10 text-[#F7F5EE] hover:bg-[#F7F5EE]/18'
                    }`}
                  >
                    {isTopView ? (
                      <>
                        <Compass size={12} aria-hidden="true" />
                        <span>3D View</span>
                      </>
                    ) : (
                      <>
                        <Layers size={12} aria-hidden="true" />
                        <span>Top View</span>
                      </>
                    )}
                  </button>

                  <div
                    className={`flex items-center rounded-lg border ${
                      isLight ? 'border-[#394638]/14' : 'border-[#B9A36A]/22'
                    }`}
                    role="group"
                    aria-label="3D map zoom and recenter"
                  >
                    <button
                      type="button"
                      onClick={handleZoomIn}
                      aria-label="Zoom in 3D map"
                      title="Zoom in"
                      className="w-7 h-7 flex items-center justify-center hover:bg-[#737B4C]/15 transition-colors cursor-pointer"
                    >
                      <Plus size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={handleZoomOut}
                      aria-label="Zoom out 3D map"
                      title="Zoom out"
                      className="w-7 h-7 flex items-center justify-center hover:bg-[#737B4C]/15 transition-colors cursor-pointer"
                    >
                      <Minus size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={handleRecenter}
                      aria-label="Recenter on Nita’s Building"
                      title="Recenter on Nita’s Building"
                      className="w-7 h-7 flex items-center justify-center hover:bg-[#737B4C]/15 transition-colors cursor-pointer"
                    >
                      <LocateFixed size={13} />
                    </button>
                  </div>
                </div>

                <a
                  href={BUSINESS_INFO.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold tracking-wide transition-colors ${
                    isLight
                      ? 'bg-[#737B4C] !text-[#FFFFFF] hover:bg-[#394638]'
                      : 'bg-[#737B4C] !text-[#FFFFFF] hover:bg-[#8A945B]'
                  }`}
                >
                  <Navigation size={11} aria-hidden="true" />
                  <span>Open in Google Maps</span>
                  <ArrowUpRight size={12} aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
