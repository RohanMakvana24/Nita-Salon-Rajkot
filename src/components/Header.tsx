'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { Menu, X, Calendar, ArrowRight, Sun, Moon } from 'lucide-react';
import { BUSINESS_INFO, ThemeMode } from '../data/barbershopData';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenBlueprintInspector?: () => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#top' },
  { label: 'Services', href: '#services' },
  { label: 'Bridal', href: '#bridals' },
  { label: 'Packages', href: '#packages' },
  { label: 'Products', href: '#products' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Contact', href: '#contact' },
  { label: 'Blog', href: '/blog' },
];

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
}) => {
  const pathname = usePathname();
  const isInteriorPage = pathname !== '/';
  const navigationLinks = NAV_LINKS.map((link) => ({
    ...link,
    href: isInteriorPage && link.href.startsWith('#') ? `/${link.href}` : link.href,
  }));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('#top');
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const headerBarRef = useRef<HTMLDivElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);
  const navigationCleanupRef = useRef<(() => void) | null>(null);
  const isLight = theme === 'light';
  // Keep the default 3-zone navbar seamlessly blended (transparent) over the hero before scrolling,
  // adapting its foreground ink directly to the active Light or Dark theme.
  const useLightSurface = isLight;

  useEffect(() => () => navigationCleanupRef.current?.(), []);

  useEffect(() => {
    const bar = headerBarRef.current;
    if (!bar) return;
    const updateHeight = () => {
      document.documentElement.style.setProperty('--salon-header-h', `${bar.getBoundingClientRect().height}px`);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isInteriorPage) {
      setActiveSection(pathname.startsWith('/blog') ? '/blog' : '');
      return;
    }

    let lastScrolled = window.scrollY > 24;
    setIsScrolled(lastScrolled);

    const handleScroll = () => {
      const nextScrolled = window.scrollY > 24;
      if (nextScrolled !== lastScrolled) {
        lastScrolled = nextScrolled;
        setIsScrolled(nextScrolled);
      }
      if (window.scrollY < 80) {
        setActiveSection((prev) => (prev === '#top' ? prev : '#top'));
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    const sectionIds = NAV_LINKS.map((link) => link.href).filter(
      (href) => href.startsWith('#') && href !== '#top',
    );
    const observed = sectionIds
      .map((href) => document.querySelector(href))
      .filter((el): el is HTMLElement => el instanceof HTMLElement);

    let observer: IntersectionObserver | null = null;
    if (observed.length && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
          if (visible[0]?.target.id) {
            const nextId = `#${visible[0].target.id}`;
            setActiveSection((prev) => (prev === nextId ? prev : nextId));
          }
        },
        { rootMargin: '-18% 0px -60% 0px', threshold: [0, 0.25, 0.5] },
      );
      observed.forEach((el) => observer?.observe(el));
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      observer?.disconnect();
    };
  }, [isInteriorPage, pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1280 && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mobileMenuOpen]);

  const handleToggleMobileMenu = () => {
    setMobileMenuOpen((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => firstMobileLinkRef.current?.focus(), 50);
      }
      return next;
    });
  };

  const handleSectionNavigation = (event: React.MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const href = link?.getAttribute('href');
    const target = href ? document.getElementById(href.slice(1)) : null;
    if (!target || !href) return;
    event.preventDefault();
    navigationCleanupRef.current?.();
    setMobileMenuOpen(false);
    if (window.location.hash !== href) window.history.pushState(null, '', href);
    requestAnimationFrame(() => {
      const destination = () => {
        const headerHeight = headerBarRef.current?.getBoundingClientRect().height ?? 60;
        return href === '#top' ? 0 : target.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
      };
      if (Math.abs(window.scrollY - Math.max(0, destination())) < 1) return;
      const cleanup = () => {
        window.removeEventListener('scrollend', alignTarget);
        window.removeEventListener('wheel', cleanup);
        window.removeEventListener('touchstart', cleanup);
        window.removeEventListener('keydown', cleanup);
        window.removeEventListener('popstate', cleanup);
        navigationCleanupRef.current = null;
      };
      const alignTarget = () => {
        cleanup();
        // Responsive assets can settle during a long jump. Align once after scrolling ends.
        window.scrollTo({ top: destination(), behavior: 'instant' });
      };
      window.addEventListener('scrollend', alignTarget, { once: true });
      window.addEventListener('wheel', cleanup, { passive: true });
      window.addEventListener('touchstart', cleanup, { passive: true });
      window.addEventListener('keydown', cleanup);
      window.addEventListener('popstate', cleanup);
      navigationCleanupRef.current = cleanup;
      window.scrollTo({
        top: destination(),
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    });
  };

  return (
    <header
      onClick={handleSectionNavigation}
      className={`fixed top-0 left-0 right-0 z-[100] w-full transition-all duration-300 ${
        !isScrolled && !isInteriorPage
          ? useLightSurface
            ? 'bg-gradient-to-b from-[#F7F5EE]/90 via-[#F7F5EE]/45 to-transparent border-b border-transparent shadow-none'
            : 'bg-gradient-to-b from-[#181F18]/90 via-[#181F18]/45 to-transparent border-b border-transparent shadow-none'
          : useLightSurface
          ? 'bg-[#F7F5EE]/98 lg:bg-[#F7F5EE]/94 lg:backdrop-blur-md border-b border-[#A3AC96]/45 shadow-[0_4px_20px_rgba(57,70,56,0.08)]'
          : 'bg-[#181F18]/98 lg:bg-[#181F18]/92 lg:backdrop-blur-md border-b border-[#A3AC96]/20 shadow-[0_8px_32px_rgba(12,18,12,0.65)]'
      }`}
    >
      <div
        ref={headerBarRef}
        className={`site-container relative flex items-center justify-between gap-4 sm:gap-6 transition-[padding] duration-300 ${
          !isScrolled && !isInteriorPage ? 'py-3.5 sm:py-4' : 'py-2 sm:py-2.5'
        }`}
      >
        {/* Mobile & Tablet Left: Navigation Drawer Toggle */}
        <button
          ref={menuButtonRef}
          type="button"
          onClick={handleToggleMobileMenu}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className={`xl:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors cursor-pointer shrink-0 focus-ring ${
            useLightSurface
              ? 'border-[#394638]/25 bg-[#ECE9DF] text-[#394638] hover:bg-[#A3AC96]/35'
              : 'border-[#A3AC96]/30 bg-[#212A21]/80 text-[#F7F5EE] hover:border-[#B9A36A]/60 hover:bg-[#394638]'
          }`}
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>

        {/* Zone 1: Centered on Mobile/Tablet (< xl), Left-Aligned on Desktop (xl+) */}
        <BrandLogo
          theme={useLightSurface ? 'light' : 'dark'}
          href={isInteriorPage ? '/' : '#top'}
          className="translate-y-[1px] max-xl:absolute max-xl:left-1/2 max-xl:-translate-x-1/2"
        />

        {/* Zone 2: Center Navigation Links (Desktop) */}
        <nav
          aria-label="Primary section navigation"
          className="hidden xl:flex items-center gap-7 lg:gap-9 text-[12.5px] font-medium tracking-[0.04em]"
        >
          {navigationLinks.map((link) => {
            const isActive = activeSection === link.href;
            return (
              <a
                key={link.label}
                href={link.href}
                aria-current={isActive ? 'location' : undefined}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 focus-ring ${
                  isActive
                    ? useLightSurface
                      ? 'text-[#394638] font-semibold'
                      : 'text-[#FFFFFF] font-semibold'
                    : useLightSurface
                    ? 'text-[#222420]/75 hover:text-[#737B4C]'
                    : 'text-[#F7F5EE]/75 hover:text-[#B9A36A]'
                }`}
              >
                {link.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-0.5 left-0 right-0 h-[2px] rounded-full transition-all duration-300 ${
                      useLightSurface ? 'bg-[#737B4C]' : 'bg-[#B9A36A]'
                    }`}
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Theme Switcher (Light / Dark) + Book Now Pill CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <a
            href={BUSINESS_INFO.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`relative overflow-hidden hidden sm:inline-flex items-center justify-center gap-2 h-9 px-4 rounded-full border text-xs font-semibold tracking-[0.06em] transition-all group focus-ring ${
              useLightSurface
                ? 'border-[#737B4C] bg-[#737B4C] text-[#FFFFFF] hover:bg-[#394638] hover:border-[#394638] shadow-[0_4px_16px_rgba(57,70,56,0.2)]'
                : 'border-[#B9A36A]/35 bg-[#737B4C] hover:bg-[#394638] text-[#FFFFFF] shadow-[0_4px_20px_rgba(0,0,0,0.4)]'
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            />
            <Calendar className="w-3.5 h-3.5 text-[#FFFFFF]/90 transition-colors" />
            <span>Booking</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#FFFFFF]/90 group-hover:translate-x-0.5 transition-all" />
          </a>

          {/* Interactive Light / Dark Theme Toggle Button (Right Side) */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
            title={isLight ? 'Switch to Dark Studio theme' : 'Switch to Warm Light theme'}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-full border text-xs font-medium tracking-[0.04em] transition-all cursor-pointer focus-ring ${
              useLightSurface
                ? 'border-[#394638]/25 bg-[#ECE9DF] text-[#394638] hover:bg-[#A3AC96]/35'
                : 'border-[#A3AC96]/30 bg-[#212A21]/80 text-[#F7F5EE] hover:border-[#B9A36A]/60 hover:bg-[#394638]'
            }`}
          >
            {isLight ? (
              <Moon className="w-4 h-4 shrink-0 text-[#394638]" />
            ) : (
              <Sun className="w-4 h-4 shrink-0 text-[#B9A36A]" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Backdrop & Drawer */}
      {mobileMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 top-[var(--salon-header-h)] bg-[#181F18]/65 backdrop-blur-xs z-[99] xl:hidden animate-fade-in"
          />
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile section navigation"
            className={`relative z-[100] xl:hidden max-h-[calc(100dvh-var(--salon-header-h))] overflow-y-auto border-b px-5 pt-3 pb-6 shadow-2xl transition-all ${
              useLightSurface
                ? 'bg-[#F7F5EE]/98 border-[#A3AC96]/45 text-[#222420]'
                : 'bg-[#181F18]/98 border-[#A3AC96]/25 text-[#F7F5EE]'
            }`}
          >
            <ul className="flex flex-col space-y-1">
              {navigationLinks.map((link, idx) => {
                const isActive = activeSection === link.href;
                return (
                  <li key={link.label}>
                    <a
                      ref={idx === 0 ? firstMobileLinkRef : undefined}
                      href={link.href}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between min-h-[44px] px-3 py-2.5 text-sm font-medium rounded-lg transition-colors focus-ring ${
                        isActive
                          ? useLightSurface
                            ? 'bg-[#737B4C]/12 text-[#394638] font-semibold'
                            : 'bg-[#394638] text-[#F7F5EE] font-semibold'
                          : useLightSurface
                          ? 'text-[#222420] hover:bg-[#394638]/8'
                          : 'text-[#F7F5EE] hover:bg-[#394638]/55'
                      }`}
                    >
                      <span>{link.label}</span>
                      <span aria-hidden="true" className="opacity-55 text-xs font-mono">0{idx + 1}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 pt-3 border-t border-current/15 flex flex-col sm:flex-row gap-2.5">
              <a
                href={BUSINESS_INFO.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] bg-[#737B4C] hover:bg-[#394638] text-[#FFFFFF] border border-[#737B4C] rounded-full transition-colors whitespace-nowrap focus-ring shadow-[0_4px_16px_rgba(57,70,56,0.28)]"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Booking</span>
              </a>
              <a
                href={BUSINESS_INFO.phoneHref}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex-1 min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] border rounded-full transition-colors whitespace-nowrap focus-ring ${
                  useLightSurface
                    ? 'border-[#394638]/35 text-[#394638] hover:border-[#394638] hover:bg-[#ECE9DF]'
                    : 'border-[#A3AC96]/40 text-[#F7F5EE] hover:border-[#B9A36A]'
                }`}
              >
                Call {BUSINESS_INFO.phoneDisplay}
              </a>
            </div>
          </nav>
        </>
      )}
    </header>
  );
};
