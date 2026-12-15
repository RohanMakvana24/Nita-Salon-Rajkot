"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Avatar from "@/components/ui/components-primitives-avatar";
import { BlurRevealHeading } from "@/components/ui/blur-reveal-heading";

export type Palette6 = "blue" | "purple" | "amber" | "teal" | "rose" | "slate";

export type Plan6 = {
  id: string;
  name: string;
  description: string;
  palette: Palette6;
  price: string;
  originalPrice?: string;
  priceNote?: string;
  ctaLabel: string;
  ctaHref: string;
  featuredLabel?: string;
  features: {
    name: string;
    quantity: number;
    duration: string;
    listedValue: string;
  }[];
  footerNote?: string;
  footerDesc?: string;
  ctaDark?: boolean;
};

export type PricingGroup = {
  id: string;
  label: string;
  plans: Plan6[];
};

const CARD_PALETTES: Record<
  Palette6,
  {
    base: string;
    blobA: string;
    blobB: string;
    avatarColor:
      | "blue"
      | "orange"
      | "red"
      | "green"
      | "purple"
      | "yellow"
      | "cyan"
      | "pink"
      | "indigo"
      | "lime"
      | "turquoise"
      | "violet";
  }
> = {
  blue: {
    base: "bg-[#ECE9DF] dark:bg-[#2B362B]",
    blobA: "bg-[#737B4C] dark:bg-[#737B4C]",
    blobB: "bg-[#A3AC96] dark:bg-[#394638]",
    avatarColor: "green",
  },
  purple: {
    base: "bg-[#F3EFE4] dark:bg-[#2D2A24]",
    blobA: "bg-[#B9A36A] dark:bg-[#B9A36A]",
    blobB: "bg-[#79543C] dark:bg-[#79543C]",
    avatarColor: "yellow",
  },
  amber: {
    base: "bg-[#F4EEE2] dark:bg-[#2E2720]",
    blobA: "bg-[#B9A36A] dark:bg-[#B9A36A]",
    blobB: "bg-[#A3AC96] dark:bg-[#79543C]",
    avatarColor: "yellow",
  },
  teal: {
    base: "bg-[#EAECE4] dark:bg-[#243025]",
    blobA: "bg-[#737B4C] dark:bg-[#737B4C]",
    blobB: "bg-[#A3AC96] dark:bg-[#394638]",
    avatarColor: "green",
  },
  rose: {
    base: "bg-[#F2ECE5] dark:bg-[#31251E]",
    blobA: "bg-[#79543C] dark:bg-[#79543C]",
    blobB: "bg-[#B9A36A] dark:bg-[#B9A36A]",
    avatarColor: "orange",
  },
  slate: {
    base: "bg-[#ECECE6] dark:bg-[#252E25]",
    blobA: "bg-[#394638] dark:bg-[#737B4C]",
    blobB: "bg-[#A3AC96] dark:bg-[#394638]",
    avatarColor: "green",
  },
};

function PlanCard({ plan }: { plan: Plan6 }) {
  const pal = CARD_PALETTES[plan.palette];
  const isExternalHref = /^https?:\/\//i.test(plan.ctaHref);

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-1.5 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border border-black/6 p-5 dark:border-white/10",
          pal.base,
        )}
      >
        <div
          className={cn(
            "pointer-events-none absolute -top-12 -right-12 size-52 rounded-full opacity-55 blur-3xl dark:opacity-70",
            pal.blobA,
          )}
        />
        <div
          className={cn(
            "pointer-events-none absolute top-1/3 -left-8 size-60 rounded-full opacity-25 blur-3xl dark:opacity-35",
            pal.blobB,
          )}
        />

        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.36] mix-blend-overlay dark:opacity-[0.1]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <filter id={`grain-${plan.id}`}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.68"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#grain-${plan.id})`} />
        </svg>

        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <Avatar
              shape="squircle"
              size="sm"
              color={pal.avatarColor}
              label={`${plan.name} emblem`}
            />
            {plan.featuredLabel && (
              <span className="rounded-full bg-black/10 px-2.5 py-0.5 text-xs font-medium text-foreground/85 backdrop-blur-sm whitespace-nowrap dark:bg-white/15 dark:text-foreground/90">
                {plan.featuredLabel}
              </span>
            )}
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-bold tracking-tight text-foreground">
              {plan.name}
            </h3>
            <p className="text-sm leading-relaxed text-foreground/75">
              {plan.description}
            </p>
          </div>

          <div className="space-y-0.5">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
                {plan.price}
              </span>
              {plan.originalPrice && (
                <span className="text-base tabular-nums text-foreground/45 line-through">
                  {plan.originalPrice}
                </span>
              )}
            </div>
            {plan.priceNote && (
              <p className="text-xs font-medium text-foreground/65">
                {plan.priceNote}
              </p>
            )}
          </div>

          <Button
            className={cn(
              "min-h-[44px] w-full rounded-full font-semibold whitespace-nowrap",
              plan.ctaDark
                ? "bg-[#737B4C] text-[#FFFFFF] hover:bg-[#394638]"
                : "border border-[#394638]/20 bg-[#FFFFFF]/90 text-[#394638] shadow-xs backdrop-blur-sm hover:bg-[#394638] hover:text-[#FFFFFF] dark:border-[#A3AC96]/30 dark:bg-[#394638] dark:text-[#F7F5EE] dark:hover:bg-[#737B4C]",
            )}
            asChild
          >
            {isExternalHref ? (
              <a href={plan.ctaHref} target="_blank" rel="noopener noreferrer" aria-label={`${plan.ctaLabel}: ${plan.name}`}>
                {plan.ctaLabel}
              </a>
            ) : (
              <Link href={plan.ctaHref}>{plan.ctaLabel}</Link>
            )}
          </Button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-5 px-2 pt-5 pb-1.5">
        <div>
          <div className="flex justify-between gap-3 pb-2 text-xs font-medium text-muted-foreground">
            <span>Included services</span>
            <span>Listed value</span>
          </div>
          <ul aria-label="Included services" className="divide-y divide-border border-t border-border">
            {plan.features.map(({ name, quantity, duration, listedValue }) => (
              <li key={name} className="flex items-start gap-2 py-2 text-sm leading-snug text-foreground">
                <Check className="mt-0.5 size-4 shrink-0 text-foreground/55" strokeWidth={2} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p>{name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Qty {quantity}{duration && ` · ${duration}`}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums">{listedValue}</span>
              </li>
            ))}
          </ul>
        </div>

        {(plan.footerNote || plan.footerDesc) && (
          <div className="space-y-1 border-t border-border pt-3 px-1">
            {plan.footerNote && (
              <p className="text-xs font-semibold text-foreground">
                {plan.footerNote}
              </p>
            )}
            {plan.footerDesc && (
              <p className="text-xs leading-relaxed text-muted-foreground">
                {plan.footerDesc}
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default function Pricing6({
  groups,
  eyebrow,
  title = "Signature Packages",
  subtitle = "Curated hair, skin, and bridal sessions tailored for everyday care, festive nights, and weddings.",
  headingId = "packages-heading",
}: {
  groups: PricingGroup[];
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  headingId?: string;
}) {
  const [activeGroup, setActiveGroup] = useState(groups[0]?.id);
  const [activeSlide, setActiveSlide] = useState(0);
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const innerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const inViewRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(false);

  const plans = (groups.find((group) => group.id === activeGroup) ?? groups[0])?.plans ?? [];

  const apply3DScrollEffect = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const isCarousel = window.innerWidth < 1024;
    const reducedMotion = reducedMotionRef.current;

    const trackRect = track.getBoundingClientRect();
    const viewportHeight = window.innerHeight || 800;
    const trackMidY = trackRect.top + trackRect.height * 0.45;
    // Normalized vertical position in viewport: +1 near bottom, 0 at center, -1 near top
    const verticalOffset = Math.max(
      -1,
      Math.min(1, (trackMidY - viewportHeight * 0.5) / (viewportHeight * 0.65)),
    );

    if (!isCarousel) {
      cardRefs.current.forEach((slot, idx) => {
        const inner = innerRefs.current[idx];
        if (!slot || !inner) return;
        slot.style.zIndex = "";

        if (reducedMotion) {
          inner.style.transform = "";
          inner.style.opacity = "";
          return;
        }

        // Subtle staggered 3D depth pitch as user scrolls vertically on desktop
        const colOffset = (idx % 3) - 1;
        const pitchX = verticalOffset * 6.5;
        const yawY = -colOffset * Math.abs(verticalOffset) * 3.5;
        const shiftY = verticalOffset * (14 + (idx % 3) * 5);
        const depthZ = -Math.abs(verticalOffset) * 24;
        const scale = 1 - Math.abs(verticalOffset) * 0.025;

        inner.style.transform = `perspective(1200px) translate3d(0, ${shiftY.toFixed(1)}px, ${depthZ.toFixed(1)}px) rotateX(${pitchX.toFixed(2)}deg) rotateY(${yawY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        inner.style.opacity = "";
      });
      return;
    }

    const trackCenterX = trackRect.left + trackRect.width / 2;
    let closestIndex = 0;
    let minDistance = Number.POSITIVE_INFINITY;

    cardRefs.current.forEach((slot, idx) => {
      const inner = innerRefs.current[idx];
      if (!slot || !inner) return;

      const rect = slot.getBoundingClientRect();
      const cardCenterX = rect.left + rect.width / 2;
      const distance = cardCenterX - trackCenterX;
      const absDistance = Math.abs(distance);

      if (absDistance < minDistance) {
        minDistance = absDistance;
        closestIndex = idx;
      }

      const basis = Math.max(rect.width * 0.92, 260);
      const offset = Math.max(-1.35, Math.min(1.35, distance / basis));
      const absOffset = Math.abs(offset);

      slot.style.zIndex = String(20 - Math.round(absOffset * 10));

      if (reducedMotion) {
        inner.style.transform = "";
        inner.style.opacity = String(Math.max(0.75, 1 - absOffset * 0.2));
        return;
      }

      // Combine smooth horizontal 3D coverflow tilt with subtle vertical scroll depth
      const rotateY = -offset * 16;
      const rotateX = verticalOffset * 6 + absOffset * 2.5;
      const rotateZ = offset * 1.4;
      const translateZ = -absOffset * 52 - Math.abs(verticalOffset) * 16;
      const translateY = absOffset * 10 + verticalOffset * 10;
      const scale = Math.max(0.88, 1 - absOffset * 0.085);
      const opacity = Math.max(0.62, 1 - absOffset * 0.34);

      inner.style.transform = `perspective(1100px) translate3d(0, ${translateY.toFixed(1)}px, ${translateZ.toFixed(1)}px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      inner.style.opacity = opacity.toFixed(3);
    });

    setActiveSlide((prev) => (prev === closestIndex ? prev : closestIndex));
  }, []);

  const scrollToSlide = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      const track = trackRef.current;
      const clamped = Math.max(0, Math.min(plans.length - 1, index));
      const targetCard = cardRefs.current[clamped];
      if (!track || !targetCard) return;

      const targetLeft =
        targetCard.offsetLeft - (track.clientWidth - targetCard.clientWidth) / 2;

      track.scrollTo({
        left: Math.max(0, targetLeft),
        behavior,
      });
      setActiveSlide(clamped);
    },
    [plans.length],
  );

  useEffect(() => {
    const track = trackRef.current;
    const section = sectionRef.current;
    if (!track || !section) return;

    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let rafId = 0;
    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        apply3DScrollEffect();
      });
    };

    const scheduleWindowScroll = () => {
      if (!inViewRef.current) return;
      scheduleUpdate();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries[entries.length - 1]?.isIntersecting ?? false;
        inViewRef.current = isVisible;
        if (isVisible) scheduleUpdate();
      },
      { rootMargin: "140px 0px" },
    );
    observer.observe(section);

    apply3DScrollEffect();

    track.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("scroll", scheduleWindowScroll, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("scroll", scheduleWindowScroll);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [apply3DScrollEffect, activeGroup]);

  const handleGroupChange = (nextGroup: string) => {
    setActiveGroup(nextGroup);
    setActiveSlide(0);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: "auto" });
    }
    window.requestAnimationFrame(() => apply3DScrollEffect());
  };

  return (
    <div ref={sectionRef} className="w-full space-y-8 md:space-y-10">
      <div className="flex flex-col items-center gap-5 text-center md:items-start md:text-left">
        <div className="space-y-2 max-w-2xl">
          {eyebrow && (
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-muted-foreground">
              {eyebrow}
            </p>
          )}
          <BlurRevealHeading
            id={headingId}
            className="font-display text-3xl sm:text-4xl md:text-[2.75rem] font-bold tracking-tight text-foreground text-balance"
            text={title}
          />
          {subtitle && (
            <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
          )}
        </div>

        <div
          role="group"
          aria-label="Package categories"
          className="inline-flex max-w-full flex-wrap justify-center gap-1 rounded-2xl border border-border bg-muted p-1 md:justify-start"
        >
          {groups.map(({ id, label }) => {
            const isSelected = activeGroup === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleGroupChange(id)}
                className={cn(
                  "min-h-[38px] cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  isSelected
                    ? "bg-[#737B4C] text-[#FFFFFF] shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Carousel Controls & Slide Indicators (mobile/tablet only) */}
      <div className="flex flex-col items-center gap-2 pt-1 sm:flex-row sm:justify-between lg:hidden">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground tabular-nums" aria-live="polite">
          {activeSlide + 1} / {plans.length} · Swipe cards
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="flex items-center gap-0.5">
            {plans.map((plan, idx) => {
              const isCurrent = idx === activeSlide;
              return (
                <button
                  key={plan.id}
                  type="button"
                  aria-label={`View ${plan.name}`}
                  aria-pressed={isCurrent}
                  onClick={() => scrollToSlide(idx)}
                  className="flex h-11 items-center justify-center px-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full"
                >
                  <span
                    className={cn(
                      "block h-2 rounded-full transition-all duration-200",
                      isCurrent
                        ? "w-5 bg-foreground"
                        : "w-2 bg-foreground/25 hover:bg-foreground/45",
                    )}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollToSlide(activeSlide - 1)}
            disabled={activeSlide === 0}
            aria-label="Previous package"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:cursor-default disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSlide(activeSlide + 1)}
            disabled={activeSlide >= plans.length - 1}
            aria-label="Next package"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:cursor-default disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Full-bleed wrapper on mobile/tablet so cards snap dead-center with symmetric 3D side peeks */}
      <div className="relative -mx-[var(--site-gutter,20px)] lg:mx-0">
        <div
          ref={trackRef}
          aria-label="Salon packages"
          className={cn(
            "[--pkg-card-w:min(82vw,340px)] sm:[--pkg-card-w:400px] md:[--pkg-card-w:430px]",
            "flex items-start gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory py-4",
            "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden overscroll-x-contain",
            "lg:grid lg:grid-cols-3 lg:items-stretch lg:gap-6 lg:overflow-visible lg:snap-none lg:py-2",
          )}
        >
          <div
            aria-hidden="true"
            className="w-[max(0px,calc((100%-var(--pkg-card-w))/2-1rem))] sm:w-[max(0px,calc((100%-var(--pkg-card-w))/2-1.25rem))] shrink-0 lg:hidden"
          />
          {plans.map((plan, idx) => {
            const isMobileCurrent = idx === activeSlide;
            return (
              <div
                key={plan.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                onClick={() => {
                  if (
                    typeof window !== "undefined" &&
                    window.innerWidth < 1024 &&
                    !isMobileCurrent
                  ) {
                    scrollToSlide(idx);
                  }
                }}
                className="relative w-[var(--pkg-card-w)] shrink-0 snap-center snap-always lg:w-full lg:shrink lg:snap-align-none"
              >
                <div
                  ref={(el) => {
                    innerRefs.current[idx] = el;
                  }}
                  className="h-full will-change-transform [transform-style:preserve-3d]"
                >
                  <PlanCard plan={plan} />
                </div>
              </div>
            );
          })}
          <div
            aria-hidden="true"
            className="w-[max(0px,calc((100%-var(--pkg-card-w))/2-1rem))] sm:w-[max(0px,calc((100%-var(--pkg-card-w))/2-1.25rem))] shrink-0 lg:hidden"
          />
        </div>
      </div>
    </div>
  );
}
