import { expect, test } from 'vitest';
import { nextPayday, iso } from './payday';
import { parseMariBank } from './parse';
import { applyEmail, fresh, setAmount } from './budget';

test('payday moves before holiday and weekend', () =>
  expect(iso(nextPayday(new Date(2027, 7, 1), [15], ['2027-08-13']).date)).toBe('2027-08-12'));
test('reads both MariBank samples', () => {
  expect(parseMariBank('Your transfer of PHP500.00 is successful. Transfer amount: PHP500.00')).toBe(-50000);
  expect(parseMariBank('You have received a fund transfer to your account. Transfer amount: PHP250.00')).toBe(25000);
});
test('ignores old and repeated emails', () => {
  const s = setAmount(fresh(), 100000, 10);
  expect(applyEmail(s, 'a', -500, 5, '')).toBe(s);
  const once = applyEmail(s, 'b', -500, 20, '');
  expect(applyEmail(once, 'b', -500, 20, '').bal).toBe(99500);
});

import { alerts, added, setTyped, finished, toggleBill, billTotal, reached, togglePlan, toggleSaving } from './plan';
test('bills: half per cutoff, reversible, reminded', () => {
  const s = { ...fresh(), bills: [{ name: 'Net', amt: 800000, day: 12 }] };
  const set = togglePlan(s, 'k');
  expect(set.fund).toBe(400000);
  expect(togglePlan(set, 'k').fund).toBe(0);
  expect(toggleBill(toggleBill(set, 0, 'm'), 0, 'm').fund).toBe(400000);
  expect(alerts(s, new Date(2027, 2, 11))[0]).toContain('tomorrow');
});

test('savings: typed amounts lock the switch and can be removed', () => {
  const s = { ...fresh(), save: [{ name: 'Travel', amt: 0, goal: 200000 }] };
  const part = setTyped(s, 0, 'k', -1, 50000);
  expect(toggleSaving(part, 0, 'k').save[0].amt).toBe(50000);
  expect(reached(part.save[0], 'k')).toBe(false);
  expect(reached(setTyped(part, 0, 'k', 0, 300000).save[0], 'k')).toBe(true);
  const undone = setTyped(part, 0, 'k', 0, 0);
  expect(added(undone.save[0], 'k')).toBe(0);
  expect(toggleSaving(undone, 0, 'k').save[0].amt).toBe(200000);
});

test('installment ends after its last payment', () => {
  const s = { ...fresh(), bills: [{ name: 'Phone', amt: 100000, day: 5, term: 24, before: 23 }] };
  const last = toggleBill(s, 0, '2027-01');
  expect(finished(last.bills[0])).toBe(true);
  expect(billTotal(last, new Date(2027, 0, 10))).toBe(100000);
  expect(billTotal(last, new Date(2027, 1, 10))).toBe(0);
});