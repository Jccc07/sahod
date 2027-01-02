import { useState } from 'react';
import { Sheet } from './Sheet';
import { Swipe } from './Swipe';
import { peso, State } from '@/lib/budget';
import { nextPayday } from '@/lib/payday';
import { added, billTotal, dueDate, finished, monthKey, paidCount, reached, share, toggleBill, setTyped, typed, togglePlan, toggleSaving, toPay } from '@/lib/plan';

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
  const [entry, setEntry] = useState<{ i: number; n: number } | null>(null);
  const { key } = nextPayday(new Date(), s.pay, s.hol);
  const x = edit === null ? undefined : s.save[edit];
  return (<>
    <header className="banner violet"><span>Total savings</span><strong>{peso(s.save.reduce((a, b) => a + b.amt, 0))}</strong></header>
    <h2>Your goals</h2>
    {s.save.map((g, i) => (
      <Swipe key={`${i}-${s.save.length}`} label={g.name} remove={() => set({ ...s, save: s.save.filter((_, n) => n !== i) })}>
      <div className="card goal">
        <button className="head" onClick={() => setEdit(i)}><span>{g.name}<small>Tap to edit</small></span><b>{peso(g.amt)}</b></button>
        {g.goal > 0 && <label className="switch"><span>{peso(g.goal)} per cutoff
          <small>{reached(g, key) ? 'Reached this cutoff' : typed(g, key).length ? 'Locked: you added a smaller amount' : 'Not yet saved'}</small></span>
          <input type="checkbox" role="switch" checked={reached(g, key)} disabled={typed(g, key).length > 0} onChange={() => set(toggleSaving(s, i, key))} /></label>}
        {typed(g, key).length > 0 && <p className="added">Added this cutoff: <b>{peso(added(g, key))}</b></p>}
        <ul>{typed(g, key).map((value, n) => (
          <li key={n}><span className="grow">{peso(value)}</span>
            <button onClick={() => setEntry({ i, n })}>Edit</button>
            <button className="danger" onClick={() => set(setTyped(s, i, key, n, 0))}>Delete</button></li>
        ))}</ul>
        <button className="wide" onClick={() => setEntry({ i, n: -1 })}>+ Add amount</button>
      </div>
      </Swipe>
    ))}
    <button className="wide dashed" onClick={() => setEdit(s.save.length)}>+ New savings goal</button>
    {entry && <Editor title={`${entry.n < 0 ? 'Add to' : 'Edit amount in'} ${s.save[entry.i].name}`} close={() => setEntry(null)}
      fields={[['Amount', entry.n < 0 ? '' : String(typed(s.save[entry.i], key)[entry.n] / 100)]]}
      done={([v]) => { if (cents(v) > 0) set(setTyped(s, entry.i, key, entry.n, cents(v))); }} />}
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
      {(total > 0 || s.plan[key] !== undefined) && <label className="switch"><span>I set aside {peso(s.plan[key] ?? share(s))} this cutoff</span><input type="checkbox" role="switch" checked={s.plan[key] !== undefined} onChange={() => set(togglePlan(s, key))} /></label>}
    </div>
    {[false, true].map(installment => {
      const group = s.bills.map((b, i) => ({ b, i })).filter(x => !!x.b.term === installment);
      return group.length > 0 && <div key={String(installment)}>
        <h2>{installment ? 'Installments (with an end)' : 'Ongoing bills'}</h2>
        {group.map(({ b, i }) => {
          const month = monthKey(now);
          const ticked = b.paid?.[month] !== undefined, done = finished(b), count = paidCount(b);
          const due = dueDate(now, b.day);
          return (
            <Swipe key={`${i}-${s.bills.length}`} label={b.name} remove={() => set({ ...s, bills: s.bills.filter((_, k) => k !== i) })}>
            <div className={`card bill ${done || ticked ? 'paid' : ''}`}>
              <div className="date"><small>{done ? 'Done' : due.toLocaleDateString('en-PH', { month: 'short' })}</small><b>{done ? '✓' : due.getDate()}</b></div>
              <button className="head grow" onClick={() => setEdit(i)}><span>{b.name}
                <small>{done ? 'Fully paid. Swipe left to delete.' : ticked ? `${peso(b.amt)} · paid this month` : peso(b.amt)}</small>
                {b.term && <><small>{count} of {b.term} paid · {Math.max(0, b.term - count)} left</small><progress max={b.term} value={count} /></>}</span></button>
              {(!done || ticked) && <input type="checkbox" className="round" aria-label={`${b.name} paid this month`} checked={ticked} onChange={() => set(toggleBill(s, i, month))} />}
            </div>
            </Swipe>
          );
        })}
      </div>;
    })}
    <button className="wide dashed" onClick={() => setEdit(s.bills.length)}>+ New bill</button>
    {edit !== null && <Editor title="Monthly bill" close={() => setEdit(null)}
      fields={[['Name', x?.name ?? '', 'text'], ['Monthly amount', x ? String(x.amt / 100) : ''], ['Due day (31 means end of month)', x ? String(x.day) : ''],
        ['Total number of payments (leave blank if it never ends)', x?.term ? String(x.term) : ''], ['Payments already made (installments only)', x?.term ? String(paidCount(x)) : '0']]}
      done={([name, amt, day, term, made]) => {
        const total = Math.max(0, parseInt(term) || 0);
        const before = total ? Math.min(total, Math.max(0, parseInt(made) || 0)) - Object.keys(x?.paid ?? {}).length : 0;
        set({ ...s, bills: put(s.bills, edit, { ...x, name: name || 'Bill', amt: cents(amt), day: Math.min(31, Math.max(1, parseInt(day) || 31)), term: total || undefined, before }) });
      }}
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