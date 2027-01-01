import { useState } from 'react';
import { peso, State } from '@/lib/budget';
import { nextPayday } from '@/lib/payday';
import { billTotal, dueDate, monthKey, share, toggleBill, togglePlan, toggleSaving, toPay } from '@/lib/plan';

type Props = { s: State; set: (s: State) => void };
type Field = [label: string, value: string, type?: string];
const cents = (v: string) => Math.round(Number(v) * 100) || 0;

function Editor({ title, fields, done, remove, close }: { title: string; fields: Field[]; done: (v: string[]) => void; remove?: () => void; close: () => void }) {
  const [v, setV] = useState(fields.map(f => f[1]));
  return (
    <form className="sheet" onSubmit={e => { e.preventDefault(); done(v); close(); }}>
      <h2>{title}</h2>
      {fields.map(([label, , type = 'number'], i) => (
        <label key={label}>{label}<input type={type} step="0.01" value={v[i]} onChange={e => setV(v.map((x, n) => (n === i ? e.target.value : x)))} /></label>
      ))}
      <button>Save</button><button type="button" onClick={close}>Cancel</button>
      {remove && <button type="button" onClick={() => { remove(); close(); }}>Delete</button>}
    </form>
  );
}
const Check = ({ on, label, change }: { on: boolean; label: string; change: () => void }) => (
  <label><input type="checkbox" checked={on} onChange={change} />{label}</label>
);
const put = <T,>(list: T[], i: number, item: T) => (i < list.length ? list.map((x, n) => (n === i ? item : x)) : [...list, item]);

export function Savings({ s, set }: Props) {
  const [edit, setEdit] = useState<number | null>(null);
  const { key } = nextPayday(new Date(), s.pay, s.hol);
  const x = edit === null ? undefined : s.save[edit];
  return (<>
    <h2>Savings: {peso(s.save.reduce((a, b) => a + b.amt, 0))}</h2>
    {s.save.map((g, i) => (
      <div className="card" key={i}>
        <div className="row"><div>{g.name}<small>{peso(g.amt)}</small></div><button onClick={() => setEdit(i)}>Edit</button></div>
        {g.goal > 0 && <Check on={g.done?.[key] !== undefined} label={`Saved ${peso(g.goal)} this cutoff`} change={() => set(toggleSaving(s, i, key))} />}
      </div>
    ))}
    <button onClick={() => setEdit(s.save.length)}>Add savings</button>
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
  return (<>
    <h2>Monthly bills: {peso(billTotal(s))}</h2>
    <div className="card">
      <div className="row"><div>Set aside for bills<small>{peso(s.fund)}</small></div><button onClick={() => setFund(true)}>Edit</button></div>
      {s.bills.length > 0 && <Check on={s.plan[key] !== undefined} label={`Set aside ${peso(s.plan[key] ?? share(s))} this cutoff`} change={() => set(togglePlan(s, key))} />}
    </div>
    {s.bills.map((b, i) => (
      <div className="card" key={i}>
        <div className="row"><div>{b.name}<small>{peso(b.amt)}, due {dueDate(now, b.day).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}</small></div><button onClick={() => setEdit(i)}>Edit</button></div>
        <Check on={b.paid?.[monthKey(now)] !== undefined} label="Paid this month" change={() => set(toggleBill(s, i, monthKey(now)))} />
      </div>
    ))}
    <button onClick={() => setEdit(s.bills.length)}>Add bill</button>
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
  return <>{rows.map(([k, v]) => <div className="card row" key={k}><span>{k}</span><b>{v}</b></div>)}</>;
}

export function Settings({ s, set }: Props) {
  const [open, setOpen] = useState(false);
  return (<>
    <button onClick={() => setOpen(true)}>Paydays</button>
    {open && <Editor title="Paydays and holidays" close={() => setOpen(false)}
      fields={[['Pay days (31 means end of month)', s.pay.join(', '), 'text'], ['Extra holidays (YYYY-MM-DD)', s.hol.join(', '), 'text']]}
      done={([p, h]) => {
        const pay = p.split(',').map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 31);
        set({ ...s, pay: pay.length ? pay : s.pay, hol: h.split(',').map(d => d.trim()).filter(Boolean) });
      }} />}
  </>);
}
