/**
 * calc-controller.ts — the single client-side controller for every calculator.
 *
 * Each calculator page renders one `form[data-calc="<id>"]` inside a
 * `.calc-shell`, with labeled inputs (each carrying an `id`) and result
 * elements marked `[data-out="<key>"]`. This script reads the inputs, runs the
 * matching pure function from lib/calculators, and writes formatted results.
 *
 * No math runs on page load. The first calculation happens only when the user
 * submits the form (clicks Calculate or presses Enter in a field), which flips
 * the shell's `data-calc-state` from "empty" to "done" and reveals the results.
 * From then on it recalculates live on every input/change, so results stay in
 * sync without another click. No framework runtime — this is the only JS the
 * pages ship.
 */

import {
  accrualSchedule,
  accrualPerPeriod,
  ptoBalance,
  payout,
  hourlyFromSalary,
  hoursToDays,
  daysToHours,
  breakDownHours,
  formatHours,
  formatDays,
  formatCurrency,
  trimZeros,
  PAY_FREQUENCY_LABEL,
  type PayFrequency,
} from '../lib/calculators';

type Fields = Record<string, string>;

/** Read every [data-calc-input] inside a form into an id→value map. */
function readFields(form: HTMLFormElement): Fields {
  const out: Fields = {};
  form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
    '[data-calc-input]',
  ).forEach((el) => {
    if (el.id) out[el.id] = el.value;
  });
  return out;
}

const num = (v: string | undefined): number => {
  const n = parseFloat(v ?? '');
  return Number.isFinite(n) ? n : 0;
};

/** Convert an allowance in hours/days/weeks into annual hours. */
function toAnnualHours(amount: number, unit: string, hoursPerDay: number): number {
  switch (unit) {
    case 'days':
      return amount * hoursPerDay;
    case 'weeks':
      return amount * hoursPerDay * 5;
    default:
      return amount; // hours
  }
}

/** Set the text of a [data-out="key"] element within a shell. */
function setOut(shell: Element, key: string, value: string): void {
  shell
    .querySelectorAll<HTMLElement>(`[data-out="${key}"]`)
    .forEach((el) => {
      el.textContent = value;
    });
}

/* ---------------------------------------------------------------------------
 * Per-calculator compute handlers
 * ------------------------------------------------------------------------- */

const handlers: Record<string, (f: Fields, shell: Element) => void> = {
  pto(f, shell) {
    const annualHours = num(f.annualHours);
    const frequency = (f.frequency as PayFrequency) || 'biweekly';
    const rate = accrualPerPeriod(annualHours, frequency);
    const result = ptoBalance({
      accrualPerPeriod: rate,
      periodsCompleted: num(f.periodsCompleted),
      carryover: num(f.carryover),
      used: num(f.used),
    });
    setOut(shell, 'rate', `${trimZeros(rate)} hrs / ${PAY_FREQUENCY_LABEL[frequency].toLowerCase()} period`);
    setOut(shell, 'earned', formatHours(result.earned));
    setOut(shell, 'available', formatHours(result.available));
    setOut(shell, 'remaining', formatHours(result.remaining));
    setOut(shell, 'remainingDays', formatDays(hoursToDays(result.remaining)));
  },

  'pto-accrual': accrualHandler,
  'vacation-accrual': accrualHandler,

  'pto-payout': payoutHandler,
  'vacation-payout': payoutHandler,

  'pto-hours'(f, shell) {
    const hoursPerDay = num(f.hoursPerDay) || 8;
    const amount = num(f.amount);
    const direction = f.direction || 'hours-to-days';

    if (direction === 'days-to-hours') {
      const hours = daysToHours(amount, hoursPerDay);
      setOut(shell, 'headline', formatHours(hours));
      setOut(shell, 'sub', `${trimZeros(amount)} days × ${trimZeros(hoursPerDay)} hrs/day`);
      const bd = breakDownHours(hours, hoursPerDay);
      setOut(shell, 'breakdown', breakdownText(bd));
    } else {
      const days = hoursToDays(amount, hoursPerDay);
      setOut(shell, 'headline', formatDays(days));
      setOut(shell, 'sub', `${trimZeros(amount)} hrs ÷ ${trimZeros(hoursPerDay)} hrs/day`);
      const bd = breakDownHours(amount, hoursPerDay);
      setOut(shell, 'breakdown', breakdownText(bd));
    }
  },
};

function accrualHandler(f: Fields, shell: Element): void {
  const hoursPerDay = num(f.hoursPerDay) || 8;
  const annualHours = toAnnualHours(num(f.allowance), f.unit || 'days', hoursPerDay);
  const schedule = accrualSchedule(annualHours, hoursPerDay);
  setOut(shell, 'annualHours', formatHours(schedule.annualHours));
  setOut(shell, 'annualDays', formatDays(schedule.annualDays));
  setOut(shell, 'weekly', `${trimZeros(schedule.perPeriod.weekly)} hrs`);
  setOut(shell, 'biweekly', `${trimZeros(schedule.perPeriod.biweekly)} hrs`);
  setOut(shell, 'semimonthly', `${trimZeros(schedule.perPeriod.semimonthly)} hrs`);
  setOut(shell, 'monthly', `${trimZeros(schedule.perPeriod.monthly)} hrs`);
  setOut(shell, 'perHour', `${trimZeros(schedule.perHourWorked)} hrs / hr worked`);
}

function payoutHandler(f: Fields, shell: Element): void {
  const hoursPerDay = num(f.hoursPerDay) || 8;
  // Vacation payout lets the user enter days or hours; PTO payout uses hours.
  const unit = f.unit || 'hours';
  const unusedHours =
    'unused' in f
      ? toUnusedHours(num(f.unused), unit, hoursPerDay)
      : num(f.unusedHours);

  const rateType = f.rateType || 'hourly';
  const hourlyRate =
    rateType === 'salary' ? hourlyFromSalary(num(f.rate)) : num(f.rate);

  const result = payout({
    unusedHours,
    hourlyRate,
    taxRatePercent: num(f.taxRate),
  });

  setOut(shell, 'hourlyRate', formatCurrency(hourlyRate) + ' / hr');
  setOut(shell, 'hoursValue', formatHours(unusedHours));
  setOut(shell, 'gross', formatCurrency(result.gross));
  setOut(shell, 'tax', formatCurrency(result.tax));
  setOut(shell, 'net', formatCurrency(result.net));
  setOut(shell, 'days', formatDays(result.days));
}

function toUnusedHours(amount: number, unit: string, hoursPerDay: number): number {
  if (unit === 'days') return amount * hoursPerDay;
  if (unit === 'weeks') return amount * hoursPerDay * 5;
  return amount;
}

function breakdownText(bd: { weeks: number; days: number; hours: number }): string {
  const parts: string[] = [];
  if (bd.weeks) parts.push(`${bd.weeks} ${bd.weeks === 1 ? 'week' : 'weeks'}`);
  if (bd.days) parts.push(`${bd.days} ${bd.days === 1 ? 'day' : 'days'}`);
  if (bd.hours) parts.push(`${trimZeros(bd.hours)} ${bd.hours === 1 ? 'hour' : 'hours'}`);
  return parts.length ? parts.join(', ') : '0 days';
}

/* ---------------------------------------------------------------------------
 * Wire-up
 * ------------------------------------------------------------------------- */

function initForm(form: HTMLFormElement): void {
  const calcId = form.dataset.calc;
  if (!calcId) return;
  const handler = handlers[calcId];
  if (!handler) return;

  const shell = form.closest('.calc-shell') ?? form.parentElement ?? form;

  const run = () => handler(readFields(form), shell);

  // Live recalculation — gated on the "done" state, so editing a field never
  // triggers math before the first Calculate click.
  const liveRun = () => {
    if (shell.getAttribute('data-calc-state') === 'done') run();
  };
  form.addEventListener('input', liveRun);
  form.addEventListener('change', liveRun);

  // First calculation fires only on submit (Calculate click or Enter in a
  // field). Compute first, then flip to "done" so populated results reveal.
  // Nothing is computed or displayed on page load.
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
    shell.setAttribute('data-calc-state', 'done');
  });
}

function init(): void {
  document
    .querySelectorAll<HTMLFormElement>('form[data-calc]')
    .forEach(initForm);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
