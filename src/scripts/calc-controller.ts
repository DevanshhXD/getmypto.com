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
 * Validation
 * ------------------------------------------------------------------------- */

/**
 * Are all REQUIRED fields present and valid?
 *
 * Only fields marked `required` (via the Field component) gate the results.
 * Optional fields — carryover, tax rate, hours-per-day — keep their documented
 * defaults and never block. We check emptiness, numeric parseability, and
 * min/max bounds by hand rather than via the Constraint Validation API so that
 * `step` mismatches (e.g. a decimal in a step="1" field) don't count as
 * invalid — those are legitimate values the math handles fine.
 */
function requiredFieldsValid(form: HTMLFormElement): boolean {
  const els = Array.from(
    form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      '[data-calc-input]',
    ),
  );
  for (const el of els) {
    const required =
      el.hasAttribute('required') || el.getAttribute('aria-required') === 'true';
    if (!required) continue;

    const raw = (el.value ?? '').trim();
    if (raw === '') return false;
    // Selects always carry a value, so a non-empty value is enough.
    if (el instanceof HTMLSelectElement) continue;

    const n = parseFloat(raw);
    if (!Number.isFinite(n)) return false;

    const min = el.getAttribute('min');
    if (min !== null && min !== '' && n < parseFloat(min)) return false;
    const max = el.getAttribute('max');
    if (max !== null && max !== '' && n > parseFloat(max)) return false;
  }
  return true;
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
  const body = shell.querySelector<HTMLElement>('[data-calc-body]');
  const updated = shell.querySelector<HTMLElement>('[data-calc-updated]');

  // Flips true on the first successful calculation. Until then no math runs
  // and no live updates fire — the panel stays in its empty state.
  let hasCalculated = false;

  const run = () => handler(readFields(form), shell);

  // A very subtle opacity pulse on the featured card for live updates. Restart
  // the CSS animation by removing the class, forcing reflow, then re-adding.
  const pulse = () => {
    if (!body) return;
    body.classList.remove('is-updating');
    void body.offsetWidth;
    body.classList.add('is-updating');
  };

  const results = shell.querySelector<HTMLElement>('.calc-results');

  // On mobile the results panel stacks BELOW the whole form, so a first
  // calculation produces no on-screen change without scrolling. When the
  // layout is stacked (the inverse of the shell's 720px two-column
  // breakpoint), bring the results into view so the state change is visible.
  // Skipped on desktop, where the panel sits beside the form already in view.
  const revealResultsOnMobile = () => {
    if (!results) return;
    if (window.matchMedia('(min-width: 720px)').matches) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    results.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  // First successful calculation: compute, reveal with the one-shot animation,
  // and surface the "updated instantly" affordance.
  const firstReveal = () => {
    run();
    hasCalculated = true;
    shell.setAttribute('data-calc-state', 'done');
    if (updated) updated.hidden = false;
    shell.classList.add('is-first-reveal');
    // Remove once the reveal has fully played (longest staggered item ends
    // ~0.3s in) so later updates never replay it.
    window.setTimeout(() => shell.classList.remove('is-first-reveal'), 360);
    revealResultsOnMobile();
  };

  // Live recalculation after the first calc. If a required field is empty or
  // invalid, drop to the incomplete state instead of leaving stale results.
  const liveRun = () => {
    if (!hasCalculated) return;
    if (requiredFieldsValid(form)) {
      run();
      shell.setAttribute('data-calc-state', 'done');
      pulse();
    } else {
      shell.setAttribute('data-calc-state', 'incomplete');
    }
  };
  form.addEventListener('input', liveRun);
  form.addEventListener('change', liveRun);

  // The first calculation fires only on submit (Calculate click or Enter).
  // Nothing is computed or displayed on page load. If required fields are
  // missing on that first click we stay on the empty prompt rather than
  // computing with substituted zeros.
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requiredFieldsValid(form)) {
      if (hasCalculated) shell.setAttribute('data-calc-state', 'incomplete');
      // Pre-first-calc: stay on the empty prompt; nudge the first invalid
      // required field so the user knows where to look.
      else focusFirstInvalid(form);
      return;
    }
    firstReveal();
  });
}

/** Focus the first empty/invalid required field (used on a blocked submit). */
function focusFirstInvalid(form: HTMLFormElement): void {
  const els = Array.from(
    form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      '[data-calc-input]',
    ),
  );
  for (const el of els) {
    const required =
      el.hasAttribute('required') || el.getAttribute('aria-required') === 'true';
    if (required && (el.value ?? '').trim() === '') {
      el.focus();
      return;
    }
  }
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
