import { useState } from 'react';
import { Sheet } from './Sheet';
import { Swipe } from './Swipe';
import { peso, State } from '@/lib/budget';
import { nextPayday } from '@/lib/payday';
import { billTotal, dueDate, monthKey, share, toggleBill, togglePlan, toggleSaving, toPay } from '@/lib/plan';

type Props = { s: State; set: (s: State) => void };
export type Field = [label: string, value: string, type?: string];
const cents = (v: string) => Math.round(Number(v) * 100) || 0;

export function Editor({ title, fields, done, remove, close }: { title: string; fields: Field[]; done: (v: string[]) => void; remove?: () => void; close: () => void }) {
  const [v, setV] = useState(fields.map(f => f[1]));
  return (
    <Sheet label={title} close={close}>
      <form onSubmit={e => { e.preventDefault(); done(v); close(); }}>
        {fields.map(([label, , type = 'number'], i) => (
          <label key={label}>{label}<input type={type} step="0.01" inputMode={type === 'number' ? 'decimal' : undefined} value={v[i]} onChange={e => setV(v.map((x, n) => (n === i ? e.target.value : x)))} /></label>
        ))}
        <button className="wide primary">Save</button>
        <button className="wide" type="button" onClick={close}>Cancel</button>
        {remove && <button className="wide danger" type="button" onClick={() => { remove(); close(); }}>Delete</button>}
      </form>
    </Sheet>
  );
}
const put = <T,>(list: T[], i: number, item: T) => (i < list.length ? list.map((x, n) => (n === i ? item : x)) : [...list, item]);

export function Savings({ s, set }: Props) {
  const [edit, setEdit] = useState<number | null>(null);
  const { key } = nextPayday(new Date(), s.pay, s.hol);
  const x = edit === null ? undefined : s.save[edit];
  return (<>
    <header className="banner violet"><span>Total savings</span><strong>{peso(s.save.reduce((a, b) => a + b.amt, 0))}</strong></header>
    <h2>Your goals</h2>
    {s.save.map((g, i) => (
      <Swipe key={`${i}-${s.save.length}`} label={g.name} remove={() => set({ ...s, save: s.save.filter((_, n) => n !== i) })}>
      <div className="card goal">
        <button className="head" onClick={() => setEdit(i)}><span>{g.name}<small>Tap to edit</small></span><b>{peso(g.amt)}</b></button>
        {g.goal > 0 && <label className="switch"><span>Saved {peso(g.goal)} this cutoff</span><input type="checkbox" role="switch" checked={g.done?.[key] !== undefined} onChange={() => set(toggleSaving(s, i, key))} /></label>}
      </div>
      </Swipe>
    ))}
    <button className="wide dashed" onClick={() => setEdit(s.save.length)}>+ New savings goal</button>
    {edit !== null && <Editor title="Savings" close={() => setEdit(null)}
      fields={[['Name', x?.name ?? '', 'text'], ['Current amount', x ? String(x.amt / 100) : ''], ['Save per cutoff (optional)', x?.goal ? String(x.goal / 100) : '']]}
      done={([name, amt, goal]) => set({ ...s, save: put(s.save, edit, { ...x, name: name || 'Savings', amt: cents(amt), goal: cents(goal) }) })}
      remove={x && (() => set({ ...s, save: s.save.filter((_, n) => n !== edit) }))} />}
  </>);
}

export function Bills({ s, set }: Props) {
  const [edit, setEdit] = useState<number | null>(null);
  const [fund, setFund] = useState(false);
  const now = new Date();
  const { key } = nextPayday(now, s.pay, s.hol);
  const x = edit === null ? undefined : s.bills[edit];
  const total = billTotal(s);
  return (<>
    <header className="banner orange"><span>Monthly bills</span><strong>{peso(total)}</strong><span>{peso(toPay(s, now))} still to pay</span></header>
    <h2>Bill money envelope</h2>
    <div className="envelope">
      <button className="head" onClick={() => setFund(true)}><span>Set aside so far<small>Tap to edit</small></span><b>{peso(s.fund)}</b></button>
      <progress max={total || 1} value={Math.max(0, s.fund)} />
      {s.bills.length > 0 && <label className="switch"><span>I set aside {peso(s.plan[key] ?? share(s))} this cutoff</span><input type="checkbox" role="switch" checked={s.plan[key] !== undefined} onChange={() => set(togglePlan(s, key))} /></label>}
    </div>
    <h2>Bills to pay</h2>
    {s.bills.map((b, i) => {
      const paid = b.paid?.[monthKey(now)] !== undefined;
      const due = dueDate(now, b.day);
      return (
        <Swipe key={`${i}-${s.bills.length}`} label={b.name} remove={() => set({ ...s, bills: s.bills.filter((_, n) => n !== i) })}>
        <div className={`card bill ${paid ? 'paid' : ''}`}>
          <div className="date"><small>{due.toLocaleDateString('en-PH', { month: 'short' })}</small><b>{due.getDate()}</b></div>
          <button className="head grow" onClick={() => setEdit(i)}><span>{b.name}<small>{paid ? 'Paid this month' : peso(b.amt)}</small></span></button>
          <input type="checkbox" className="round" aria-label={`${b.name} paid`} checked={paid} onChange={() => set(toggleBill(s, i, monthKey(now)))} />
        </div>
        </Swipe>
      );
    })}
    <button className="wide dashed" onClick={() => setEdit(s.bills.length)}>+ New bill</button>
    {edit !== null && <Editor title="Monthly bill" close={() => setEdit(null)}
      fields={[['Name', x?.name ?? '', 'text'], ['Amount', x ? String(x.amt / 100) : ''], ['Due day (31 means end of month)', x ? String(x.day) : '']]}
      done={([name, amt, day]) => set({ ...s, bills: put(s.bills, edit, { ...x, name: name || 'Bill', amt: cents(amt), day: Math.min(31, Math.max(1, parseInt(day) || 31)) }) })}
      remove={x && (() => set({ ...s, bills: s.bills.filter((_, n) => n !== edit) }))} />}
    {fund && <Editor title="Set aside for bills" close={() => setFund(false)} fields={[['Amount', String(s.fund / 100)]]} done={([v]) => set({ ...s, fund: cents(v) })} />}
  </>);
}

export function Summary({ s }: { s: State }) {
  const now = new Date();
  const rows = [
    ['Next payday', nextPayday(now, s.pay, s.hol).date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })],
    ['Still to pay this month', peso(toPay(s, now))],
    ['Set aside for bills', peso(s.fund)],
    ['Total savings', peso(s.save.reduce((a, b) => a + b.amt, 0))],
  ];
  return <div className="tiles">{rows.map(([k, v]) => <div className="card" key={k}><small>{k}</small><b>{v}</b></div>)}</div>;
}

export function Settings({ s, set, signOut }: Props & { signOut: () => void }) {
  const [open, setOpen] = useState(false);
  return (<>
    <div className="menu">
      <button onClick={() => setOpen(true)}>Paydays</button>
      <button onClick={signOut}>Sign out</button>
    </div>
    {open && <Editor title="Paydays and holidays" close={() => setOpen(false)}
      fields={[['Pay days (31 means end of month)', s.pay.join(', '), 'text'], ['Extra holidays (YYYY-MM-DD)', s.hol.join(', '), 'text']]}
      done={([p, h]) => {
        const pay = p.split(',').map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 31);
        set({ ...s, pay: pay.length ? pay : s.pay, hol: h.split(',').map(d => d.trim()).filter(Boolean) });
      }} />}
  </>);
}