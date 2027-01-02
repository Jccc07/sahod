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

/** Everything added to a goal this cutoff: by the checkbox plus typed amounts. */
export const added = (x: Saving, key: string) => (x.done?.[key] ?? 0) + (x.extra?.[key] ?? 0);
export const reached = (x: Saving, key: string) => x.done?.[key] !== undefined || (x.goal > 0 && added(x, key) >= x.goal);

const change = (s: State, i: number, fn: (x: Saving) => Saving): State => ({ ...s, save: s.save.map((x, n) => (n === i ? fn(x) : x)) });
export const toggleSaving = (s: State, i: number, key: string) => change(s, i, x => {
  const done = { ...x.done };
  const was = done[key];
  if (was !== undefined) { delete done[key]; return { ...x, done, amt: x.amt - was }; }
  if (reached(x, key)) return x;
  done[key] = x.goal - added(x, key);
  return { ...x, done, amt: x.amt + done[key] };
});
export const addSaving = (s: State, i: number, key: string, cents: number) =>
  change(s, i, x => ({ ...x, amt: x.amt + cents, extra: { ...x.extra, [key]: (x.extra?.[key] ?? 0) + cents } }));
export const undoAdded = (s: State, i: number, key: string) => change(s, i, x => {
  const extra = { ...x.extra };
  const was = extra[key] ?? 0;
  delete extra[key];
  return { ...x, extra, amt: x.amt - was };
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