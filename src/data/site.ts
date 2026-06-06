/**
 * Site-wide constants: identity, navigation, footer, and SEO defaults.
 * Single source of truth for anything that appears on every page.
 */

export const SITE = {
  name: 'Get My PTO',
  shortName: 'GetMyPTO',
  domain: 'getmypto.com',
  url: 'https://getmypto.com',
  tagline: 'Free PTO calculators for U.S. employees',
  description:
    'Free PTO calculators for accruals, payouts, vacation balances, and paid time off planning. Calculate PTO earned, remaining, accrual rates, and cash-out value in seconds.',
  email: 'hello@getmypto.com',
  locale: 'en_US',
  /** Default Open Graph image (generated into /public). */
  ogImage: '/og/default.png',
  twitter: '@getmypto',
} as const;

export interface NavLink {
  label: string;
  href: string;
}

/** Primary navigation (header). */
export const NAV_LINKS: NavLink[] = [
  { label: 'PTO Calculator', href: '/pto-calculator' },
  { label: 'Accrual', href: '/pto-accrual-calculator' },
  { label: 'Payout', href: '/pto-payout-calculator' },
  { label: 'Hours to Days', href: '/pto-hours-calculator' },
  { label: 'All Calculators', href: '/calculators' },
];

/** Footer link columns. */
export interface FooterColumn {
  title: string;
  links: NavLink[];
}

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: 'Calculators',
    links: [
      { label: 'PTO Calculator', href: '/pto-calculator' },
      { label: 'PTO Accrual Calculator', href: '/pto-accrual-calculator' },
      { label: 'PTO Payout Calculator', href: '/pto-payout-calculator' },
      { label: 'Vacation Accrual Calculator', href: '/vacation-accrual-calculator' },
      { label: 'Vacation Payout Calculator', href: '/vacation-payout-calculator' },
      { label: 'PTO Hours Calculator', href: '/pto-hours-calculator' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'All Calculators', href: '/calculators' },
      { label: 'How PTO Works', href: '/pto-calculator#guide' },
      { label: 'PTO Accrual Rates', href: '/pto-accrual-calculator#guide' },
      { label: 'Hours to Days Chart', href: '/pto-hours-calculator#chart' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Contact', href: '/contact' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms & Conditions', href: '/terms' },
    ],
  },
];
