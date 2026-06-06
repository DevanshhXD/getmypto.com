/**
 * Get My PTO — core PTO/vacation calculation library.
 *
 * Pure, dependency-free functions used both at build time (to generate
 * conversion tables and examples) and on the client (calculator forms).
 * Every function is total: invalid/negative numeric input is clamped so the
 * UI never shows NaN. Keep this module free of DOM or framework imports.
 */

/* ---------------------------------------------------------------------------
 * Constants
 * ------------------------------------------------------------------------- */

/** Default hours in a standard full-time workday. */
export const HOURS_PER_WORKDAY = 8;

/** Weeks in a year used for accrual math. */
export const WEEKS_PER_YEAR = 52;

/** Standard full-time hours per week. */
export const FULLTIME_WEEKLY_HOURS = 40;

/** Standard full-time work hours per year (40 × 52). */
export const FULLTIME_ANNUAL_HOURS = 2080;

export type PayFrequency = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly';

/** Number of pay periods in a year for each supported frequency. */
export const PERIODS_PER_YEAR: Record<PayFrequency, number> = {
  weekly: 52,
  biweekly: 26,
  semimonthly: 24,
  monthly: 12,
};

export const PAY_FREQUENCY_LABEL: Record<PayFrequency, string> = {
  weekly: 'Weekly',
  biweekly: 'Bi-weekly',
  semimonthly: 'Semi-monthly',
  monthly: 'Monthly',
};

/* ---------------------------------------------------------------------------
 * Small helpers
 * ------------------------------------------------------------------------- */

/** Coerce any input to a finite, non-negative number. */
export function toNonNegative(value: unknown): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value));
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

/** Round to a fixed number of decimal places (default 2). */
export function round(value: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * f) / f;
}

/* ---------------------------------------------------------------------------
 * Hours <-> days conversion (PTO Hours Calculator)
 * ------------------------------------------------------------------------- */

/** Convert a number of PTO hours into workdays. */
export function hoursToDays(
  hours: number,
  hoursPerDay: number = HOURS_PER_WORKDAY,
): number {
  const h = toNonNegative(hours);
  const perDay = toNonNegative(hoursPerDay) || HOURS_PER_WORKDAY;
  // 3 decimals preserves exact fractions like 47 ÷ 8 = 5.875 while keeping
  // clean values (6.5, 10, 25) clean once trailing zeros are trimmed.
  return round(h / perDay, 3);
}

/** Convert a number of PTO days into hours. */
export function daysToHours(
  days: number,
  hoursPerDay: number = HOURS_PER_WORKDAY,
): number {
  const d = toNonNegative(days);
  const perDay = toNonNegative(hoursPerDay) || HOURS_PER_WORKDAY;
  return round(d * perDay, 2);
}

/** Split PTO hours into whole workweeks, days, and leftover hours. */
export function breakDownHours(
  hours: number,
  hoursPerDay: number = HOURS_PER_WORKDAY,
  daysPerWeek: number = 5,
): { weeks: number; days: number; hours: number } {
  const perDay = toNonNegative(hoursPerDay) || HOURS_PER_WORKDAY;
  const perWeek = perDay * (toNonNegative(daysPerWeek) || 5);
  let remaining = toNonNegative(hours);
  const weeks = Math.floor(remaining / perWeek);
  remaining -= weeks * perWeek;
  const days = Math.floor(remaining / perDay);
  remaining -= days * perDay;
  return { weeks, days, hours: round(remaining, 2) };
}

/* ---------------------------------------------------------------------------
 * Accrual (PTO Accrual + Vacation Accrual calculators)
 * ------------------------------------------------------------------------- */

/**
 * PTO earned per pay period given an annual allowance and a pay frequency.
 * e.g. 80 hours/year, bi-weekly => 80 / 26 = 3.08 hours per check.
 */
export function accrualPerPeriod(
  annualHours: number,
  frequency: PayFrequency,
): number {
  const annual = toNonNegative(annualHours);
  return round(annual / PERIODS_PER_YEAR[frequency], 4);
}

/**
 * PTO earned per hour worked: annual allowance spread across hours worked
 * in a year. e.g. 80 hours / 2080 = 0.0385 hrs of PTO per hour worked.
 */
export function accrualPerHourWorked(
  annualHours: number,
  annualWorkHours: number = FULLTIME_ANNUAL_HOURS,
): number {
  const annual = toNonNegative(annualHours);
  const worked = toNonNegative(annualWorkHours) || FULLTIME_ANNUAL_HOURS;
  return round(annual / worked, 4);
}

/** A full accrual schedule across all four pay frequencies. */
export interface AccrualSchedule {
  annualHours: number;
  annualDays: number;
  perPeriod: Record<PayFrequency, number>;
  perHourWorked: number;
}

export function accrualSchedule(
  annualHours: number,
  hoursPerDay: number = HOURS_PER_WORKDAY,
): AccrualSchedule {
  const annual = toNonNegative(annualHours);
  return {
    annualHours: round(annual, 2),
    annualDays: hoursToDays(annual, hoursPerDay),
    perPeriod: {
      weekly: accrualPerPeriod(annual, 'weekly'),
      biweekly: accrualPerPeriod(annual, 'biweekly'),
      semimonthly: accrualPerPeriod(annual, 'semimonthly'),
      monthly: accrualPerPeriod(annual, 'monthly'),
    },
    perHourWorked: accrualPerHourWorked(annual),
  };
}

/* ---------------------------------------------------------------------------
 * Earned + remaining (PTO Calculator)
 * ------------------------------------------------------------------------- */

export interface PtoBalanceInput {
  /** PTO accrued per pay period (hours). */
  accrualPerPeriod: number;
  /** Number of pay periods completed so far. */
  periodsCompleted: number;
  /** Hours carried over from the prior year / starting balance. */
  carryover?: number;
  /** PTO hours already used / scheduled. */
  used?: number;
}

export interface PtoBalanceResult {
  earned: number;
  available: number;
  remaining: number;
}

/**
 * Earned PTO this period set, plus remaining balance after carryover & usage.
 * earned   = accrualPerPeriod × periodsCompleted
 * available = carryover + earned
 * remaining = available − used  (clamped at 0)
 */
export function ptoBalance(input: PtoBalanceInput): PtoBalanceResult {
  const rate = toNonNegative(input.accrualPerPeriod);
  const periods = toNonNegative(input.periodsCompleted);
  const carryover = toNonNegative(input.carryover);
  const used = toNonNegative(input.used);

  const earned = rate * periods;
  const available = carryover + earned;
  const remaining = Math.max(0, available - used);

  return {
    earned: round(earned, 2),
    available: round(available, 2),
    remaining: round(remaining, 2),
  };
}

/* ---------------------------------------------------------------------------
 * Payout (PTO Payout + Vacation Payout calculators)
 * ------------------------------------------------------------------------- */

/** Derive an hourly rate from an annual salary. */
export function hourlyFromSalary(
  annualSalary: number,
  annualWorkHours: number = FULLTIME_ANNUAL_HOURS,
): number {
  const salary = toNonNegative(annualSalary);
  const hours = toNonNegative(annualWorkHours) || FULLTIME_ANNUAL_HOURS;
  return round(salary / hours, 2);
}

export interface PayoutInput {
  /** Unused PTO hours to be cashed out. */
  unusedHours: number;
  /** Hourly pay rate (gross). */
  hourlyRate: number;
  /** Optional combined tax rate as a percentage (e.g. 22 for 22%). */
  taxRatePercent?: number;
}

export interface PayoutResult {
  gross: number;
  tax: number;
  net: number;
  days: number;
}

/**
 * Estimate a PTO/vacation cash-out.
 * gross = unusedHours × hourlyRate; tax is an optional flat estimate.
 * The result is an estimate only — supplemental wages may be withheld
 * differently by employer and jurisdiction.
 */
export function payout(input: PayoutInput): PayoutResult {
  const hours = toNonNegative(input.unusedHours);
  const rate = toNonNegative(input.hourlyRate);
  const taxRate = Math.min(100, toNonNegative(input.taxRatePercent));

  const gross = hours * rate;
  const tax = gross * (taxRate / 100);
  const net = gross - tax;

  return {
    gross: round(gross, 2),
    tax: round(tax, 2),
    net: round(net, 2),
    days: hoursToDays(hours),
  };
}

/* ---------------------------------------------------------------------------
 * Formatting helpers (presentation only)
 * ------------------------------------------------------------------------- */

/** Format a number of hours, trimming trailing zeros (e.g. "3.08 hours"). */
export function formatHours(hours: number): string {
  const n = round(hours, 2);
  const label = n === 1 ? 'hour' : 'hours';
  return `${trimZeros(n)} ${label}`;
}

/** Format a number of days, trimming trailing zeros (e.g. "6.5 days"). */
export function formatDays(days: number): string {
  // 3 decimals so exact fractions (5.875) survive; trimZeros drops zeros.
  const n = round(days, 3);
  const label = n === 1 ? 'day' : 'days';
  return `${trimZeros(n, 3)} ${label}`;
}

/** Format USD currency. */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(round(value, 2));
}

/** Format a number trimming insignificant trailing zeros (default 2 dp). */
export function trimZeros(value: number, decimals = 2): string {
  return String(round(value, decimals));
}
