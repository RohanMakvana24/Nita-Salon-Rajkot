'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Minus, PhoneCall } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { SALON_FAQS, SalonFaqItem } from '../data/salonFaqs';
import { BUSINESS_INFO } from '../data/barbershopData';
import { useTheme } from '../hooks/useActivity';
import { BlurRevealHeading } from './ui/blur-reveal-heading';

type FaqCategory = 'all' | SalonFaqItem['category'];

const FAQ_CATEGORIES: { id: FaqCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'booking', label: 'Booking' },
  { id: 'services', label: 'Services' },
  { id: 'hygiene', label: 'Hygiene' },
  { id: 'location', label: 'Location' },
];

export const FaqSection: React.FC = () => {
  const theme = useTheme();
  const isLight = theme === 'light';
  const [category, setCategory] = useState<FaqCategory>('all');
  const [openId, setOpenId] = useState<string | null>(SALON_FAQS[0]?.id ?? null);

  const visibleFaqs = useMemo(() => {
    if (category === 'all') return SALON_FAQS;
    return SALON_FAQS.filter((item) => item.category === category);
  }, [category]);

  const handleCategoryChange = (next: FaqCategory) => {
    setCategory(next);
    const first = next === 'all' ? SALON_FAQS[0] : SALON_FAQS.find((f) => f.category === next);
    setOpenId(first?.id ?? null);
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: SALON_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="relative py-20 md:py-28 border-b transition-colors duration-300"
      style={{
        backgroundColor: isLight ? '#F7F5EE' : '#181F18',
        borderColor: isLight ? 'rgba(57, 70, 56, 0.14)' : 'rgba(163, 172, 150, 0.18)',
      }}
    >
      <div className="site-container relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Sticky Column: Title, Category Filters & Concierge Card */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="inline-flex items-center gap-2.5 mb-3">
              <span className={`h-[1px] w-7 ${isLight ? 'bg-[#79543C]' : 'bg-[#B9A36A]'}`} />
              <p
                className={`font-mono text-xs uppercase tracking-[0.26em] ${
                  isLight ? 'text-[#79543C]' : 'text-[#B9A36A]'
                }`}
              >
                EVERYTHING YOU NEED TO KNOW
              </p>
            </div>

            <BlurRevealHeading
              id="faq-heading"
              className={`font-display uppercase text-4xl sm:text-5xl md:text-[3.25rem] tracking-[-0.01em] leading-[1.02] ${
                isLight ? 'text-[#222420]' : 'text-[#F7F5EE]'
              }`}
              segments={[
                { text: 'FREQUENTLY ASKED' },
                { text: 'QUESTIONS', className: isLight ? 'text-[#737B4C]' : 'text-[#B9A36A]' },
              ]}
            />

            <p
              className={`mt-4 text-sm sm:text-base leading-relaxed max-w-md ${
                isLight ? 'text-[#545A4F]' : 'text-[#A3AC96]'
              }`}
            >
              Quick answers on bridal trials, hair &amp; skin treatments, hygiene, and booking at Nita’s Salon, Rajkot.
            </p>

            {/* Category Filter Pills */}
            <div
              role="tablist"
              aria-label="Filter FAQs by topic"
              className="mt-6 flex flex-wrap gap-2"
            >
              {FAQ_CATEGORIES.map((tab) => {
                const isActive = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    onClick={() => handleCategoryChange(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-[0.04em] transition-all cursor-pointer focus-ring ${
                      isActive
                        ? isLight
                          ? 'bg-[#737B4C] text-[#FFFFFF] shadow-[0_4px_12px_rgba(57,70,56,0.22)]'
                          : 'bg-[#737B4C] text-[#FFFFFF] border border-[#B9A36A]/40 shadow-[0_4px_14px_rgba(0,0,0,0.4)]'
                        : isLight
                        ? 'bg-[#FFFFFF] text-[#545A4F] border border-[#394638]/15 hover:text-[#222420] hover:border-[#737B4C]'
                        : 'bg-[#212A21] text-[#A3AC96] border border-[#A3AC96]/20 hover:text-[#F7F5EE] hover:border-[#B9A36A]/45'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Direct Concierge Box */}
            <div
              className={`mt-8 p-6 rounded-2xl border transition-colors ${
                isLight
                  ? 'bg-[#FFFFFF] border-[#394638]/14 shadow-[0_8px_24px_rgba(34,36,32,0.05)]'
                  : 'bg-[#212A21] border-[#A3AC96]/20'
              }`}
            >
              <p
                className={`font-display text-lg font-bold leading-snug ${
                  isLight ? 'text-[#222420]' : 'text-[#F7F5EE]'
                }`}
              >
                Still have a specific question?
              </p>
              <p
                className={`mt-1.5 text-xs sm:text-sm leading-relaxed ${
                  isLight ? 'text-[#545A4F]' : 'text-[#A3AC96]'
                }`}
              >
                Message our stylists directly on WhatsApp or call us for instant slot &amp; bridal consultation details.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href={BUSINESS_INFO.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-10 items-center justify-center gap-2 px-5 py-2.5 rounded-full font-semibold text-xs uppercase tracking-wider transition-colors focus-ring ${
                    isLight
                      ? 'bg-[#737B4C] hover:bg-[#394638] text-[#FFFFFF]'
                      : 'bg-[#737B4C] hover:bg-[#394638] text-[#FFFFFF] border border-[#B9A36A]/35'
                  }`}
                >
                  <FaWhatsapp size={15} />
                  <span>WhatsApp Us</span>
                </a>
                <a
                  href={BUSINESS_INFO.phoneHref}
                  className={`inline-flex min-h-10 items-center justify-center gap-2 px-5 py-2.5 rounded-full border font-semibold text-xs uppercase tracking-wider transition-colors focus-ring ${
                    isLight
                      ? 'bg-[#ECE9DF] hover:bg-[#E1DDD0] text-[#394638] border-[#394638]/20'
                      : 'bg-[#2B362B] hover:bg-[#394638] text-[#F7F5EE] border-[#A3AC96]/25'
                  }`}
                >
                  <PhoneCall size={14} />
                  <span>Call Salon</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Numbered Editorial Accordion */}
          <div className="lg:col-span-7 space-y-3">
            {visibleFaqs.map((faq, idx) => {
              const isOpen = openId === faq.id;
              const num = String(idx + 1).padStart(2, '0');
              return (
                <div
                  key={faq.id}
                  className={`rounded-2xl border transition-all duration-300 ${
                    isOpen
                      ? isLight
                        ? 'bg-[#FFFFFF] border-[#737B4C]/45 shadow-[0_12px_30px_-12px_rgba(57,70,56,0.14)]'
                        : 'bg-[#212A21] border-[#B9A36A]/40 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.55)]'
                      : isLight
                      ? 'bg-[#FFFFFF]/80 border-[#394638]/12 hover:bg-[#FFFFFF] hover:border-[#737B4C]/30'
                      : 'bg-[#212A21]/70 border-[#A3AC96]/16 hover:border-[#A3AC96]/32'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenId((prev) => (prev === faq.id ? null : faq.id))}
                    aria-expanded={isOpen}
                    className="w-full flex items-start justify-between gap-4 p-5 sm:p-6 text-left cursor-pointer focus-ring rounded-2xl"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <span
                        className={`font-mono text-xs font-semibold pt-1 shrink-0 ${
                          isOpen
                            ? isLight
                              ? 'text-[#737B4C]'
                              : 'text-[#B9A36A]'
                            : isLight
                            ? 'text-[#545A4F]/75'
                            : 'text-[#A3AC96]/70'
                        }`}
                      >
                        {num}
                      </span>
                      <span
                        className={`font-display text-base sm:text-lg font-semibold leading-snug transition-colors ${
                          isOpen
                            ? isLight
                              ? 'text-[#222420]'
                              : 'text-[#F7F5EE]'
                            : isLight
                            ? 'text-[#222420]/90'
                            : 'text-[#F7F5EE]/90'
                        }`}
                      >
                        {faq.question}
                      </span>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isOpen
                          ? isLight
                            ? 'bg-[#737B4C] text-[#FFFFFF]'
                            : 'bg-[#737B4C] text-[#FFFFFF] border border-[#B9A36A]/40'
                          : isLight
                          ? 'bg-[#ECE9DF] text-[#394638]'
                          : 'bg-[#2B362B] text-[#F7F5EE]'
                      }`}
                    >
                      {isOpen ? <Minus size={15} /> : <Plus size={15} />}
                    </span>
                  </button>

                  {/* Smooth Grid-Row Accordion Body */}
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div
                        className={`px-5 sm:px-6 pb-5 sm:pb-6 pl-[3.25rem] sm:pl-[3.5rem] text-xs sm:text-sm leading-relaxed ${
                          isLight ? 'text-[#545A4F]' : 'text-[#A3AC96]'
                        }`}
                      >
                        <p>{faq.answer}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Structured Data for Google FAQ Rich Snippets */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
      />
    </section>
  );
};
