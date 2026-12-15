'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { buildProductWhatsAppUrl } from '../data/barbershopData';
import { useTheme } from '../hooks/useActivity';
import { BlurRevealHeading } from './ui/blur-reveal-heading';
import {
  DEFAULT_PRODUCT_INDEX,
  STUDIO_PRODUCTS,
} from './products-3d/productCatalog';
import {
  computeFrameLayout,
  EASE_FLIGHT_SCALE,
  EASE_FLIGHT_X,
  EASE_FLIGHT_Y,
  FrameLayout,
} from './products-3d/easing';
import {
  HotspotFrameState,
  ProductsStageEngine,
} from './products-3d/ProductsStageEngine';

interface NameTransitionState {
  prevName: string;
  nextName: string;
  key: number;
}

const lineupLeft = Math.min(...STUDIO_PRODUCTS.map(({ box }) => box[0]));
const lineupRight = Math.max(...STUDIO_PRODUCTS.map(({ box }) => box[1]));

export const ProductsSection: React.FC = () => {
  const theme = useTheme();
  const isLight = theme === 'light';
  const stageRef = useRef<HTMLDivElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ghostCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hotspotRef = useRef<HTMLDivElement | null>(null);
  const bagDotRef = useRef<HTMLButtonElement | null>(null);
  const priceTextRef = useRef<HTMLSpanElement | null>(null);
  const barBtnBgRef = useRef<HTMLSpanElement | null>(null);
  const barPriceMaskRef = useRef<HTMLSpanElement | null>(null);
  const barBtnLabelMaskRef = useRef<HTMLSpanElement | null>(null);
  const barNameMaskRef = useRef<HTMLSpanElement | null>(null);

  const engineRef = useRef<ProductsStageEngine | null>(null);
  const currentIndexRef = useRef<number>(DEFAULT_PRODUCT_INDEX);
  const priceSwapTimerRef = useRef<number | null>(null);
  const addedResetTimerRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [layout, setLayout] = useState<FrameLayout>(() => computeFrameLayout(1440, 820));
  const [cursorStyle, setCursorStyle] = useState<'default' | 'pointer' | 'grab' | 'grabbing'>('default');
  const [currentIndex, setCurrentIndex] = useState<number>(DEFAULT_PRODUCT_INDEX);
  const [displayedPrice, setDisplayedPrice] = useState<string>(
    STUDIO_PRODUCTS[DEFAULT_PRODUCT_INDEX].product.priceInr
  );
  const [nameAnim, setNameAnim] = useState<NameTransitionState>({
    prevName: '',
    nextName: STUDIO_PRODUCTS[DEFAULT_PRODUCT_INDEX].product.name,
    key: 0,
  });
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [bagItems, setBagItems] = useState<string[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const runPriceSwap = useCallback((nextPrice: string) => {
    if (priceSwapTimerRef.current !== null) {
      window.clearTimeout(priceSwapTimerRef.current);
      priceSwapTimerRef.current = null;
    }

    const el = priceTextRef.current;
    if (reducedMotionRef.current || !el) {
      setDisplayedPrice(nextPrice);
      return;
    }

    el.getAnimations().forEach((a) => a.cancel());
    el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 90,
      easing: 'ease-out',
      fill: 'forwards',
    });

    priceSwapTimerRef.current = window.setTimeout(() => {
      setDisplayedPrice(nextPrice);
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 140,
        delay: 60,
        easing: 'ease-out',
        fill: 'forwards',
      });
    }, 95);
  }, []);

  const showBottomBar = useCallback((initialDelay = 0) => {
    const spans = [barPriceMaskRef.current, barBtnLabelMaskRef.current, barNameMaskRef.current];
    const btnBg = barBtnBgRef.current;

    if (reducedMotionRef.current) {
      spans.forEach((el) => {
        if (el) el.style.transform = 'translateY(0%)';
      });
      if (btnBg) btnBg.style.transform = 'scaleY(1)';
      return;
    }

    if (btnBg) {
      btnBg.getAnimations().forEach((a) => a.cancel());
      btnBg.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], {
        duration: 440,
        delay: initialDelay,
        easing: 'cubic-bezier(0.16, 0.84, 0.24, 1)',
        fill: 'forwards',
      });
    }

    spans.forEach((el, i) => {
      if (!el) return;
      el.getAnimations().forEach((a) => a.cancel());
      el.animate([{ transform: 'translateY(115%)' }, { transform: 'translateY(0%)' }], {
        duration: 560,
        delay: initialDelay + 70 + 45 * i,
        easing: 'cubic-bezier(0.16, 0.84, 0.24, 1)',
        fill: 'forwards',
      });
    });
  }, []);

  // Keep bottom bar revealed when ready or if viewport toggles between desktop and mobile
  useEffect(() => {
    if (ready) {
      showBottomBar(0);
    }
  }, [ready, layout.isCompact, showBottomBar]);

  const flyProductToBag = useCallback((productIndex: number) => {
    const spec = STUDIO_PRODUCTS[productIndex];
    if (!spec) return;

    const entryLabel = `${spec.product.name} — ${spec.product.priceInr}`;

    const commitBagArrival = () => {
      setBagItems((prev) => [...prev, entryLabel]);
      setLiveAnnouncement(`${spec.product.name} added to bag`);

      const dot = bagDotRef.current;
      if (dot && !reducedMotionRef.current) {
        dot.getAnimations().forEach((a) => a.cancel());
        dot.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'scale(1.32)', offset: 0.35 },
            { transform: 'scale(0.94)', offset: 0.7 },
            { transform: 'scale(1)' },
          ],
          {
            duration: 620,
            easing: 'ease-out',
          }
        );
      }
    };

    const engine = engineRef.current;
    const dot = bagDotRef.current;

    if (reducedMotionRef.current || !engine || !dot) {
      commitBagArrival();
      return;
    }

    const capture = engine.captureProductSnapshot(productIndex);
    if (!capture) {
      commitBagArrival();
      return;
    }

    const dotRect = dot.getBoundingClientRect();
    const startCx = capture.left + capture.width * 0.5;
    const startCy = capture.top + capture.height * 0.5;
    const endCx = dotRect.left + dotRect.width * 0.5;
    const endCy = dotRect.top + dotRect.height * 0.5;

    const dx = endCx - startCx;
    const dy = endCy - startCy;
    const arcHeight = Math.min(160, window.innerHeight * 0.16);
    const maxSide = Math.max(capture.width, capture.height, 1);
    const targetScale = Math.max(0.06, 20 / maxSide);

    const flyCanvas = capture.canvas;
    flyCanvas.style.position = 'fixed';
    flyCanvas.style.left = `${capture.left}px`;
    flyCanvas.style.top = `${capture.top}px`;
    flyCanvas.style.width = `${capture.width}px`;
    flyCanvas.style.height = `${capture.height}px`;
    flyCanvas.style.pointerEvents = 'none';
    flyCanvas.style.zIndex = '240';
    flyCanvas.style.transformOrigin = '50% 50%';
    document.body.appendChild(flyCanvas);

    const duration = 1150;
    const stepMs = 25;
    const steps = Math.ceil(duration / stepMs);
    const keyframes: Keyframe[] = [];

    for (let i = 0; i <= steps; i++) {
      const u = Math.min(1, i / steps);
      const tx = dx * EASE_FLIGHT_X(u);
      const lift = Math.sin(Math.PI * Math.min(1, 1.1 * u)) * arcHeight * (1 - u);
      const ty = dy * EASE_FLIGHT_Y(u) - lift;
      const sc = 1 + (targetScale - 1) * EASE_FLIGHT_SCALE(u);
      const opacity = u > 0.86 ? Math.max(0, 1 - (u - 0.86) / 0.14) : 1;

      keyframes.push({
        offset: u,
        transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`,
        opacity,
      });
    }

    const anim = flyCanvas.animate(keyframes, {
      duration,
      easing: 'linear',
      fill: 'forwards',
    });

    anim.onfinish = () => {
      flyCanvas.remove();
      commitBagArrival();
    };
  }, []);

  const triggerAddedState = useCallback(() => {
    setAddedFeedback(true);
    if (addedResetTimerRef.current !== null) {
      window.clearTimeout(addedResetTimerRef.current);
    }
    addedResetTimerRef.current = window.setTimeout(() => {
      setAddedFeedback(false);
    }, 1500);
  }, []);

  const handleAddCurrentToBag = useCallback(() => {
    const idx = currentIndexRef.current;
    flyProductToBag(idx);
    triggerAddedState();
  }, [flyProductToBag, triggerAddedState]);

  const handleOpenWhatsAppBag = useCallback(() => {
    if (typeof window === 'undefined') return;
    const fallbackItem = STUDIO_PRODUCTS[currentIndexRef.current];
    const itemsToSend =
      bagItems.length > 0
        ? bagItems
        : fallbackItem
          ? [`${fallbackItem.product.name} — ${fallbackItem.product.priceInr}`]
          : [];
    const url = buildProductWhatsAppUrl(itemsToSend);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  }, [bagItems]);

  // Mount Three.js studio showcase engine once
  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const container = stageRef.current;
    const glCanvas = glCanvasRef.current;
    const ghostCanvas = ghostCanvasRef.current;
    if (!container || !glCanvas || !ghostCanvas) return;

    const engine = new ProductsStageEngine(container, glCanvas, ghostCanvas, {
      onReady: () => {
        setReady(true);
        showBottomBar(320);
      },
      onLayoutChange: (nextLayout) => {
        setLayout(nextLayout);
      },
      onCurrentProductChange: (nextIndex) => {
        const prevIdx = currentIndexRef.current;
        currentIndexRef.current = nextIndex;
        setCurrentIndex(nextIndex);

        const prevProd = STUDIO_PRODUCTS[prevIdx]?.product;
        const nextProd = STUDIO_PRODUCTS[nextIndex]?.product;
        if (nextProd) {
          setNameAnim((prev) => ({
            prevName: prevProd?.name ?? prev.nextName,
            nextName: nextProd.name,
            key: prev.key + 1,
          }));
          runPriceSwap(nextProd.priceInr);
        }
      },
      onModeChange: () => {
        // Direct product lineup stays active continuously
      },
      onHotspotFrame: (hs: HotspotFrameState) => {
        const el = hotspotRef.current;
        if (!el) return;
        if (hs.visible) {
          el.style.transform = `translate3d(${hs.x.toFixed(1)}px, ${hs.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(1)`;
          el.style.opacity = '1';
        } else {
          el.style.transform = `translate3d(${hs.x.toFixed(1)}px, ${hs.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(0)`;
          el.style.opacity = '0';
        }
      },
      onEditWorldOffset: () => {
        // No secondary editorial overlay
      },
      onScene2ProductClick: (idx) => {
        flyProductToBag(idx);
        triggerAddedState();
      },
      onCursorChange: (c) => {
        setCursorStyle(c);
      },
    });

    engineRef.current = engine;

    return () => {
      if (priceSwapTimerRef.current !== null) window.clearTimeout(priceSwapTimerRef.current);
      if (addedResetTimerRef.current !== null) window.clearTimeout(addedResetTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [flyProductToBag, runPriceSwap, showBottomBar, triggerAddedState]);

  // Animate per-character name crossfade (30 chars/sec, 100ms old fade out, 133ms delayed new fade in)
  const prevCharsRef = useRef<HTMLSpanElement | null>(null);
  const nextCharsRef = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (nameAnim.key === 0 || reducedMotionRef.current) return;
    const prevWrap = prevCharsRef.current;
    const nextWrap = nextCharsRef.current;

    if (prevWrap) {
      Array.from(prevWrap.children).forEach((node, i) => {
        const el = node as HTMLElement;
        el.getAnimations().forEach((a) => a.cancel());
        el.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 100,
          delay: (i / 30) * 1000,
          easing: 'linear',
          fill: 'forwards',
        });
      });
    }

    if (nextWrap) {
      Array.from(nextWrap.children).forEach((node, i) => {
        const el = node as HTMLElement;
        el.getAnimations().forEach((a) => a.cancel());
        el.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 100,
          delay: (i / 30) * 1000 + 133,
          easing: 'linear',
          fill: 'forwards',
        });
      });
    }
  }, [nameAnim]);

  const u = layout.u;
  const fu = layout.fu;
  const isCompact = layout.isCompact;

  const hotspotSize = Math.max(30, Math.round(42 * fu));
  const bagCount = bagItems.length;
  const progressRatio = STUDIO_PRODUCTS.length > 1 ? currentIndex / (STUDIO_PRODUCTS.length - 1) : 0;
  const desktopSegW = Math.max(84, Math.round(117 * u));
  const visibleFrameW = layout.vw / Math.max(0.0001, layout.s);
  const desktopTrackW =
    Math.max(240, Math.min(lineupRight - lineupLeft, visibleFrameW - 360)) * layout.s;
  const desktopSegX = Math.round(progressRatio * Math.max(0, desktopTrackW - desktopSegW));

  const bgColor = isLight ? '#F7F5EE' : '#181F18';

  return (
    <section
      id="products"
      aria-labelledby="products-heading"
      className={`relative w-full overflow-hidden border-b transition-colors duration-300 ${
        isLight
          ? 'border-[#A3AC96]/45 text-[#222420]'
          : 'border-[#A3AC96]/20 text-[#F7F5EE]'
      }`}
      style={{ backgroundColor: bgColor }}
    >
      <div
        ref={stageRef}
        className="relative w-full overflow-hidden select-none [font-family:'Plus_Jakarta_Sans',sans-serif] antialiased transition-colors duration-300"
        style={{
          height: isCompact ? 'max(720px, 100svh)' : 'clamp(660px, 92svh, 920px)',
          backgroundColor: bgColor,
        }}
      >
        {/* Screen-reader live region for bag announcements */}
        <span className="sr-only" aria-live="polite">
          {liveAnnouncement}
        </span>

        {/* Real-time WebGL 3D Studio Canvas */}
        <canvas
          ref={glCanvasRef}
          aria-label="Nita’s Salon hair and skin care collection"
          className={`absolute inset-0 h-full w-full touch-pan-y transition-opacity duration-[900ms] ease-out ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ cursor: cursorStyle }}
        />

        {/* Hidden ghost canvas ref kept for engine compatibility */}
        <canvas
          ref={ghostCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] h-full w-full opacity-0"
        />

        {/* Section Header matching Nita’s Salon's other sections (.site-container + eyebrow + BlurRevealHeading) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[5] pt-10 sm:pt-12 md:pt-14">
          <div className="site-container flex items-start justify-between gap-4">
            <div>
              <div className="mb-3 inline-flex items-center gap-2.5">
                <span className={`h-[1px] w-7 ${isLight ? 'bg-[#79543C]' : 'bg-[#B9A36A]'}`} />
                <p
                  className={`font-mono text-xs uppercase tracking-[0.26em] ${
                    isLight ? 'text-[#79543C]' : 'text-[#B9A36A]'
                  }`}
                >
                  SALON ESSENTIALS · RAJKOT, GUJARAT
                </p>
              </div>
              <BlurRevealHeading
                id="products-heading"
                className={`font-display text-4xl uppercase leading-none tracking-[-0.01em] sm:text-5xl md:text-[3.5rem] ${
                  isLight ? 'text-[#222420]' : 'text-[#F7F5EE]'
                }`}
                segments={[
                  { text: 'OUR' },
                  { text: 'PRODUCTS', className: isLight ? 'text-[#737B4C]' : 'text-[#B9A36A]' },
                ]}
              />
            </div>

            {/* Minimal Bag Flight Target Dot (grows into counter when items are added, opens WhatsApp order on click) */}
            <button
              ref={bagDotRef}
              type="button"
              onClick={handleOpenWhatsAppBag}
              aria-label={
                bagCount > 0
                  ? `Order ${bagCount} selected ${bagCount === 1 ? 'product' : 'products'} on WhatsApp`
                  : 'Order selected product on WhatsApp'
              }
              title={bagCount > 0 ? `Order ${bagCount} item(s) on WhatsApp` : 'Order on WhatsApp'}
              className={`pointer-events-auto relative mt-2 flex cursor-pointer items-center justify-center rounded-full transition-all duration-[550ms] [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)] focus-visible:outline-2 focus-visible:outline-offset-4 ${
                isLight
                  ? 'bg-[#222420] text-[#FFFFFF] focus-visible:outline-[#222420]'
                  : 'bg-[#F7F5EE] text-[#181F18] focus-visible:outline-[#F7F5EE]'
              }`}
              style={{
                width:
                  bagCount > 0
                    ? `${Math.max(24, Math.round(26 * u))}px`
                    : `${Math.max(10, Math.round(11 * u))}px`,
                height:
                  bagCount > 0
                    ? `${Math.max(24, Math.round(26 * u))}px`
                    : `${Math.max(10, Math.round(11 * u))}px`,
              }}
            >
              <span
                className={`font-medium leading-none transition-opacity duration-300 delay-150 ${
                  bagCount > 0 ? 'opacity-100' : 'opacity-0'
                }`}
                style={{ fontSize: `${Math.max(11, Math.round(12 * u))}px` }}
              >
                {bagCount > 0 ? bagCount : ''}
              </span>
            </button>
          </div>
        </div>

        {/* Black "+" Product Hotspot */}
        <div
          ref={hotspotRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-[3] flex items-center justify-center rounded-full bg-[#141210] opacity-0 transition-[transform,opacity] duration-[380ms] [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)]"
          style={{
            width: `${hotspotSize}px`,
            height: `${hotspotSize}px`,
            transform: 'translate3d(-999px, -999px, 0) translate(-50%, -50%) scale(0)',
          }}
        >
          <span className="absolute h-[1.5px] w-[34%] bg-[#FFFFFF]" />
          <span className="absolute h-[34%] w-[1.5px] bg-[#FFFFFF]" />
        </div>

        {/* Bottom Product Bar & Progress Hairline */}
        <div
          className="pointer-events-none absolute bottom-0 z-[4]"
          style={
            isCompact
              ? {
                  left: '20px',
                  right: '20px',
                  paddingBottom: 'max(18px, env(safe-area-inset-bottom))',
                }
              : {
                  left: `${layout.frameX + lineupLeft * layout.s}px`,
                  width: `${desktopTrackW}px`,
                  height: `${Math.max(76, Math.round(102 * u))}px`,
                }
          }
        >
          {isCompact ? (
            /* Mobile / Portrait 2-Row Grid Bottom Bar */
            <div className="pointer-events-auto flex flex-col gap-[14px]">
              <div className="flex items-baseline justify-between gap-4">
                {/* Animated Product Name (Left on mobile) */}
                <div className="overflow-hidden pb-[0.08em]">
                  <span
                    ref={barNameMaskRef}
                    className={`relative block text-[20px] leading-[1.3] [font-family:'Lora',Georgia,serif] ${
                      isLight ? 'text-[#222420]' : 'text-[#F7F5EE]'
                    }`}
                    style={{ transform: 'translateY(115%)' }}
                  >
                    <span className="invisible whitespace-nowrap">{nameAnim.nextName}</span>
                    {nameAnim.prevName ? (
                      <span
                        ref={prevCharsRef}
                        key={`m-prev-${nameAnim.key}`}
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 whitespace-nowrap"
                      >
                        {Array.from(nameAnim.prevName).map((ch, idx) => (
                          <span key={idx}>{ch}</span>
                        ))}
                      </span>
                    ) : null}
                    <span
                      ref={nextCharsRef}
                      key={`m-next-${nameAnim.key}`}
                      className="absolute inset-y-0 left-0 whitespace-nowrap"
                    >
                      {Array.from(nameAnim.nextName).map((ch, idx) => (
                        <span key={idx}>{ch}</span>
                      ))}
                    </span>
                  </span>
                </div>

                {/* Price (Right on mobile) */}
                <div className="shrink-0 overflow-hidden pb-[0.08em]">
                  <span
                    ref={barPriceMaskRef}
                    className={`block text-[20px] tabular-nums [font-family:'Lora',Georgia,serif] ${
                      isLight ? 'text-[#222420]' : 'text-[#F7F5EE]'
                    }`}
                    style={{ transform: 'translateY(115%)' }}
                  >
                    <span ref={priceTextRef}>{displayedPrice}</span>
                  </span>
                </div>
              </div>

              {/* Full-width Add to Bag Button */}
              <button
                type="button"
                onClick={handleAddCurrentToBag}
                className={`group relative h-[46px] w-full cursor-pointer overflow-hidden text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isLight ? 'focus-visible:outline-[#222420]' : 'focus-visible:outline-[#B9A36A]'
                }`}
              >
                <span
                  ref={barBtnBgRef}
                  aria-hidden="true"
                  className={`absolute inset-0 origin-bottom transition-colors duration-200 ${
                    isLight
                      ? 'bg-[#222420] group-hover:bg-[#141210]'
                      : 'bg-[#737B4C] group-hover:bg-[#5E653D]'
                  }`}
                  style={{ transform: 'scaleY(0)' }}
                />
                <span
                  ref={barBtnLabelMaskRef}
                  className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden text-[15px] font-medium"
                  style={{ transform: 'translateY(115%)' }}
                >
                  <span
                    className={`block transition-all duration-[420ms] [transition-timing-function:cubic-bezier(0.16,0.84,0.24,1)] ${
                      addedFeedback ? '-translate-y-[115%] opacity-0' : 'translate-y-0 opacity-100'
                    }`}
                  >
                    Add to bag
                  </span>
                  <span
                    aria-hidden={!addedFeedback}
                    className={`absolute inset-0 flex items-center justify-center transition-all duration-[420ms] [transition-timing-function:cubic-bezier(0.16,0.84,0.24,1)] ${
                      addedFeedback ? 'translate-y-0 opacity-100' : 'translate-y-[115%] opacity-0'
                    }`}
                  >
                    Added
                  </span>
                </span>
              </button>

              {/* Mobile Progress Hairline */}
              <div
                className={`relative mt-[4px] h-[1px] w-full ${
                  isLight ? 'bg-[#222420]/[0.24]' : 'bg-[#F7F5EE]/[0.22]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute -top-[0.5px] left-0 h-[2px] w-[30%] transition-transform duration-[600ms] [transition-timing-function:cubic-bezier(0.22,0.8,0.2,1)] ${
                    isLight ? 'bg-[#222420]' : 'bg-[#B9A36A]'
                  }`}
                  style={{
                    transform: `translateX(${(progressRatio * 233.33).toFixed(2)}%)`,
                  }}
                />
              </div>
            </div>
          ) : (
            /* Desktop / Landscape Calibrated Bottom Bar */
            <>
              <div
                className="pointer-events-auto flex items-center"
                style={{
                  marginTop: `${Math.round(8 * u)}px`,
                  height: `${Math.max(34, Math.round(40 * u))}px`,
                }}
              >
                {/* Price Mask */}
                <div
                  className="shrink-0 overflow-hidden pb-[0.08em]"
                  style={{ width: `${Math.max(88, Math.round(118 * u))}px` }}
                >
                  <span
                    ref={barPriceMaskRef}
                    className={`block leading-none tabular-nums [font-family:'Lora',Georgia,serif] ${
                      isLight ? 'text-[#222420]' : 'text-[#F7F5EE]'
                    }`}
                    style={{
                      fontSize: `${Math.max(18, Math.round(23.5 * u))}px`,
                      transform: 'translateY(115%)',
                    }}
                  >
                    <span ref={priceTextRef}>{displayedPrice}</span>
                  </span>
                </div>

                {/* Add to Bag Button */}
                <button
                  type="button"
                  onClick={handleAddCurrentToBag}
                  className={`group relative shrink-0 cursor-pointer overflow-hidden text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isLight ? 'focus-visible:outline-[#222420]' : 'focus-visible:outline-[#B9A36A]'
                  }`}
                  style={{
                    width: `${Math.max(140, Math.round(180 * u))}px`,
                    height: `${Math.max(32, Math.round(38 * u))}px`,
                  }}
                >
                  <span
                    ref={barBtnBgRef}
                    aria-hidden="true"
                    className={`absolute inset-0 origin-bottom transition-colors duration-200 ${
                      isLight
                        ? 'bg-[#222420] group-hover:bg-[#141210]'
                        : 'bg-[#737B4C] group-hover:bg-[#5E653D]'
                    }`}
                    style={{ transform: 'scaleY(0)' }}
                  />
                  <span
                    ref={barBtnLabelMaskRef}
                    className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden font-medium"
                    style={{
                      fontSize: `${Math.max(12, Math.round(15.6 * u))}px`,
                      transform: 'translateY(115%)',
                    }}
                  >
                    <span
                      className={`block whitespace-nowrap transition-all duration-[420ms] [transition-timing-function:cubic-bezier(0.16,0.84,0.24,1)] ${
                        addedFeedback ? '-translate-y-[115%] opacity-0' : 'translate-y-0 opacity-100'
                      }`}
                    >
                      Add to bag
                    </span>
                    <span
                      aria-hidden={!addedFeedback}
                      className={`absolute inset-0 flex items-center justify-center whitespace-nowrap transition-all duration-[420ms] [transition-timing-function:cubic-bezier(0.16,0.84,0.24,1)] ${
                        addedFeedback ? 'translate-y-0 opacity-100' : 'translate-y-[115%] opacity-0'
                      }`}
                    >
                      Added
                    </span>
                  </span>
                </button>

                {/* Per-character Re-typing Product Name (Right-aligned) */}
                <div className="ml-auto overflow-hidden pb-[0.08em] text-right">
                  <span
                    ref={barNameMaskRef}
                    className={`relative block leading-[1.3] [font-family:'Lora',Georgia,serif] ${
                      isLight ? 'text-[#222420]' : 'text-[#F7F5EE]'
                    }`}
                    style={{
                      fontSize: `${Math.max(17, Math.round(22 * u))}px`,
                      height: '1.3em',
                      transform: 'translateY(115%)',
                    }}
                  >
                    <span className="invisible whitespace-nowrap">{nameAnim.nextName}</span>
                    {nameAnim.prevName ? (
                      <span
                        ref={prevCharsRef}
                        key={`d-prev-${nameAnim.key}`}
                        aria-hidden="true"
                        className="absolute inset-y-0 right-0 whitespace-nowrap"
                      >
                        {Array.from(nameAnim.prevName).map((ch, idx) => (
                          <span key={idx}>{ch}</span>
                        ))}
                      </span>
                    ) : null}
                    <span
                      ref={nextCharsRef}
                      key={`d-next-${nameAnim.key}`}
                      className="absolute inset-y-0 right-0 whitespace-nowrap"
                    >
                      {Array.from(nameAnim.nextName).map((ch, idx) => (
                        <span key={idx}>{ch}</span>
                      ))}
                    </span>
                  </span>
                </div>
              </div>

              {/* Desktop Progress Hairline */}
              <div
                className={`pointer-events-none absolute inset-x-0 h-[1px] ${
                  isLight ? 'bg-[#222420]/[0.24]' : 'bg-[#F7F5EE]/[0.22]'
                }`}
                style={{ top: `${Math.max(58, Math.round(73 * u))}px` }}
              >
                <div aria-hidden="true" className="relative h-full w-full">
                  <span
                    className={`absolute -top-[0.5px] left-0 h-[2px] transition-transform duration-[600ms] [transition-timing-function:cubic-bezier(0.22,0.8,0.2,1)] ${
                      isLight ? 'bg-[#222420]' : 'bg-[#B9A36A]'
                    }`}
                    style={{
                      width: `${desktopSegW}px`,
                      transform: `translateX(${desktopSegX}px)`,
                    }}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default ProductsSection;
