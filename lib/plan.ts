import { peso, State } from './budget';
import { iso, nextPayday } from './payday';

export const monthKey = (d: Date) => iso(d).slice(0, 7);
export const dueDate = (d: Date, day: number) => new Date(d.getFullYear(), d.getMonth(), Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
export const billTotal = (s: State) => s.bills.reduce((a, b) => a + b.amt, 0);
export const share = (s: State) => Math.ceil(billTotal(s) / s.pay.length);
export const toPay = (s: State, now: Date) => s.bills.filter(b => b.paid?.[monthKey(now)] === undefined).reduce((a, b) => a + b.amt, 0);

export function toggleSaving(s: State, i: number, key: string): State {
  const save = s.save.map((x, n) => {
    if (n !== i) return x;
    const done = { ...x.done };
    const was = done[key];
    if (was === undefined) done[key] = x.goal; else delete done[key];
    return { ...x, done, amt: x.amt + (was === undefined ? x.goal : -was) };
  });
  return { ...s, save };
}
export function togglePlan(s: State, key: string): State {
  const plan = { ...s.plan };
  const was = plan[key];
  if (was === undefined) plan[key] = share(s); else delete plan[key];
  return { ...s, plan, fund: s.fund + (was === undefined ? share(s) : -was) };
}
export function toggleBill(s: State, i: number, month: string): State {
  let change = 0;
  const bills = s.bills.map((b, n) => {
    if (n !== i) return b;
    const paid = { ...b.paid };
    const was = paid[month];
    if (was === undefined) { paid[month] = b.amt; change = -b.amt; } else { delete paid[month]; change = was; }
    return { ...b, paid };
  });
  return { ...s, bills, fund: s.fund + change };
}
export function alerts(s: State, now: Date) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const out: string[] = [];
  for (const b of s.bills) for (const [d, word] of [[today, 'today'], [tomorrow, 'tomorrow']] as const)
    if (+dueDate(d, b.day) === +d && b.paid?.[monthKey(d)] === undefined) out.push(`${b.name} is due ${word}: ${peso(b.amt)}`);
  const { last, key } = nextPayday(now, s.pay, s.hol);
  if (today > last) {
    for (const x of s.save) if (x.goal && x.done?.[key] === undefined) out.push(`Nothing saved yet for ${x.name} this cutoff.`);
    if (s.bills.length && s.plan[key] === undefined) out.push(`Set aside ${peso(share(s))} for monthly bills.`);
  }
  return out;
}
