'use client';

import { SkeletonImage } from './ui/skeleton-image';
import React, { useState } from 'react';
import {
  ArrowUpRight,
  List,
  Calendar,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import {
  SERVICE_ITEMS,
  ServiceCategoryFilter,
  filterServicesByCategory,
} from '../data/barbershopData';
import { NITA_SALONIST_BOOKING, NITA_SALONIST_PROFILE } from '../data/nitaSalonist';
import './ServicesSection.css';
import { SalonServiceIcon } from './SalonServiceIcon';
import { useTheme } from '../hooks/useActivity';
import { BlurRevealHeading } from './ui/blur-reveal-heading';

const CATEGORY_TABS: { id: ServiceCategoryFilter; label: string }[] = [
  { id: 'all', label: 'All Services (' + SERVICE_ITEMS.length + ')' },
  { id: 'hair', label: 'Hair & Grooming' },
  { id: 'skin', label: 'Skin & Body' },
  { id: 'bridal', label: 'Makeup & Nails' },
];

const SERVICE_VISUALS: Record<string, { file: string; alt: string; tags: string[]; word: string }> = {
  'ladies-haircuts-styling': {
    file: 'haircut-styling',
    alt: '3D character showing a layered blowout',
    tags: ['Creative & bob cuts', 'Blow-dries'],
    word: 'CHIC',
  },
  'hair-color-keratin': {
    file: 'hair-colouring',
    alt: '3D character showing caramel balayage',
    tags: ['Highlights', 'Root touch-ups'],
    word: 'COLOUR',
  },
  'hair-treatments-spa': {
    file: 'hair-treatments-spa',
    alt: '3D character holding a hair mask jar',
    tags: ['Keratin smoothing', 'Nourishing hair spa'],
    word: 'REPAIR',
  },
  'facials-skin-rituals': {
    file: 'skin-care-facial',
    alt: '3D character holding a serum dropper',
    tags: ['HydraFacial', 'De-tan treatments'],
    word: 'GLOW',
  },
  'bridal-party-makeup': {
    file: 'bridal-makeup',
    alt: '3D Indian bride in a wine-red lehenga',
    tags: ['Wedding makeup', 'Saree draping available'],
    word: 'BRIDAL',
  },
  'party-professional-makeup': {
    file: 'party-professional-makeup',
    alt: '3D character in evening makeup holding a makeup brush',
    tags: ['Event makeup', 'Hairstyling'],
    word: 'GLAM',
  },
  'nail-care-nail-art': {
    file: 'nail-care-nail-art',
    alt: '3D character showing plum and gold nail art',
    tags: ['Gel polish', 'Custom nail art'],
    word: 'POLISH',
  },
  'manicure-pedicure-nails': {
    file: 'manicure-pedicure',
    alt: '3D character in spa sandals holding a rolled towel',
    tags: ['Spa manicure', 'Spa pedicure'],
    word: 'CARE',
  },
  'mens-grooming': {
    file: 'mens-grooming',
    alt: '3D character with a shaped beard holding a mirror',
    tags: ['Hair styling', 'Beard grooming'],
    word: 'GROOM',
  },
  'threading-waxing-care': {
    file: 'body-care-waxing',
    alt: '3D character showing a smooth forearm',
    tags: ['Lipo wax', 'Roll-on waxing'],
    word: 'SMOOTH',
  },
};

export const ServicesSection: React.FC = () => {
  const theme = useTheme();
  const isLight = theme === 'light';
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategoryFilter>('all');
  const [activeCard, setActiveCard] = useState(0);
  const deckRef = React.useRef<HTMLDivElement>(null);
  const dragX = React.useRef(0);
  const dragFrame = React.useRef(0);
  const touchStart = React.useRef<{ x: number; y: number; axis: 'horizontal' | 'vertical' | null } | null>(null);
  const didSwipe = React.useRef(false);
  const visibleServices = filterServicesByCategory(SERVICE_ITEMS, selectedCategory);

  React.useEffect(() => () => cancelAnimationFrame(dragFrame.current), []);
  const paintDrag = () => {
    dragFrame.current = 0;
    const deck = deckRef.current;
    if (!deck) return;
    const x = dragX.current;
    deck.dataset.dragging = String(x !== 0);
    deck.dataset.dragDirection = x > 0 ? 'previous' : 'next';
    deck.style.setProperty('--deck-drag', `${x}px`);
    deck.style.setProperty('--deck-drag-tilt', `${x / 12}deg`);
    deck.style.setProperty('--deck-drag-z', `${-Math.abs(x) * 0.35}px`);
    deck.style.setProperty('--deck-reveal-next', String(x < 0 ? Math.min(1, Math.abs(x) / 72) : 0));
    deck.style.setProperty('--deck-reveal-prev', String(x > 0 ? Math.min(1, Math.abs(x) / 72) : 0));
  };
  const resetDrag = () => {
    cancelAnimationFrame(dragFrame.current);
    dragX.current = 0;
    paintDrag();
    touchStart.current = null;
  };
  const moveCard = (direction: number) => {
    const count = visibleServices.length;
    setActiveCard((current) => (current + direction + count) % count);
  };

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="salon-services relative py-20 md:py-28 border-b border-white/10 overflow-hidden"
    >
      {/* Subtle Ambient Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 hidden md:block -translate-x-1/2 w-[900px] h-[380px] rounded-full bg-[#CBD5E1]/[0.05] blur-[100px]"
      />

      <div className="site-container relative z-10">
        {/* Section Header + Category Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
          <div>
            <div className="inline-flex items-center gap-2.5 mb-3">
              <span className={`h-[1px] w-7 ${isLight ? 'bg-[#232C3B]' : 'bg-[#CBD5E1]'}`} />
              <p className={`font-mono text-xs uppercase tracking-[0.26em] ${isLight ? 'text-[#232C3B]' : 'text-[#CBD5E1]'}`}>
                NITA&rsquo;S SALON MENU · RAJKOT, GUJARAT
              </p>
            </div>
            <BlurRevealHeading
              id="services-heading"
              className="salon-services__heading font-display uppercase text-4xl sm:text-5xl md:text-[3.5rem] tracking-[-0.01em] leading-none"
              segments={[
                { text: 'OUR' },
                { text: 'SERVICES', className: 'salon-services__heading-accent' },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Sleek Category Filter Bar — 2x2 Rounded Grid on Mobile, Pill Bar on sm+ */}
            <div
              role="group"
              aria-label="Filter salon services by category"
              className={`grid grid-cols-2 sm:inline-flex sm:flex-wrap items-center gap-1.5 rounded-2xl sm:rounded-full border p-1.5 w-full sm:w-auto self-start lg:self-auto ${
                isLight ? 'border-[#232C3B]/15 bg-white' : 'border-white/15 bg-[#14171F]'
              }`}
            >
              {CATEGORY_TABS.map((tab) => {
                const isActive = selectedCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    aria-pressed={isActive}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(tab.id);
                      setActiveCard(0);
                      resetDrag();
                      didSwipe.current = false;
                    }}
                    className={`px-3 py-2.5 sm:px-4 sm:py-2 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-semibold tracking-[0.03em] sm:tracking-[0.06em] text-center transition-all cursor-pointer focus-ring ${
                      isActive
                        ? 'bg-[#232C3B] text-[#F8F6F2] shadow-[0_4px_16px_rgba(35,44,59,0.28)]'
                        : isLight
                        ? 'text-[#4B5563] hover:text-[#232C3B]'
                        : 'text-[#B6C0CE] hover:text-[#F5F6F7]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Character-led service cards, with mobile swipe navigation. */}
        <div
          ref={deckRef}
          className="service-deck grid md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7"
          data-dragging="false"
          data-two-cards={visibleServices.length === 2}
          role="region"
          aria-label="Services — swipe left or right on mobile"
          onTouchStart={(event) => {
            resetDrag();
            didSwipe.current = false;
            if (event.touches.length !== 1 || window.innerWidth >= 768) return;
            touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY, axis: null };
          }}
          onTouchMove={(event) => {
            if (!touchStart.current || event.touches.length !== 1) return;
            const dx = event.touches[0].clientX - touchStart.current.x;
            const dy = event.touches[0].clientY - touchStart.current.y;
            if (!touchStart.current.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 8) {
              touchStart.current.axis = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
            }
            if (touchStart.current.axis === 'horizontal') {
              didSwipe.current = true;
              dragX.current = Math.max(-120, Math.min(120, dx));
              if (!dragFrame.current) dragFrame.current = requestAnimationFrame(paintDrag);
            }
          }}
          onTouchEnd={() => {
            if (Math.abs(dragX.current) > 36) moveCard(dragX.current < 0 ? 1 : -1);
            resetDrag();
          }}
          onTouchCancel={resetDrag}
          onClickCapture={(event) => {
            if (didSwipe.current) { event.preventDefault(); event.stopPropagation(); }
          }}
        >
          {visibleServices.map((service, index) => {
            const isFeatured = Boolean(service.featuredOrangeCard);
            const visual = SERVICE_VISUALS[service.id];
            const offset = (index - activeCard + visibleServices.length) % visibleServices.length;
            const position = offset > visibleServices.length / 2 ? offset - visibleServices.length : offset;
            return (
              <div
                key={service.id}
                className="service-deck-card"
                data-active={position === 0}
                data-visible={Math.abs(position) <= 1}
                data-pos={position}
                style={{
                  '--deck-position': position,
                  '--deck-depth': Math.abs(position),
                  '--deck-tilt': position === 0 ? 'var(--deck-drag-tilt, 0deg)' : '0deg',
                  '--deck-opacity': position === 0 ? 1 : 0,
                  zIndex: visibleServices.length - Math.abs(position),
                } as React.CSSProperties}
              >
                <article className="service-character-card" data-featured={isFeatured}>
                  <div className="service-character-card__stage">
                    <div className="service-character-card__arch" aria-hidden="true"><span>{visual.word}</span></div>
                    <SkeletonImage
                      skeletonVariant={service.id === 'bridal-party-makeup' ? 'standing-bride' : 'standing-girl'}
                      src={`/assets/characters/services/nitas/${visual.file}.webp`}
                      alt={visual.alt}
                      loading={Math.abs(position) <= 1 ? 'eager' : 'lazy'}
                      draggable={false}
                      width={560}
                      height={840}
                    />
                    {isFeatured && <span className="service-character-card__signature">THE SIGNATURE LOOK</span>}
                  </div>
                  <div className="service-character-card__body">
                    <div className="service-character-card__eyebrow">
                      <span>SERVICE {service.indexLabel}</span>
                      <span className="flex items-center gap-2">
                        {service.duration && (
                          <span className="text-[9px] tracking-normal font-medium text-[var(--service-gold)] border border-[var(--service-line)] px-2 py-0.5 rounded-full bg-[var(--service-panel)]">
                            {service.duration}
                          </span>
                        )}
                        <SalonServiceIcon serviceId={service.id} size={15} />
                      </span>
                    </div>
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                    <div className="service-character-card__tags">
                      {visual.tags.map((tag) => <span key={tag}>{tag}</span>)}
                    </div>
                    <div className="service-character-card__actions">
                      <a
                        href={NITA_SALONIST_BOOKING}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Book ${service.title} on Salonist`}
                      >
                        Book on Salonist <ArrowUpRight size={16} aria-hidden="true" />
                      </a>
                      <a href={NITA_SALONIST_PROFILE} target="_blank" rel="noopener noreferrer">View prices</a>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>

        <div className="mt-7 flex flex-col items-center gap-4 md:hidden">
          <div className="flex items-center gap-4">
            <button type="button" aria-label="Previous service" onClick={() => moveCard(-1)} className="service-deck-arrow focus-ring">
              <ArrowLeft size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <div className="flex items-center" role="group" aria-label="Choose a service">
              {visibleServices.map((service, index) => (
                <button key={service.id} type="button" aria-label={`Show ${service.title}`} aria-pressed={activeCard === index} onClick={() => setActiveCard(index)} className="service-deck-dot focus-ring" />
              ))}
            </div>
            <button type="button" aria-label="Next service" onClick={() => moveCard(1)} className="service-deck-arrow focus-ring">
              <ArrowRight size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--service-muted)]" aria-live="polite">Swipe to explore · {activeCard + 1} / {visibleServices.length}</p>
        </div>

        {/* Bottom Custom Consultation & Direct Booking Strip */}
        <div className="salon-services__consultation luxury-card-shadow mt-10 sm:mt-12 rounded-2xl border p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-base sm:text-lg font-bold">
              Looking for a custom haircut, bridal makeup trial, or skin ritual in Rajkot?
            </p>
            <p className="text-xs sm:text-sm mt-1 leading-relaxed">
              Check the latest services and prices, then book your appointment on Salonist.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full lg:w-auto">
            <a
              href={NITA_SALONIST_BOOKING}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl sm:rounded-full bg-[#232C3B] hover:bg-[#161C26] text-[#F8F6F2] border border-white/15 font-bold text-xs uppercase tracking-[0.08em] transition-all shadow-[0_8px_24px_rgba(35,44,59,0.28)] focus-ring"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span className="truncate">Booking</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </a>
            <a
              href={NITA_SALONIST_PROFILE}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl sm:rounded-full border font-semibold text-xs uppercase tracking-[0.08em] transition-colors focus-ring ${
                isLight
                  ? 'border-[#232C3B]/30 text-[#232C3B] hover:border-[#232C3B]'
                  : 'border-white/25 text-[#F5F6F7] hover:border-white/60'
              }`}
            >
              <List className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">View salon menu</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
