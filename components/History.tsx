import { useState } from 'react';
import { Entry, peso } from '@/lib/budget';
import { iso } from '@/lib/payday';

const labels = { Input: 'Amount added', Edit: 'Edited by you', Update: 'Updated from email' };
export const Row = ({ e }: { e: Entry }) => (
  <div className="card row">
    <div>{labels[e.type]}<small>{new Date(e.t).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}</small></div>
    <div><b>{e.delta < 0 ? '−' : '+'}{peso(Math.abs(e.delta))}</b><small>Left {peso(e.bal)}</small></div>
  </div>
);

export function HistoryModal({ entries, close }: { entries: Entry[]; close: () => void }) {
  const [month, setMonth] = useState('');
  const [page, setPage] = useState(0);
  const list = entries.filter(e => !month || iso(new Date(e.t)).startsWith(month));
  const pages = Math.max(1, Math.min(10, Math.ceil(list.length / 10)));
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="History">
      <div className="row"><h2>History</h2><button onClick={close}>Close</button></div>
      <label>Month and year<input type="month" value={month} onChange={e => { setMonth(e.target.value); setPage(0); }} /></label>
      {list.slice(page * 10, page * 10 + 10).map((e, i) => <Row key={i} e={e} />)}
      {!list.length && <p>No entries for this month.</p>}
      {Array.from({ length: pages }, (_, i) => <button key={i} aria-current={i === page} onClick={() => setPage(i)}>{i + 1}</button>)}
    </div>
  );
}
