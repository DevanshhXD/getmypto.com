import {
  accrualPerPeriod, accrualSchedule, ptoBalance, payout,
  hourlyFromSalary, hoursToDays, daysToHours
} from '../src/lib/calculators.ts';

let pass = 0, fail = 0;
const eq = (label, got, want) => {
  const ok = Math.abs(got - want) < 0.01;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: got ${got}, want ${want}`);
  ok ? pass++ : fail++;
};

// PTO Calculator example 1: 120h biweekly, 13 periods, 16 carry, 24 used
eq('accrual 120/biweekly', accrualPerPeriod(120,'biweekly'), 4.62);
const b1 = ptoBalance({accrualPerPeriod:4.62, periodsCompleted:13, carryover:16, used:24});
eq('earned (4.62*13)', b1.earned, 60.06);
eq('remaining', b1.remaining, 52.06);

// PTO Calculator example 2: 96h monthly, 5 periods, 8 used
eq('accrual 96/monthly', accrualPerPeriod(96,'monthly'), 8);
const b2 = ptoBalance({accrualPerPeriod:8, periodsCompleted:5, carryover:0, used:8});
eq('remaining 32', b2.remaining, 32);

// Accrual rates
eq('80/biweekly', accrualPerPeriod(80,'biweekly'), 3.08);
eq('120/monthly', accrualPerPeriod(120,'monthly'), 10);
eq('120/biweekly', accrualPerPeriod(120,'biweekly'), 4.62);
eq('160/semimonthly', accrualPerPeriod(160,'semimonthly'), 6.67);
eq('200/biweekly', accrualPerPeriod(200,'biweekly'), 7.69);

// per hour worked: 80/2080
const sched = accrualSchedule(80);
eq('perHourWorked 80', sched.perHourWorked, 0.0385);

// Payout: 40h @ $30, 22% => gross 1200, net 936
const p1 = payout({unusedHours:40, hourlyRate:30, taxRatePercent:22});
eq('payout gross', p1.gross, 1200);
eq('payout net', p1.net, 936);
eq('payout days', p1.days, 5);
eq('hourly from 83200', hourlyFromSalary(83200), 40);
const p1b = payout({unusedHours:60, hourlyRate:40, taxRatePercent:22});
eq('payout 60@40 net', p1b.net, 1872);

// Vacation 5 days*8=40h @28 => 1120, net 873.60
const p2 = payout({unusedHours:40, hourlyRate:28, taxRatePercent:22});
eq('vac gross 1120', p2.gross, 1120);
eq('vac net 873.60', p2.net, 873.60);
eq('hourly from 72800', hourlyFromSalary(72800), 35);
const p2b = payout({unusedHours:80, hourlyRate:35, taxRatePercent:22});
eq('vac 80@35 net 2184', p2b.net, 2184);

// Hours conversions
eq('40h to days', hoursToDays(40,8), 5);
eq('47h to days', hoursToDays(47,8), 5.875);
eq('52h to days', hoursToDays(52,8), 6.5);
eq('70h to days', hoursToDays(70,8), 8.75);
eq('72h to days', hoursToDays(72,8), 9);
eq('80h to days', hoursToDays(80,8), 10);
eq('120h to days', hoursToDays(120,8), 15);
eq('160h to days', hoursToDays(160,8), 20);
eq('200h to days', hoursToDays(200,8), 25);
eq('80h @10/day', hoursToDays(80,10), 8);
eq('80h @12/day', hoursToDays(80,12), 6.67);
eq('5 days to hours', daysToHours(5,8), 40);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
