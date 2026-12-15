'use client';

import { useCallback } from 'react';
import { BUSINESS_INFO } from '../data/barbershopData';
import { HeroSection as BridalStudio } from './bridal-studio/HeroSection';

export function HeroSection({ revealed = true }: { revealed?: boolean }) {
  const openContact = useCallback((note = '') => {
    const url = new URL(BUSINESS_INFO.bookingUrl);
    url.searchParams.set('text', ["Hi, I'd like to plan my bridal look at Nita's Salon.", note].filter(Boolean).join(' '));
    window.open(url.toString(), '_blank', 'noopener,noreferrer');
  }, []);

  return <BridalStudio onOpenContact={openContact} revealToken={revealed ? 1 : 0} />;
}
