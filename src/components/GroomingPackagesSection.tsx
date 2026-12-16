'use client';

import React, { useMemo, useState } from 'react';
import {
  SIGNATURE_PACKAGE_GROUPS,
  SignaturePackageItem,
} from '../data/salonPackages';
import { useTheme } from '../hooks/useActivity';
import { BlurRevealHeading } from './ui/blur-reveal-heading';
import { PackageCardDeck } from './packages/PackageCardDeck';
import { PackageWorkbench } from './packages/PackageWorkbench';

type BudgetFilter = 'all' | 'under-1500' | 'premium';

const BUDGET_FILTERS: { id: BudgetFilter; label: string }[] = [
  { id: 'all', label: 'All Rates' },
  { id: 'under-1500', label: 'Under ₹1,500' },
  { id: 'premium', label: '₹1,500+' },
];

export const GroomingPackagesSection: React.FC = () => {
  const theme = useTheme();
  const isLight = theme === 'light';

  const [activeGroupId, setActiveGroupId] = useState<string>(
    SIGNATURE_PACKAGE_GROUPS[0]?.id ?? 'december'
  );
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>('all');
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const activeGroup = useMemo(
    () =>
      SIGNATURE_PACKAGE_GROUPS.find((group) => group.id === activeGroupId) ??
      SIGNATURE_PACKAGE_GROUPS[0],
    [activeGroupId]
  );

  const budgetCounts = useMemo(() => {
    const list = activeGroup?.packages ?? [];
    return {
      all: list.length,
      'under-1500': list.filter((p) => p.priceValue < 1500).length,
      premium: list.filter((p) => p.priceValue >= 1500).length,
    };
  }, [activeGroup]);

  const visiblePackages: SignaturePackageItem[] = useMemo(() => {
    const list = activeGroup?.packages ?? [];
    if (budgetFilter === 'under-1500') {
      const under = list.filter((p) => p.priceValue < 1500);
      return under.length > 0 ? under : list;
    }
    if (budgetFilter === 'premium') {
      const premium = list.filter((p) => p.priceValue >= 1500);
      return premium.length > 0 ? premium : list;
    }
    return list;
  }, [activeGroup, budgetFilter]);

  const safeIndex = Math.min(activeIndex, Math.max(0, visiblePackages.length - 1));
  const activePackage = visiblePackages[safeIndex] ?? visiblePackages[0];

  const handleGroupChange = (groupId: string) => {
    setActiveGroupId(groupId);
    setBudgetFilter('all');
    setActiveIndex(0);
  };

  const handleBudgetChange = (nextBudget: BudgetFilter) => {
    setBudgetFilter(nextBudget);
    setActiveIndex(0);
  };

  const mutedText = isLight ? 'text-[#545A4F]' : 'text-[#A3AC96]';

  return (
    <section
      id="packages"
      aria-labelledby="packages-heading"
      className={`relative w-full overflow-x-clip border-b py-20 md:py-28 transition-colors duration-300 ${
        isLight
          ? 'bg-[#F7F5EE] border-[#394638]/14 text-[#222420]'
          : 'bg-[#181F18] border-[#E2CB92]/16 text-[#FFFFFF]'
      }`}
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        {/* Top Editorial Heading & Interactive Category + Budget Controls */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p
              className={`font-mono text-[11px] font-semibold uppercase tracking-[0.22em] ${
                isLight ? 'text-[#737B4C]' : 'text-[#E2CB92]'
              }`}
            >
              Curated Salonist Bundles · Kotecha Chowk
            </p>
            <div className="mt-2.5">
              <BlurRevealHeading
                id="packages-heading"
                segments={[
                  { text: 'SIGNATURE' },
                  { text: 'PACKAGES', accent: true },
                ]}
                className="font-display text-4xl sm:text-5xl md:text-[3.5rem] font-semibold tracking-[-0.035em] leading-[1.02] [text-wrap:balance]"
              />
            </div>
            <p className={`mt-3 max-w-[54ch] text-sm sm:text-[15px] leading-relaxed ${mutedText}`}>
              Flip through our stacked atelier passes, inspect real treatment durations, pin your priority services, or compare any two bundles side by side.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:items-end">
            {/* Category Tabs */}
            <div
              role="tablist"
              aria-label="Package categories"
              className={`inline-flex flex-wrap items-center gap-1 rounded-xl border p-1 self-start lg:self-end ${
                isLight
                  ? 'border-[#394638]/14 bg-[#EFECE3]'
                  : 'border-[#E2CB92]/20 bg-[#202920]'
              }`}
            >
              {SIGNATURE_PACKAGE_GROUPS.map((group) => {
                const isSelected = group.id === activeGroup.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleGroupChange(group.id)}
                    className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-ring ${
                      isSelected
                        ? isLight
                          ? 'bg-[#394638] text-[#FFFFFF] shadow-xs'
                          : 'bg-[#E2CB92] text-[#181F18] shadow-xs'
                        : isLight
                          ? 'text-[#394638]/80 hover:text-[#222420]'
                          : 'text-[#C8D0BE] hover:text-[#FFFFFF]'
                    }`}
                  >
                    {group.label}
                  </button>
                );
              })}
            </div>

            {/* Secondary Budget Lens */}
            <div className="flex flex-wrap items-center gap-2 self-start lg:self-end">
              <span className={`font-mono text-[11px] uppercase tracking-[0.14em] ${mutedText}`}>
                Budget:
              </span>
              <div
                role="group"
                aria-label="Filter packages by price tier"
                className="inline-flex items-center gap-1"
              >
                {BUDGET_FILTERS.map((filter) => {
                  const active = budgetFilter === filter.id;
                  const tierCount = budgetCounts[filter.id];
                  const isEmpty = tierCount === 0;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      aria-pressed={active}
                      disabled={isEmpty}
                      onClick={() => handleBudgetChange(filter.id)}
                      className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed focus-ring ${
                        active
                          ? isLight
                            ? 'border-[#394638] bg-[#394638]/8 text-[#222420]'
                            : 'border-[#E2CB92] bg-[#E2CB92]/14 text-[#FFFFFF]'
                          : isLight
                            ? 'border-[#394638]/14 text-[#545A4F] hover:text-[#222420]'
                            : 'border-[#E2CB92]/18 text-[#A3AC96] hover:text-[#FFFFFF]'
                      }`}
                    >
                      {filter.label} · {tierCount}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Main 2-Column Split: 3D Stacked Pass Deck + Interactive Itinerary & Compare Workbench */}
        <div className="mt-10 md:mt-12 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:items-stretch">
          <div className="flex flex-col justify-center">
            <PackageCardDeck
              packages={visiblePackages}
              activeIndex={safeIndex}
              isLight={isLight}
              onSelectIndex={setActiveIndex}
            />
          </div>

          {activePackage && (
            <PackageWorkbench
              pkg={activePackage}
              isLight={isLight}
            />
          )}
        </div>

        {/* Bottom Quick-Jump Filmstrip Index */}
        <div className="mt-10 md:mt-12">
          <div className="flex items-center justify-between gap-4 mb-3">
            <p className={`font-mono text-[11px] uppercase tracking-[0.18em] ${mutedText}`}>
              Quick select in {activeGroup.label} ({visiblePackages.length} bundles)
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Quick select salon package"
            className="flex items-stretch gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {visiblePackages.map((item, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIndex(idx)}
                  className={`flex min-w-[205px] max-w-[240px] shrink-0 flex-col justify-between rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer focus-ring ${
                    isSelected
                      ? isLight
                        ? 'border-[#394638] bg-[#394638] text-[#FFFFFF]'
                        : 'border-[#E2CB92] bg-[#E2CB92] text-[#181F18]'
                      : isLight
                        ? 'border-[#394638]/16 bg-[#FFFFFF] text-[#222420] hover:border-[#394638]/40'
                        : 'border-[#E2CB92]/18 bg-[#202920] text-[#FFFFFF] hover:border-[#E2CB92]/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums opacity-80">
                    <span>{item.indexLabel}</span>
                    <span>{item.totalDurationLabel}</span>
                  </div>
                  <span className="mt-1.5 block truncate font-display text-base font-semibold">
                    {item.name}
                  </span>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2 text-xs font-mono tabular-nums">
                    <span className="font-bold">{item.priceLabel}</span>
                    <span className="opacity-75">
                      {item.savingsPercent > 0 ? `Save ${item.savingsPercent}%` : item.validity}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default GroomingPackagesSection;
