import { useState } from 'react';
import { Entry, peso } from '@/lib/budget';
import { iso } from '@/lib/payday';
import { Sheet } from './Sheet';

const labels = { Input: 'Starting amount', Edit: 'Edited by you', Update: 'From email' };
export const Row = ({ e }: { e: Entry }) => (
  <li>
    <span className={`dot ${e.delta < 0 ? 'out' : 'in'}`}>{e.delta < 0 ? '↑' : '↓'}</span>
    <div className="grow">{e.type === 'Edit' && e.note ? e.note : labels[e.type]}
      <small>{new Date(e.t).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}</small></div>
    <div className="end"><b className={e.delta < 0 ? '' : 'plus'}>{e.delta < 0 ? '−' : '+'}{peso(Math.abs(e.delta))}</b><small>{peso(e.bal)}</small></div>
  </li>
);

export function HistoryModal({ entries, close }: { entries: Entry[]; close: () => void }) {
  const [month, setMonth] = useState('');
  const [page, setPage] = useState(0);
  const list = entries.filter(e => !month || iso(new Date(e.t)).startsWith(month));
  const pages = Math.max(1, Math.min(10, Math.ceil(list.length / 10)));
  return (
    <Sheet label="All transactions" close={close}>
      <label>Month and year<input type="month" value={month} onChange={e => { setMonth(e.target.value); setPage(0); }} /></label>
      <ul>{list.slice(page * 10, page * 10 + 10).map((e, i) => <Row key={i} e={e} />)}</ul>
      {!list.length && <p>No entries for this month.</p>}
      <div className="pages">{Array.from({ length: pages }, (_, i) => <button key={i} aria-current={i === page} onClick={() => setPage(i)}>{i + 1}</button>)}</div>
      <button className="wide" onClick={close}>Close</button>
    </Sheet>
  );
}