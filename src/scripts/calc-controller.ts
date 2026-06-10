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

/* ---------------------------------------------------------------------------
 * Numeric input sanitization
 *
 * Numeric fields render as <input type="text"> (see Field.astro — that's how we
 * kill spinner arrows and wheel-stepping while keeping the page scrollable), so
 * the browser enforces no numeric constraint of its own. We sanitize the value
 * instead of blocking keystrokes: reducing whatever lands in the field — typed,
 * pasted, autofilled, or entered on a mobile keyboard — down to a valid numeric
 * string. This is browser-agnostic and catches paths keydown filtering misses.
 * ------------------------------------------------------------------------- */

/**
 * Reduce an arbitrary string to a valid numeric string. Keeps digits, a single
 * decimal point, and (when permitted) a single leading minus; drops letters,
 * commas, underscores, scientific-notation markers, extra dots/signs, and any
 * other stray symbols. Intermediate values like "" / "-" / "." are returned
 * as-is so the user can keep typing — the validator treats them as not-yet-valid.
 */
function sanitizeNumeric(raw: string, allowNegative: boolean): string {
  if (!raw) return '';
  // Strip everything that isn't a digit, dot, or minus up front. This alone
  // removes letters (incl. e/E, Infinity, NaN), commas, underscores, spaces, etc.
  let s = raw.replace(/[^0-9.-]/g, '');
  // Minus: keep at most one, only at the front, only where negatives are allowed.
  const negative = allowNegative && s[0] === '-';
  s = s.replace(/-/g, '');
  // Decimal point: keep the first, drop any others.
  const dot = s.indexOf('.');
  if (dot !== -1) {
    s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, '');
  }
  return negative ? `-${s}` : s;
}

/**
 * Sanitize a numeric control's value in place, preserving the caret so editing
 * mid-string doesn't jump the cursor. No-op when the value is already clean.
 */
function sanitizeControl(el: HTMLInputElement): void {
  const allowNegative = el.hasAttribute('data-allow-negative');
  const before = el.value;
  const clean = sanitizeNumeric(before, allowNegative);
  if (clean === before) return;
  // Reposition the caret by counting how many characters survive sanitizing the
  // text that preceded it — keeps the cursor next to the same digit it was at.
  const caret = el.selectionStart ?? before.length;
  const keptBeforeCaret = sanitizeNumeric(before.slice(0, caret), allowNegative).length;
  el.value = clean;
  try {
    el.setSelectionRange(keptBeforeCaret, keptBeforeCaret);
  } catch {
    /* setSelectionRange can throw on detached nodes; the value is still fixed. */
  }
}

/** Sanitize every numeric control in a form (e.g. once after load-time autofill). */
function sanitizeAll(form: HTMLFormElement): void {
  form
    .querySelectorAll<HTMLInputElement>('[data-calc-input][data-numeric]')
    .forEach(sanitizeControl);
}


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

type CalcControl = HTMLInputElement | HTMLSelectElement;

/** Every control the controller reads from a form, in DOM order. */
function controls(form: HTMLFormElement): CalcControl[] {
  return Array.from(
    form.querySelectorAll<CalcControl>('[data-calc-input]'),
  );
}

function isRequired(el: CalcControl): boolean {
  return (
    el.hasAttribute('required') || el.getAttribute('aria-required') === 'true'
  );
}

/**
 * Validate one required control. Returns a human, screen-reader-friendly
 * message when invalid, or null when the value is acceptable.
 *
 * We check emptiness, numeric parseability, and min/max bounds by hand rather
 * than via the Constraint Validation API so that `step` mismatches (e.g. a
 * decimal in a step="1" field) don't count as invalid — those are legitimate
 * values the math handles fine.
 */
function validateRequired(el: CalcControl): string | null {
  const raw = (el.value ?? '').trim();
  if (raw === '') return 'Enter a value to continue.';
  // Selects always carry a value, so a non-empty value is enough.
  if (el instanceof HTMLSelectElement) return null;

  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return 'Enter a valid number.';

  const min = el.getAttribute('min');
  if (min !== null && min !== '' && n < parseFloat(min)) {
    return `Enter ${trimZeros(parseFloat(min))} or more.`;
  }
  const max = el.getAttribute('max');
  if (max !== null && max !== '' && n > parseFloat(max)) {
    return `Enter ${trimZeros(parseFloat(max))} or less.`;
  }
  return null;
}

/** The [data-field-error] message element paired with a control. */
function errorEl(el: CalcControl): HTMLElement | null {
  return (
    el.closest('.field')?.querySelector<HTMLElement>('[data-field-error]') ??
    null
  );
}

/** Flag a control invalid and surface its accessible message. */
function setFieldError(el: CalcControl, message: string): void {
  el.setAttribute('aria-invalid', 'true');
  const node = errorEl(el);
  if (node && (node.textContent !== message || node.hidden)) {
    node.textContent = message;
    node.hidden = false;
  }
}

/** Clear any invalid flag/message from a control. */
function clearFieldError(el: CalcControl): void {
  if (el.hasAttribute('aria-invalid')) el.removeAttribute('aria-invalid');
  const node = errorEl(el);
  if (node && !node.hidden) {
    node.textContent = '';
    node.hidden = true;
  }
}

/**
 * Validate every required field. Returns the invalid controls in DOM order.
 * When `show` is true, invalid fields get their aria-invalid flag + message;
 * valid fields are always cleared so messages disappear the moment a field is
 * fixed. When `show` is false we only clear — used before the user has hit a
 * blocked submit, so we never flag fields they haven't tried to submit yet.
 */
function refreshValidation(form: HTMLFormElement, show: boolean): CalcControl[] {
  const invalid: CalcControl[] = [];
  for (const el of controls(form)) {
    if (!isRequired(el)) continue;
    const message = validateRequired(el);
    if (message) {
      invalid.push(el);
      if (show) setFieldError(el, message);
    } else {
      clearFieldError(el);
    }
  }
  return invalid;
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
  // We refresh the inline validation messages on every edit so they clear the
  // instant a field is fixed, but never steal focus mid-typing — focus only
  // moves on a blocked submit.
  const liveRun = () => {
    if (!hasCalculated) return;
    const invalid = refreshValidation(form, true);
    if (invalid.length === 0) {
      run();
      shell.setAttribute('data-calc-state', 'done');
      pulse();
    } else {
      shell.setAttribute('data-calc-state', 'incomplete');
    }
  };
  // Sanitize a numeric field the instant anything lands in it — covers typing,
  // paste, cut, drag-drop, and mobile keyboards — so the value liveRun reads is
  // always a valid numeric string. Registered before liveRun so the cleaned
  // value is what gets validated and computed within the same event.
  const sanitizeOnEvent = (e: Event) => {
    const t = e.target;
    if (t instanceof HTMLInputElement && t.hasAttribute('data-numeric')) {
      sanitizeControl(t);
    }
  };
  form.addEventListener('input', sanitizeOnEvent);
  form.addEventListener('change', sanitizeOnEvent);

  form.addEventListener('input', liveRun);
  form.addEventListener('change', liveRun);

  // Browsers can autofill fields after load without firing input — sanitize any
  // pre-populated/autofilled values once now so nothing invalid slips through.
  sanitizeAll(form);

  // The first calculation fires only on submit (Calculate click or Enter).
  // Nothing is computed or displayed on page load. If required fields are
  // missing or invalid we never compute with substituted data — instead we
  // flag the offending fields, announce why, and move focus to the first one.
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const invalid = refreshValidation(form, true);
    if (invalid.length > 0) {
      if (hasCalculated) shell.setAttribute('data-calc-state', 'incomplete');
      // Move focus to the first invalid field so keyboard + screen-reader users
      // land exactly where attention is needed; the message is already shown.
      invalid[0].focus();
      return;
    }
    firstReveal();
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
