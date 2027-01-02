import { Bill, peso, Saving, State } from './budget';
import { iso, nextPayday } from './payday';

export const monthKey = (d: Date) => iso(d).slice(0, 7);
export const dueDate = (d: Date, day: number) => new Date(d.getFullYear(), d.getMonth(), Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
/** Installment payments made: those entered by hand plus months ticked in the app. */
export const paidCount = (b: Bill) => (b.before ?? 0) + Object.keys(b.paid ?? {}).length;
export const finished = (b: Bill) => !!b.term && paidCount(b) >= b.term;
/** Counts toward a month's total unless the installment ended before that month. */
export const active = (b: Bill, month: string) => !finished(b) || b.paid?.[month] !== undefined;
export const billTotal = (s: State, now = new Date()) => s.bills.filter(b => active(b, monthKey(now))).reduce((a, b) => a + b.amt, 0);
export const share = (s: State) => Math.ceil(billTotal(s) / s.pay.length);
export const toPay = (s: State, now: Date) => s.bills.filter(b => !finished(b) && b.paid?.[monthKey(now)] === undefined).reduce((a, b) => a + b.amt, 0);

type Goal = Saving & { log?: Record<string, number[]> };
/** Amounts typed in this cutoff. `extra` is how an earlier version stored them. */
export const typed = (x: Goal, key: string) => x.log?.[key] ?? (x.extra?.[key] ? [x.extra[key]] : []);
export const added = (x: Goal, key: string) => typed(x, key).reduce((a, b) => a + b, x.done?.[key] ?? 0);
export const reached = (x: Goal, key: string) => x.done?.[key] !== undefined || (x.goal > 0 && added(x, key) >= x.goal);

const change = (s: State, i: number, fn: (x: Goal) => Goal): State => ({ ...s, save: s.save.map((x, n) => (n === i ? fn(x) : x)) });
/** The switch is locked once an amount has been typed for this cutoff. */
export const toggleSaving = (s: State, i: number, key: string) => change(s, i, x => {
  if (typed(x, key).length) return x;
  const done = { ...x.done };
  const was = done[key];
  if (was === undefined) done[key] = x.goal; else delete done[key];
  return { ...x, done, amt: x.amt + (was === undefined ? x.goal : -was) };
});
/** Adds (n = -1), edits, or deletes (cents = 0) one typed amount. */
export const setTyped = (s: State, i: number, key: string, n: number, cents: number) => change(s, i, x => {
  const list = [...typed(x, key)];
  const before = list[n] ?? 0;
  if (n < 0) list.push(cents); else if (cents) list[n] = cents; else list.splice(n, 1);
  const extra = { ...x.extra };
  delete extra[key];
  return { ...x, extra, log: { ...x.log, [key]: list }, amt: x.amt - before + cents };
});
export function togglePlan(s: State, key: string): State {
  const plan = { ...s.plan };
  const was = plan[key];
  if (was === undefined) plan[key] = share(s); else delete plan[key];
  return { ...s, plan, fund: s.fund + (was === undefined ? share(s) : -was) };
}
export function toggleBill(s: State, i: number, month: string): State {
  const b = s.bills[i];
  const paid = { ...b.paid };
  const was = paid[month];
  if (was !== undefined) delete paid[month];
  else if (finished(b)) return s;
  else paid[month] = b.amt;
  return { ...s, fund: s.fund + (was ?? -b.amt), bills: s.bills.map((x, n) => (n === i ? { ...b, paid } : x)) };
}
export function alerts(s: State, now: Date) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const out: string[] = [];
  for (const b of s.bills) for (const [d, word] of [[today, 'today'], [tomorrow, 'tomorrow']] as const)
    if (+dueDate(d, b.day) === +d && !finished(b) && b.paid?.[monthKey(d)] === undefined) out.push(`${b.name} is due ${word}: ${peso(b.amt)}`);
  const { last, key } = nextPayday(now, s.pay, s.hol);
  if (today > last) {
    for (const x of s.save) if (x.goal && !added(x, key)) out.push(`Nothing saved yet for ${x.name} this cutoff.`);
    if (billTotal(s, now) && s.plan[key] === undefined) out.push(`Set aside ${peso(share(s))} for monthly bills.`);
  }
  return out;
}