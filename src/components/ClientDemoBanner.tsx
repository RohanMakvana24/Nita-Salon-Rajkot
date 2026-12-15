'use client';

import React, { useState, useEffect } from 'react';
import { Scissors, Check, X, ShieldCheck } from 'lucide-react';

export const ClientDemoBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    // Show banner after short delay on mount
    const timer = setTimeout(() => {
      const isClosed = sessionStorage.getItem('cc-demo-banner-closed');
      if (!isClosed) setDismissed(false);
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem('cc-demo-banner-closed', 'true');
  };

  if (dismissed) return null;

  return (
    <aside
      aria-label="Demo notice for salon owner"
      className="fixed bottom-4 right-4 sm:right-6 z-50 max-w-sm sm:max-w-md bg-[#212A21]/95 text-[#F7F5EE] border border-[#B9A36A]/35 rounded-2xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-md animate-fade-in"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-[#B9A36A]">
          <div className="w-7 h-7 rounded-lg bg-[#394638] border border-[#B9A36A]/30 flex items-center justify-center shrink-0 text-[#F7F5EE]">
            <Scissors size={16} />
          </div>
          <span className="font-mono text-xs uppercase tracking-wider font-bold">
            Demo Preview Mode
          </span>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss notice"
          className="text-[#A3AC96] hover:text-[#F7F5EE] p-1 transition-colors cursor-pointer rounded-lg hover:bg-white/10"
        >
          <X size={16} />
        </button>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[#A3AC96]">
        <strong className="text-[#F7F5EE]">Nita’s Salon Demo:</strong> The layout, speed, and local Rajkot SEO are fully optimized. All images, services, and team details will be updated with your original salon photos and official rates upon your approval!
      </p>

      <div className="mt-3 pt-2.5 border-t border-[#A3AC96]/20 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[11px] text-[#B9A36A] font-medium">
          <Check size={13} />
          100% Ready for WhatsApp Bookings
        </span>
        <button
          type="button"
          onClick={handleDismiss}
          className="px-3 py-1 rounded-full bg-[#737B4C] hover:bg-[#394638] border border-[#B9A36A]/30 text-[11px] font-bold uppercase tracking-wider text-[#FFFFFF] transition-colors cursor-pointer"
        >
          Got it
        </button>
      </div>
    </aside>
  );
};
