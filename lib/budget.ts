export type Entry = { type: 'Input' | 'Edit' | 'Update'; delta: number; bal: number; t: number; note: string };
export type Saving = { name: string; amt: number; goal: number; done?: Record<string, number>; extra?: Record<string, number> };
export type Bill = { name: string; amt: number; day: number; term?: number; before?: number; paid?: Record<string, number> };
export type State = { save: Saving[]; bills: Bill[]; fund: number; plan: Record<string, number>; bal: number | null; anchor: number; hist: Entry[]; seen: string[]; skip: string[]; pay: number[]; hol: string[] };
export const fresh = (): State => ({ bal: null, anchor: 0, hist: [], seen: [], skip: [], pay: [15, 30], hol: [], save: [], bills: [], fund: 0, plan: {} });

export function setAmount(s: State, amount: number, t = Date.now()): State {
  const entry: Entry = { type: s.bal === null ? 'Input' : 'Edit', delta: amount - (s.bal ?? 0), bal: amount, t, note: '' };
  return { ...s, bal: amount, anchor: t, hist: [entry, ...s.hist] };
}

export function applyEmail(s: State, id: string, delta: number | null, t: number, note: string): State {
  if (s.bal === null || t <= s.anchor || s.seen.includes(id)) return s;
  const seen = [...s.seen, id];
  if (delta === null) return { ...s, seen, skip: [...s.skip, note] };
  const bal = s.bal + delta;
  const hist = [{ type: 'Update' as const, delta, bal, t, note }, ...s.hist].sort((a, b) => b.t - a.t);
  return { ...s, seen, bal, hist };
}
export const peso = (c: number) => (c / 100).toLocaleString('en-PH', { style: 'currency', currency: 'PHP' });

/** Add or deduct by hand. The email cutoff (anchor) stays, so unread transactions still count. */
export function adjust(s: State, delta: number, note: string, t = Date.now()): State {
  const bal = (s.bal ?? 0) + delta;
  return { ...s, bal, hist: [{ type: 'Edit', delta, bal, t, note }, ...s.hist] };
}