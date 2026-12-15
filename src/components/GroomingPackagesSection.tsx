'use client';

import React from 'react';
import Pricing6 from './ui/components-pricings-pricing-6';
import { PACKAGE_GROUPS } from '../data/salonPackages';
import { useTheme } from '../hooks/useActivity';

export const GroomingPackagesSection: React.FC = () => {
  const theme = useTheme();
  const isLight = theme === 'light';

  return (
    <section
      id="packages"
      aria-labelledby="packages-heading"
      className={`relative w-full overflow-x-clip py-16 md:py-24 border-b transition-colors duration-300 ${
        isLight
          ? 'bg-[#F7F5EE] border-[#A3AC96]/45'
          : 'bg-[#181F18] border-[#A3AC96]/20'
      }`}
    >
      <div className="site-container mx-auto max-w-[1200px]">
        <Pricing6
          title="Signature Packages"
          subtitle="Explore what’s included in each bundle. To confirm current availability, open the salon’s listing and choose Packages."
          groups={PACKAGE_GROUPS}
        />
      </div>
    </section>
  );
};
