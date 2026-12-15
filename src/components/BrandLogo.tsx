import React from 'react';
import Image from 'next/image';
import { ThemeMode } from '../data/barbershopData';

interface BrandLogoProps {
  size?: 'default' | 'lg';
  theme?: ThemeMode;
  className?: string;
  href?: string;
}

/** Brand identity: monogram + wordmark logo. */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'default',
  theme = 'dark',
  className = '',
  href = '#top',
}) => {
  const isLarge = size === 'lg';
  const isLight = theme === 'light';

  return (
    <a
      href={href}
      aria-label={href === '#top' ? "Nita's Salon — Back to top" : "Nita's Salon home"}
      className={`group inline-flex items-center shrink-0 select-none focus-ring ${className}`}
    >
      <span
        className={`relative inline-flex items-center justify-center overflow-hidden transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
          isLarge
            ? 'h-9 sm:h-10 w-[216px] sm:w-[240px]'
            : 'h-7 sm:h-7.5 md:h-8 w-[168px] sm:w-[180px] md:w-[192px]'
        }`}
      >
        <Image
          src="/assets/aistudio/image_c97f946c.png"
          alt="Nita's Salon"
          width={2172}
          height={724}
          priority={!isLarge}
          sizes={isLarge ? '480px' : '384px'}
          referrerPolicy="no-referrer"
          className={`block h-[292%] w-auto max-w-none shrink-0 object-contain ${
            isLight ? '' : 'invert'
          }`}
        />
      </span>
    </a>
  );
};
