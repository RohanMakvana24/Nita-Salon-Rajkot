import type { Palette6, PricingGroup } from '../components/ui/components-pricings-pricing-6';
import { NITA_SALONIST_PROFILE } from './nitaSalonist';

type IncludedService = readonly [name: string, quantity: number, minutes: number, listedValue: number];

type SalonistPackage = {
  id: number;
  name: string;
  price: number;
  validity: string;
  services: readonly IncludedService[];
};

export interface PackageServiceEntry {
  id: string;
  name: string;
  quantity: number;
  minutes: number;
  totalMinutes: number;
  durationLabel: string;
  listedValue: number;
  listedValueLabel: string;
}

export interface PackageCardVisualTheme {
  surfaceBg: string;
  surfaceDeep: string;
  borderTint: string;
  accentHex: string;
  accentMutedHex: string;
  timelineColors: readonly string[];
}

export interface SignaturePackageItem {
  id: string;
  numericId: number;
  groupId: string;
  groupLabel: string;
  indexLabel: string;
  name: string;
  priceValue: number;
  priceLabel: string;
  listedTotalValue: number;
  listedTotalLabel: string;
  savingsAmount: number;
  savingsLabel: string;
  savingsPercent: number;
  validity: string;
  totalMinutes: number;
  totalDurationLabel: string;
  serviceCount: number;
  totalSessions: number;
  ctaHref: string;
  theme: PackageCardVisualTheme;
  services: PackageServiceEntry[];
}

export interface SignaturePackageGroup {
  id: string;
  label: string;
  shortLabel: string;
  packages: SignaturePackageItem[];
}

const GROUP_THEMES: Record<string, PackageCardVisualTheme> = {
  december: {
    surfaceBg: '#273426',
    surfaceDeep: '#1A2419',
    borderTint: 'rgba(226, 203, 146, 0.34)',
    accentHex: '#E5CE92',
    accentMutedHex: '#D5DEC8',
    timelineColors: ['#E5CE92', '#8FA165', '#C98A63', '#A7B58B', '#D6B16A', '#737B4C'],
  },
  festive: {
    surfaceBg: '#362921',
    surfaceDeep: '#241B15',
    borderTint: 'rgba(232, 198, 134, 0.36)',
    accentHex: '#ECD294',
    accentMutedHex: '#E2D6C8',
    timelineColors: ['#ECD294', '#C47E5A', '#8FA165', '#D6A662', '#9DB39B', '#B66F52'],
  },
  combos: {
    surfaceBg: '#23322E',
    surfaceDeep: '#17221F',
    borderTint: 'rgba(222, 204, 150, 0.34)',
    accentHex: '#E2CE94',
    accentMutedHex: '#CAD8D2',
    timelineColors: ['#E2CE94', '#6E9A8B', '#A3B678', '#C98F6B', '#88AA9D', '#D2B572'],
  },
  'multi-visit': {
    surfaceBg: '#252B33',
    surfaceDeep: '#191E24',
    borderTint: 'rgba(224, 202, 146, 0.34)',
    accentHex: '#E4CD92',
    accentMutedHex: '#CFD6DF',
    timelineColors: ['#E4CD92', '#7E96AC', '#8FA165', '#C9926E', '#97ADBC', '#D1B46C'],
  },
};

// Nita’s Salonist package catalog, checked 2026-11-28.
const PACKAGE_CATALOG: {
  id: string;
  label: string;
  shortLabel: string;
  palette: Palette6;
  offers: SalonistPackage[];
}[] = [
  {
    id: 'december',
    label: 'December & Christmas',
    shortLabel: 'December',
    palette: 'rose',
    offers: [
      {
        id: 73475,
        name: 'December Offer',
        price: 599,
        validity: '39 days',
        services: [
          ['Deluxe Hair And Beard', 1, 60, 1000],
          ['De-tan Face', 1, 45, 700],
          ['Head Massage Men', 1, 15, 350],
        ],
      },
      {
        id: 73476,
        name: 'December Offer 2',
        price: 899,
        validity: '39 days',
        services: [
          ['Deluxe Hair And Beard', 1, 60, 1000],
          ['De-tan Face', 1, 45, 700],
          ['De-tan Cleanup (4 Steps)', 1, 30, 1700],
        ],
      },
      {
        id: 73477,
        name: 'December Offer 3',
        price: 1099,
        validity: '39 days',
        services: [
          ['Deluxe Hair And Beard', 1, 60, 1000],
          ['De-tan Cleanup (4 Steps)', 1, 30, 1700],
          ['Anti Dandruff Treatment', 1, 15, 1500],
        ],
      },
      {
        id: 73478,
        name: 'December Offer 4',
        price: 1399,
        validity: '39 days',
        services: [
          ['Pasta And Love Hair & Beard', 1, 90, 1300],
          ['Hair Color Global', 1, 60, 10000],
        ],
      },
      {
        id: 73501,
        name: 'Christmas Offer',
        price: 4999,
        validity: '37 days',
        services: [
          ['Luxe Radiance Facial', 1, 15, 3200],
          ['Advance Pro Body Relaxation', 1, 60, 3500],
          ['Essential Mani', 1, 30, 600],
          ['Essential Pedi', 1, 30, 800],
          ['Roll On Wax Hands', 1, 30, 500],
          ['Oil Massage NS', 1, 60, 800],
        ],
      },
    ],
  },
  {
    id: 'festive',
    label: 'Festive Offers',
    shortLabel: 'Festive',
    palette: 'amber',
    offers: [
      {
        id: 73165,
        name: 'Diwali Offer',
        price: 1899,
        validity: '20 days',
        services: [
          ["Barber's Hair Cut", 1, 60, 400],
          ['Beard Trim & Shape', 1, 35, 450],
          ['Pre-Hair Wash', 1, 70, 249],
          ['Styling Any Blow Dry NS', 1, 55, 350],
          ['Customized Facial', 1, 90, 8000],
          ['Basic Hair Spa', 1, 60, 1000],
        ],
      },
      {
        id: 73189,
        name: 'Diwali 2026',
        price: 2199,
        validity: '8 days',
        services: [
          ['Luxe Radiance Facial', 1, 15, 3200],
          ['Lipo Wax Hands', 1, 15, 400],
          ['Lipo Wax Half Legs', 1, 30, 500],
          ['Essential Pedi', 1, 30, 800],
        ],
      },
      {
        id: 70851,
        name: '999 Navaratri Combo',
        price: 999,
        validity: '25 days',
        services: [
          ['Lipo Wax Hands', 1, 15, 400],
          ['Lipo Wax Half Legs', 1, 30, 500],
          ['Basic Hair Spa', 1, 60, 1000],
        ],
      },
      {
        id: 70853,
        name: '1499 Navarati Combo',
        price: 1499,
        validity: '25 days',
        services: [
          ['Haircut', 1, 50, 499],
          ['Basic Hair Spa', 1, 60, 1000],
          ['Clean Up', 1, 15, 1500],
        ],
      },
      {
        id: 67595,
        name: 'Festive Package August 799',
        price: 799,
        validity: '25 days',
        services: [
          ['Hair Wash', 1, 45, 299],
          ['Any Blow Dry Opulence', 1, 30, 400],
          ['Lipo Wax Hands', 1, 15, 400],
          ['De-tan Face', 1, 45, 700],
          ['Express Mani', 1, 15, 350],
        ],
      },
      {
        id: 67596,
        name: 'Festive Package August 1599',
        price: 1599,
        validity: '25 days',
        services: [
          ['Haircut', 1, 50, 499],
          ['Basic Hair Spa', 1, 60, 1000],
          ['Lipo Wax Hands', 1, 15, 400],
          ['Lipo Wax Half Legs', 1, 30, 500],
          ['Essential Mani', 1, 30, 600],
          ['De-tan Cleanup (4 Steps)', 1, 30, 1700],
        ],
      },
      {
        id: 68208,
        name: 'Festive Package August 2799',
        price: 2799,
        validity: '25 days',
        services: [
          ['Premium Hair Wash NS', 1, 60, 550],
          ['Bliss Mani', 1, 30, 1000],
          ['Bliss Pedi', 1, 15, 1200],
          ['Hair Deep Conditioning', 1, 15, 500],
          ['Roll On Wax Hands', 1, 30, 500],
          ['Roll On Wax Under Arms', 1, 20, 160],
          ['Half Hand Enzyme', 1, 15, 500],
          ['Feet Enzyme', 1, 35, 500],
          ['4 Step Back Polishing', 1, 15, 1000],
        ],
      },
      {
        id: 68212,
        name: 'Opulence Festive Offer 1699',
        price: 1699,
        validity: '25 days',
        services: [
          ['Haircut', 1, 50, 499],
          ['Beard Trim & Shape', 1, 35, 450],
          ['Head Massage Men', 1, 15, 350],
          ['Beard Color', 1, 55, 350],
          ['Basic Hair Spa', 1, 60, 1000],
          ['De-tan Face', 1, 45, 700],
          ['Men Cleanup', 1, 15, 700],
          ['Rubber Mask', 1, 15, 1000],
          ['De-tan Neck', 1, 15, 600],
          ['Scalp Addon', 1, 35, 500],
          ['Express Mani', 1, 15, 350],
          ['Barbers Foot Reflexology', 1, 30, 800],
        ],
      },
    ],
  },
  {
    id: 'combos',
    label: 'Salon Combos',
    shortLabel: 'Combos',
    palette: 'teal',
    offers: [
      {
        id: 70320,
        name: '1000 Combo',
        price: 1000,
        validity: '25 days',
        services: [
          ['Haircut', 1, 50, 499],
          ['Deluxe Hair And Beard', 1, 60, 1000],
          ['Head Massage Men', 1, 15, 350],
        ],
      },
      {
        id: 70319,
        name: '1500 Combo',
        price: 1500,
        validity: '25 days',
        services: [
          ['Haircut', 1, 50, 499],
          ['Beard Trim & Shape', 1, 35, 450],
          ['De-tan Face', 1, 45, 700],
          ['Scalp Addon', 1, 35, 500],
        ],
      },
      {
        id: 70318,
        name: '2000 Combo',
        price: 2000,
        validity: '25 days',
        services: [
          ["Barber's Hair Cut", 1, 60, 400],
          ['Deluxe Hair And Beard', 1, 60, 1000],
          ['Essential Pedi', 1, 30, 800],
          ['Hair Spa With Infusion NS', 1, 60, 1500],
          ['Clean Up', 1, 15, 1500],
        ],
      },
      {
        id: 47230,
        name: '2100/-',
        price: 2100,
        validity: '1 month',
        services: [
          ['Creative Haircut NS', 1, 60, 650],
          ['Oil Massage NS', 1, 60, 800],
          ['De-tan Cleanup (4 Steps)', 1, 30, 1700],
          ['Lipo Wax Hands', 1, 15, 400],
          ['Premium Hair Wash NS', 1, 60, 550],
          ['Barbers Express Mani', 1, 25, 400],
          ['Barbers Express Pedi', 1, 25, 400],
          ['Basic Hair Spa', 1, 60, 1000],
          ['Foot Reflexology NS', 1, 30, 1000],
        ],
      },
      {
        id: 63314,
        name: 'May Offers 999 Combo',
        price: 999,
        validity: '25 days',
        services: [
          ['Lipo Wax Hands', 1, 15, 400],
          ['De-tan Face', 1, 45, 700],
          ['Express Mani', 1, 15, 350],
          ['Express Pedi', 1, 15, 350],
          ['Foot Reflexology NS', 1, 30, 1000],
          ['Basic Hair Wash NS', 1, 60, 350],
        ],
      },
      {
        id: 63388,
        name: 'May Offers 1999 Combo',
        price: 1999,
        validity: '25 days',
        services: [
          ['Basic Hair Wash NS', 1, 60, 350],
          ['Basic Hair Spa', 1, 60, 1000],
          ['De-tan Cleanup (4 Steps)', 1, 30, 1700],
          ['Roll On Wax Hands', 1, 30, 500],
          ['Essential Pedi', 1, 30, 800],
          ['De-tan Face', 1, 45, 700],
          ['Underarms Treatment', 1, 175, 750],
        ],
      },
      {
        id: 63389,
        name: 'May Offers 3499 Combo',
        price: 3499,
        validity: '25 days',
        services: [
          ['Premium Hair Wash NS', 1, 60, 550],
          ['Hair Spa With Infusion NS', 1, 60, 1500],
          ['Lipo Wax Hands', 1, 15, 400],
          ['Lipo Wax Half Legs', 1, 30, 500],
          ['Customized Facial', 1, 90, 8000],
          ['Cooling Mask', 1, 65, 499],
          ['Enzyme Face', 1, 35, 800],
          ['Back Polish', 1, 60, 1800],
          ['De-tan Full Back', 1, 45, 1000],
          ['Back Massage', 1, 545, 400],
        ],
      },
    ],
  },
  {
    id: 'multi-visit',
    label: 'Multi-visit Bundles',
    shortLabel: 'Multi-visit',
    palette: 'blue',
    offers: [
      {
        id: 43866,
        name: 'Premium Hair Wash Navratri Offer',
        price: 2200,
        validity: '1 month',
        services: [['Premium Hair Wash NS', 12, 60, 6600]],
      },
      {
        id: 44349,
        name: 'Eyebrow / Bee Upper Lip',
        price: 2000,
        validity: '6 months',
        services: [
          ['Threading Eyebrow Barbers', 7, 20, 700],
          ['Threading Upper Lip', 7, 15, 350],
          ['Forehead Bee Wax', 7, 20, 840],
        ],
      },
      {
        id: 44351,
        name: 'Lipo Only Hand',
        price: 2000,
        validity: '6 months',
        services: [['Lipo Wax Hands', 7, 15, 2800]],
      },
      {
        id: 44845,
        name: 'Pre. Mani-Pedi',
        price: 10800,
        validity: '7 months',
        services: [['Premium Mani Pedi', 4, 60, 10800]],
      },
    ],
  },
];

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatPackageINR(amount: number): string {
  return rupees.format(amount);
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return [hours && `${hours} hr`, remainder && `${remainder} min`].filter(Boolean).join(' ');
}

export const SIGNATURE_PACKAGE_GROUPS: SignaturePackageGroup[] = PACKAGE_CATALOG.map(
  ({ id, label, shortLabel, offers }) => {
    const theme = GROUP_THEMES[id] ?? GROUP_THEMES.december;

    return {
      id,
      label,
      shortLabel,
      packages: offers.map((offer, idx) => {
        const services: PackageServiceEntry[] = offer.services.map(
          ([name, quantity, minutes, listedValue], sIdx) => ({
            id: `${offer.id}-svc-${sIdx}`,
            name,
            quantity,
            minutes,
            totalMinutes: minutes * quantity,
            durationLabel: formatDuration(minutes),
            listedValue,
            listedValueLabel: rupees.format(listedValue),
          })
        );

        const listedTotalValue = services.reduce((acc, s) => acc + s.listedValue, 0);
        const totalMinutes = services.reduce((acc, s) => acc + s.minutes, 0);
        const totalSessions = services.reduce((acc, s) => acc + s.quantity, 0);
        const savingsAmount = Math.max(0, listedTotalValue - offer.price);
        const savingsPercent =
          listedTotalValue > 0 ? Math.round((savingsAmount / listedTotalValue) * 100) : 0;

        return {
          id: `salonist-${offer.id}`,
          numericId: offer.id,
          groupId: id,
          groupLabel: label,
          indexLabel: String(idx + 1).padStart(2, '0'),
          name: offer.name,
          priceValue: offer.price,
          priceLabel: rupees.format(offer.price),
          listedTotalValue,
          listedTotalLabel: rupees.format(listedTotalValue),
          savingsAmount,
          savingsLabel: rupees.format(savingsAmount),
          savingsPercent,
          validity: offer.validity,
          totalMinutes,
          totalDurationLabel: formatDuration(totalMinutes),
          serviceCount: services.length,
          totalSessions,
          ctaHref: NITA_SALONIST_PROFILE,
          theme,
          services,
        };
      }),
    };
  }
);

export const ALL_SIGNATURE_PACKAGES: SignaturePackageItem[] = SIGNATURE_PACKAGE_GROUPS.flatMap(
  (group) => group.packages
);

export const PACKAGE_GROUPS: PricingGroup[] = PACKAGE_CATALOG.map(({ id, label, palette, offers }) => ({
  id,
  label,
  plans: offers.map((offer) => {
    const serviceTypes = offer.services.length;
    const visits = offer.services.reduce((total, [, quantity]) => total + quantity, 0);

    return {
      id: `salonist-${offer.id}`,
      name: offer.name,
      description: `${serviceTypes} ${serviceTypes === 1 ? 'service type' : 'service types'}${visits > serviceTypes ? ` · ${visits} total service sessions` : ''}`,
      palette,
      price: rupees.format(offer.price),
      priceNote: `Listed validity · ${offer.validity}`,
      ctaLabel: 'View on Salonist',
      ctaHref: NITA_SALONIST_PROFILE,
      features: offer.services.map(([name, quantity, minutes, listedValue]) => ({
        name,
        quantity,
        duration: formatDuration(minutes),
        listedValue: rupees.format(listedValue),
      })),
    };
  }),
}));
