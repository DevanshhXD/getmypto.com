/**
 * Calculator catalog: metadata, SEO copy, FAQs, examples, and conversion
 * tables. This is the single source of truth that drives the calculator grid,
 * related-calculator links, per-page <head> SEO, and FAQ structured data.
 */

import { hoursToDays, HOURS_PER_WORKDAY, round } from '../lib/calculators';

export type CalculatorId =
  | 'pto'
  | 'pto-accrual'
  | 'pto-payout'
  | 'vacation-accrual'
  | 'vacation-payout'
  | 'pto-hours';

export interface FAQ {
  question: string;
  answer: string;
}

export interface WorkedExample {
  title: string;
  steps: string[];
  result: string;
}

export interface Calculator {
  id: CalculatorId;
  slug: string;
  /** Short label for nav, cards, related lists. */
  name: string;
  /** On-page H1. */
  h1: string;
  /** <title> contents (≤ 60 chars ideal). */
  metaTitle: string;
  /** <meta name="description"> (≤ 158 chars ideal). */
  metaDescription: string;
  /** One-line value prop for cards. */
  tagline: string;
  /** Longer description for hero/intro. */
  intro: string;
  /** Inline SVG path data (24×24 viewBox, stroke icon). */
  icon: string;
  /** IDs of related calculators to surface at the bottom of the page. */
  related: CalculatorId[];
  faqs: FAQ[];
  examples: WorkedExample[];
}

/* ---------------------------------------------------------------------------
 * Shared FAQs reused across pages (kept DRY but each page curates its own set)
 * ------------------------------------------------------------------------- */

const FAQ_PTO_FORMULA: FAQ = {
  question: 'What is the formula for PTO?',
  answer:
    'The core PTO formula is: PTO accrued = accrual rate per pay period × number of pay periods worked. Your accrual rate is your annual PTO allowance divided by the number of pay periods in a year. For example, 80 hours of PTO per year paid bi-weekly is 80 ÷ 26 = 3.08 hours of PTO earned each pay period. To find your current balance, add any carried-over hours and subtract the PTO you have already used.',
};

const FAQ_CALCULATE_PTO: FAQ = {
  question: 'How can I calculate my PTO?',
  answer:
    'To calculate your PTO, start with your accrual rate (the hours of PTO you earn each pay period), multiply it by the number of pay periods you have completed, add any balance carried over from last year, then subtract the hours you have already used. The result is your current available PTO balance. Our PTO Calculator does this automatically once you enter your accrual rate, pay periods, carryover, and used hours.',
};

const FAQ_HOUR_WORTH: FAQ = {
  question: 'What is 1 hour of PTO worth?',
  answer:
    'One hour of PTO is worth one hour of your regular pay. If you earn $25 per hour, one hour of PTO is worth $25 before taxes. In terms of time off, one hour of PTO equals one-eighth of a standard 8-hour workday, so 8 hours of PTO equals one full day off.',
};

/* ---------------------------------------------------------------------------
 * The catalog
 * ------------------------------------------------------------------------- */

export const CALCULATORS: Calculator[] = [
  {
    id: 'pto',
    slug: 'pto-calculator',
    name: 'PTO Calculator',
    h1: 'PTO Calculator',
    metaTitle: 'PTO Calculator — Calculate PTO Earned & Remaining',
    metaDescription:
      'Free PTO calculator. Find your PTO earned and PTO remaining from your accrual rate, pay periods, carryover, and hours used. Instant, accurate results.',
    tagline: 'Calculate PTO earned and remaining.',
    intro:
      'Find out exactly how much paid time off you have earned and how much you have left. Enter your accrual rate, the pay periods completed, any carryover, and the PTO you have used to see your live balance.',
    icon: 'M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
    related: ['pto-accrual', 'pto-payout', 'pto-hours'],
    faqs: [
      FAQ_CALCULATE_PTO,
      FAQ_PTO_FORMULA,
      {
        question: 'What is the difference between PTO earned and PTO remaining?',
        answer:
          'PTO earned is the total paid time off you have accrued so far this year (plus any carryover). PTO remaining is what is left after subtracting the hours you have already used or scheduled. Earned tells you how much you have banked; remaining tells you how much you can still take.',
      },
      {
        question: 'Does PTO include sick leave and vacation?',
        answer:
          'It depends on your employer. Paid time off (PTO) is often a single combined bank that covers vacation, personal, and sometimes sick days. Other employers keep vacation and sick leave in separate buckets. Check your employee handbook to confirm what your PTO balance includes.',
      },
      {
        question: 'How do I calculate PTO for a salaried employee?',
        answer:
          'Salaried employees usually accrue PTO the same way hourly employees do — a fixed number of hours each pay period based on an annual allowance. Divide your annual PTO hours by your number of pay periods to get the per-period rate, then multiply by periods worked. The PTO Calculator handles this directly.',
      },
      FAQ_HOUR_WORTH,
    ],
    examples: [
      {
        title: 'Bi-weekly employee, mid-year balance',
        steps: [
          'Annual PTO allowance: 120 hours, paid bi-weekly (26 pay periods).',
          'Accrual rate = 120 ÷ 26 = 4.62 hours per pay period.',
          'Pay periods completed this year: 13.',
          'Earned = 4.62 × 13 = 60 hours.',
          'Carryover from last year: 16 hours. Used so far: 24 hours.',
        ],
        result: 'Remaining balance = 16 + 60 − 24 = 52 hours (6.5 days).',
      },
      {
        title: 'Monthly accrual, no carryover',
        steps: [
          'Annual PTO allowance: 96 hours, paid monthly (12 periods).',
          'Accrual rate = 96 ÷ 12 = 8 hours per month.',
          'Months completed: 5. Earned = 8 × 5 = 40 hours.',
          'Used so far: 8 hours. No carryover.',
        ],
        result: 'Remaining balance = 0 + 40 − 8 = 32 hours (4 days).',
      },
    ],
  },

  {
    id: 'pto-accrual',
    slug: 'pto-accrual-calculator',
    name: 'PTO Accrual Calculator',
    h1: 'PTO Accrual Calculator',
    metaTitle: 'PTO Accrual Calculator — Weekly, Biweekly & Monthly',
    metaDescription:
      'Calculate your PTO accrual rate per pay period. See weekly, bi-weekly, semi-monthly, and monthly accrual from your annual PTO hours. Free and instant.',
    tagline: 'Weekly, bi-weekly, semi-monthly & monthly accrual.',
    intro:
      'See exactly how much PTO you earn each pay period. Enter your annual PTO allowance and we will break down your accrual rate for weekly, bi-weekly, semi-monthly, and monthly pay schedules — plus how much you earn per hour worked.',
    icon: 'M12 8v4l3 3 M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0z',
    related: ['pto', 'vacation-accrual', 'pto-hours'],
    faqs: [
      {
        question: 'How is PTO accrual calculated?',
        answer:
          'PTO accrual is your annual PTO allowance divided by the number of pay periods in a year. Weekly pay has 52 periods, bi-weekly has 26, semi-monthly has 24, and monthly has 12. For example, 80 hours of PTO per year on a bi-weekly schedule accrues 80 ÷ 26 = 3.08 hours every paycheck.',
      },
      {
        question: 'What is the difference between bi-weekly and semi-monthly accrual?',
        answer:
          'Bi-weekly means you are paid every two weeks, giving 26 pay periods a year. Semi-monthly means you are paid twice a month (for example the 15th and the last day), giving 24 pay periods a year. Because semi-monthly has fewer periods, each accrual amount is slightly larger than bi-weekly for the same annual allowance.',
      },
      {
        question: 'How much PTO do I earn per hour worked?',
        answer:
          'Divide your annual PTO hours by the hours you work in a year (typically 2,080 for full-time). For example, 80 PTO hours ÷ 2,080 work hours = 0.0385 hours of PTO per hour worked — a common rate written as roughly 1 hour of PTO for every 26 hours worked.',
      },
      {
        question: 'How many hours of PTO is 2 weeks of vacation?',
        answer:
          'Two weeks of vacation for a full-time employee is 80 hours (2 weeks × 40 hours). Three weeks is 120 hours and four weeks is 160 hours. If you work a different weekly schedule, multiply your weekly hours by the number of weeks.',
      },
      FAQ_PTO_FORMULA,
    ],
    examples: [
      {
        title: 'Two weeks of PTO, bi-weekly pay',
        steps: [
          'Annual PTO allowance: 80 hours (two weeks).',
          'Bi-weekly pay = 26 pay periods per year.',
          'Accrual rate = 80 ÷ 26.',
        ],
        result: 'You accrue 3.08 hours of PTO per paycheck.',
      },
      {
        title: 'Three weeks of PTO, monthly pay',
        steps: [
          'Annual PTO allowance: 120 hours (three weeks).',
          'Monthly pay = 12 pay periods per year.',
          'Accrual rate = 120 ÷ 12.',
        ],
        result: 'You accrue 10 hours of PTO per month.',
      },
    ],
  },

  {
    id: 'pto-payout',
    slug: 'pto-payout-calculator',
    name: 'PTO Payout Calculator',
    h1: 'PTO Payout Calculator',
    metaTitle: 'PTO Payout Calculator — Cash Out & Final Paycheck',
    metaDescription:
      'Estimate your PTO payout when you leave a job. Calculate the gross and net cash value of unused PTO hours, with an optional tax estimate for your last paycheck.',
    tagline: 'Estimate unused PTO cash-out value.',
    intro:
      'Leaving a job or cashing out PTO? Estimate the value of your unused paid time off. Enter your unused hours and pay rate to see the gross payout, an optional tax estimate, and your net take-home amount.',
    icon: 'M12 1v22 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
    related: ['vacation-payout', 'pto', 'pto-hours'],
    faqs: [
      {
        question: 'How do I calculate my PTO payout?',
        answer:
          'Multiply your unused PTO hours by your hourly pay rate. For example, 40 unused PTO hours × $30/hour = $1,200 gross payout. If you are salaried, convert your salary to an hourly rate first by dividing annual salary by 2,080. Taxes are withheld from the payout, so your net amount will be lower than the gross.',
      },
      {
        question: 'Is PTO payout taxed?',
        answer:
          'Yes. PTO payouts are treated as supplemental wages and are subject to federal income tax, Social Security, Medicare, and any applicable state taxes. Employers often withhold federal tax on supplemental wages at a flat 22% rate, though your actual tax depends on your total income. Use the optional tax field to see an estimated net payout.',
      },
      {
        question: 'Does my employer have to pay out unused PTO when I leave?',
        answer:
          'It depends on your state and company policy. Some states (such as California) treat earned vacation as wages that must be paid out at termination. Others leave it to employer policy, which may include a "use it or lose it" rule where permitted. Check your state law and employee handbook to confirm.',
      },
      {
        question: 'How is PTO payout calculated for salaried employees?',
        answer:
          'Convert your annual salary to an hourly rate by dividing by 2,080 (40 hours × 52 weeks), then multiply by your unused PTO hours. For example, a $62,400 salary is $30/hour, so 40 unused hours would be a $1,200 gross payout.',
      },
      FAQ_HOUR_WORTH,
    ],
    examples: [
      {
        title: 'Hourly employee cashing out',
        steps: [
          'Unused PTO: 40 hours.',
          'Hourly rate: $30.00.',
          'Gross payout = 40 × $30 = $1,200.',
          'Estimated tax at 22% = $264.',
        ],
        result: 'Net payout ≈ $936.00 (40 hours = 5 days).',
      },
      {
        title: 'Salaried employee, final paycheck',
        steps: [
          'Annual salary: $83,200 → hourly = 83,200 ÷ 2,080 = $40.',
          'Unused PTO: 60 hours.',
          'Gross payout = 60 × $40 = $2,400.',
          'Estimated tax at 22% = $528.',
        ],
        result: 'Net payout ≈ $1,872.00 (60 hours = 7.5 days).',
      },
    ],
  },

  {
    id: 'vacation-accrual',
    slug: 'vacation-accrual-calculator',
    name: 'Vacation Accrual Calculator',
    h1: 'Vacation Accrual Calculator',
    metaTitle: 'Vacation Accrual Calculator — Hours Earned Per Period',
    metaDescription:
      'Calculate vacation accrual per pay period. Convert annual vacation days or weeks into hours earned weekly, bi-weekly, semi-monthly, or monthly. Free tool.',
    tagline: 'Turn vacation days into accrual rates.',
    intro:
      'Work out how fast your vacation balance grows. Enter your annual vacation allowance in days or hours and see how much you accrue each pay period across every common pay schedule.',
    icon: 'M3 9h18 M3 9l2-5h14l2 5 M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9 M9 13h6',
    related: ['vacation-payout', 'pto-accrual', 'pto-hours'],
    faqs: [
      {
        question: 'How is vacation accrual calculated?',
        answer:
          'Vacation accrual works the same way as PTO accrual: divide your annual vacation allowance by the number of pay periods in a year. If your allowance is in days, multiply by your hours per workday first. For example, 15 vacation days × 8 hours = 120 hours; on a bi-weekly schedule that is 120 ÷ 26 = 4.62 hours per paycheck.',
      },
      {
        question: 'How many vacation hours do I accrue per pay period?',
        answer:
          'It depends on your annual allowance and pay frequency. Common full-time examples: 10 days (80 hours) per year accrues about 3.08 hours bi-weekly; 15 days (120 hours) accrues about 4.62 hours bi-weekly; 20 days (160 hours) accrues about 6.15 hours bi-weekly.',
      },
      {
        question: 'How do I convert vacation days into hours?',
        answer:
          'Multiply the number of vacation days by your hours per workday. For a standard 8-hour day, 10 days = 80 hours, 15 days = 120 hours, and 20 days = 160 hours. If you work 10-hour or 12-hour shifts, use that number instead of 8.',
      },
      {
        question: 'Does vacation accrual include holidays?',
        answer:
          'Usually no. Paid holidays are typically tracked separately from vacation or PTO accrual. Your vacation accrual rate is based only on your vacation allowance, not company holidays. Check your employer policy for specifics.',
      },
    ],
    examples: [
      {
        title: '15 vacation days, bi-weekly',
        steps: [
          'Annual allowance: 15 days × 8 hours = 120 hours.',
          'Bi-weekly = 26 pay periods.',
          'Accrual = 120 ÷ 26.',
        ],
        result: 'You accrue 4.62 hours of vacation per paycheck.',
      },
      {
        title: '20 vacation days, semi-monthly',
        steps: [
          'Annual allowance: 20 days × 8 hours = 160 hours.',
          'Semi-monthly = 24 pay periods.',
          'Accrual = 160 ÷ 24.',
        ],
        result: 'You accrue 6.67 hours of vacation per pay period.',
      },
    ],
  },

  {
    id: 'vacation-payout',
    slug: 'vacation-payout-calculator',
    name: 'Vacation Payout Calculator',
    h1: 'Vacation Payout Calculator',
    metaTitle: 'Vacation Payout Calculator — Unused Vacation Cash Value',
    metaDescription:
      'Estimate the cash value of unused vacation when you leave a job. Enter unused vacation days or hours and your pay rate for a gross and net payout estimate.',
    tagline: 'Estimate unused vacation cash-out.',
    intro:
      'Find the value of vacation you have not taken. Enter your unused vacation in days or hours along with your pay rate to estimate the gross payout, taxes, and net amount on your final paycheck.',
    icon: 'M3 9h18 M3 9l2-5h14l2 5 M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9 M12 1v3',
    related: ['pto-payout', 'vacation-accrual', 'pto-hours'],
    faqs: [
      {
        question: 'How do I calculate my vacation payout?',
        answer:
          'Multiply your unused vacation hours by your hourly pay rate. If your balance is in days, convert it to hours first (days × hours per workday). For example, 5 unused vacation days at 8 hours = 40 hours; at $28/hour that is a $1,120 gross payout before taxes.',
      },
      {
        question: 'Is unused vacation paid out when you quit?',
        answer:
          'It depends on your state and employer policy. Several states require employers to pay out earned, unused vacation as wages upon separation. Others permit "use it or lose it" policies. Review your state labor laws and company handbook to know what applies to you.',
      },
      {
        question: 'Is a vacation payout taxed differently than regular pay?',
        answer:
          'A vacation payout is taxable supplemental income. Employers commonly withhold federal income tax at a flat 22% supplemental rate, plus Social Security and Medicare and any state tax. Your final tax liability depends on your total annual income, so withholding may differ from what you ultimately owe.',
      },
      {
        question: 'How many days is my vacation payout worth?',
        answer:
          'Divide your unused vacation hours by your hours per workday. For a standard 8-hour day, 40 hours = 5 days, 80 hours = 10 days, and 120 hours = 15 days. The dollar value is your unused hours times your hourly rate.',
      },
    ],
    examples: [
      {
        title: 'Five unused vacation days',
        steps: [
          'Unused vacation: 5 days × 8 hours = 40 hours.',
          'Hourly rate: $28.00.',
          'Gross payout = 40 × $28 = $1,120.',
          'Estimated tax at 22% = $246.40.',
        ],
        result: 'Net payout ≈ $873.60.',
      },
      {
        title: 'Ten unused vacation days, salaried',
        steps: [
          'Salary $72,800 → hourly = 72,800 ÷ 2,080 = $35.',
          'Unused vacation: 10 days × 8 = 80 hours.',
          'Gross payout = 80 × $35 = $2,800.',
          'Estimated tax at 22% = $616.',
        ],
        result: 'Net payout ≈ $2,184.00.',
      },
    ],
  },

  {
    id: 'pto-hours',
    slug: 'pto-hours-calculator',
    name: 'PTO Hours Calculator',
    h1: 'PTO Hours Calculator — Convert PTO Hours to Days',
    metaTitle: 'PTO Hours Calculator — Convert PTO Hours to Days',
    metaDescription:
      'Convert PTO hours to days and days to hours instantly. See how many days off 40, 80, 120, or 200 hours of PTO equals, with custom 8, 10, or 12-hour workdays.',
    tagline: 'Convert PTO hours into days (and back).',
    intro:
      'Convert PTO hours into days and days into hours in seconds. By default we assume an 8-hour workday, and you can set a custom schedule (10- or 12-hour shifts) to match how your employer counts a day off.',
    icon: 'M3 12h18 M3 6h18 M3 18h18',
    related: ['pto', 'pto-accrual', 'pto-payout'],
    faqs: [
      {
        question: 'How do I convert PTO hours into days?',
        answer:
          'Divide your PTO hours by the number of hours in your workday. Most employers use an 8-hour day, so PTO days = PTO hours ÷ 8. For example, 40 hours ÷ 8 = 5 days. If you work 10-hour shifts, divide by 10 instead.',
      },
      {
        question: 'How much is 200 hours of PTO?',
        answer:
          '200 hours of PTO equals 25 days off on a standard 8-hour workday (200 ÷ 8 = 25). That is five full work weeks. On a 10-hour schedule it is 20 days, and on a 12-hour schedule it is about 16.7 days.',
      },
      {
        question: 'How many days is 52 hours of PTO?',
        answer:
          '52 hours of PTO equals 6.5 days on a standard 8-hour workday (52 ÷ 8 = 6.5). On a 10-hour schedule it is 5.2 days, and on a 12-hour schedule it is about 4.33 days.',
      },
      {
        question: 'How many days are 70 hours of PTO?',
        answer:
          '70 hours of PTO equals 8.75 days on an 8-hour workday (70 ÷ 8 = 8.75). On a 10-hour day it is 7 days, and on a 12-hour day it is about 5.83 days.',
      },
      {
        question: 'How many days is 47 hours of PTO?',
        answer:
          '47 hours of PTO equals 5.875 days on an 8-hour workday (47 ÷ 8 = 5.875), which is roughly 5 days and 7 hours. On a 10-hour schedule it is 4.7 days.',
      },
      {
        question: 'How many days are 120 hours of PTO?',
        answer:
          '120 hours of PTO equals 15 days on a standard 8-hour workday (120 ÷ 8 = 15), or three full work weeks. On a 10-hour schedule it is 12 days, and on a 12-hour schedule it is 10 days.',
      },
      {
        question: 'What is 80 hours of PTO?',
        answer:
          '80 hours of PTO equals 10 days off on a standard 8-hour workday (80 ÷ 8 = 10), which is two full work weeks. On a 10-hour schedule it is 8 days, and on a 12-hour schedule it is about 6.67 days.',
      },
      {
        question: 'What is 72 hours of PTO?',
        answer:
          '72 hours of PTO equals 9 days on a standard 8-hour workday (72 ÷ 8 = 9). On a 10-hour schedule it is 7.2 days, and on a 12-hour schedule it is 6 days.',
      },
      {
        question: 'What is 1 hour of PTO worth?',
        answer:
          'In time, 1 hour of PTO is one-eighth of a standard 8-hour workday. In money, 1 hour of PTO is worth one hour of your regular pay — if you earn $25/hour, one PTO hour is worth $25 before taxes.',
      },
    ],
    examples: [
      {
        title: 'Convert 80 hours to days (8-hour day)',
        steps: [
          'PTO hours: 80.',
          'Hours per workday: 8.',
          '80 ÷ 8 = 10.',
        ],
        result: '80 hours of PTO = 10 days off (two work weeks).',
      },
      {
        title: 'Convert 47 hours to days (8-hour day)',
        steps: [
          'PTO hours: 47.',
          'Hours per workday: 8.',
          '47 ÷ 8 = 5.875.',
        ],
        result: '47 hours of PTO = 5.875 days (about 5 days and 7 hours).',
      },
      {
        title: 'Convert 80 hours on a 10-hour schedule',
        steps: [
          'PTO hours: 80.',
          'Hours per workday: 10 (four-day work week).',
          '80 ÷ 10 = 8.',
        ],
        result: '80 hours of PTO = 8 days on a 10-hour schedule.',
      },
    ],
  },
];

/* ---------------------------------------------------------------------------
 * Lookups
 * ------------------------------------------------------------------------- */

export const CALCULATORS_BY_ID: Record<CalculatorId, Calculator> =
  Object.fromEntries(CALCULATORS.map((c) => [c.id, c])) as Record<
    CalculatorId,
    Calculator
  >;

export function getCalculator(id: CalculatorId): Calculator {
  return CALCULATORS_BY_ID[id];
}

export function relatedCalculators(id: CalculatorId): Calculator[] {
  return getCalculator(id).related.map(getCalculator);
}

/* ---------------------------------------------------------------------------
 * PTO Hours conversion table — featured SEO data for the Hours Calculator.
 * Generated at build time so the numbers always match the live calculator.
 * ------------------------------------------------------------------------- */

/** Hours featured as dedicated conversion rows / SEO targets. */
export const FEATURED_HOUR_VALUES = [
  40, 47, 52, 70, 72, 80, 120, 160, 200,
] as const;

export interface ConversionRow {
  hours: number;
  days8: number; // 8-hour workday
  days10: number; // 10-hour workday
  days12: number; // 12-hour workday
  /** Human phrase, e.g. "two work weeks". */
  note: string;
}

const HOUR_NOTES: Record<number, string> = {
  40: 'One work week',
  47: 'About 5 days and 7 hours',
  52: 'Six and a half days',
  70: 'Almost two work weeks',
  72: 'Nine days off',
  80: 'Two work weeks',
  120: 'Three work weeks',
  160: 'Four work weeks',
  200: 'Five work weeks',
};

export const CONVERSION_TABLE: ConversionRow[] = FEATURED_HOUR_VALUES.map(
  (hours) => ({
    hours,
    days8: hoursToDays(hours, 8),
    days10: hoursToDays(hours, 10),
    days12: hoursToDays(hours, 12),
    note: HOUR_NOTES[hours] ?? '',
  }),
);

/** A broader hours→days table (every 8 hours up to 240) for the long chart. */
export const FULL_CONVERSION_TABLE: ConversionRow[] = Array.from(
  { length: 30 },
  (_, i) => {
    const hours = (i + 1) * 8;
    return {
      hours,
      days8: hoursToDays(hours, 8),
      days10: hoursToDays(hours, 10),
      days12: hoursToDays(hours, 12),
      note: round(hours / HOURS_PER_WORKDAY, 2) % 5 === 0 ? 'Full work week(s)' : '',
    };
  },
);
