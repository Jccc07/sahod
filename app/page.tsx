'use client';
import { useEffect, useRef, useState } from 'react';
import { adjust, peso, setAmount, State } from '@/lib/budget';
import { applyMessages, fetchEmails } from '@/lib/gmail';
import { supabase } from '@/lib/supabase';
import { useCloudState } from '@/lib/useCloudState';
import { nextPayday } from '@/lib/payday';
import { alerts } from '@/lib/plan';
import { Bills, Editor, Savings, Settings, Summary } from '@/components/Tabs';
import { Sheet } from '@/components/Sheet';
import { HistoryModal, Row } from '@/components/History';

const icons = [
  'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  'M12 3a9 9 0 1 0 9 9h-9V3zM16 3.5A9 9 0 0 1 20.5 8H16V3.5z',
  'M5 11c0-3 3-5 7-5 1 0 2 .1 3 .4L18 4v4c1 1 1.600 2 1.800 3H22v4h-2.500c-.5 1-1.500 2-2.500 2.500V20h-3v-2h-4v2H7v-2.500C5.800 16.500 5 15 5 13H3v-2h2zM15.500 11h.01',
  'M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6',
];

export default function Home() {
  const [account, setAccount] = useState({ id: '', email: '' });
  const [s, setS, ready, note] = useCloudState(account.id, account.email);
  const user = ready ? account.email : '';
  const [token, setToken] = useState('');
  const [sheet, setSheet] = useState<'' | 'add' | 'deduct' | 'set'>('');
  const [bell, setBell] = useState(false);
  const pager = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('');
  const [all, setAll] = useState(false);
  
  const [tab, setTab] = useState('Home');
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setAccount({ id: session?.user.id ?? '', email: session?.user.email ?? '' });
      setToken(t => session?.provider_token ?? (session ? t : ''));
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (ready && token) sync(token, s, user); }, [ready, token]);
  useEffect(() => {
    if (!token || !ready) return;
    const again = () => { if (!document.hidden) sync(token, s, user); };
    const timer = setInterval(again, 30000);
    document.addEventListener('visibilitychange', again);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', again); };
  }, [token, ready, s.anchor, s.seen]);
  async function sync(t: string, state: State, _email: string) {
    if (!state.anchor) return;
    try {
      const messages = await fetchEmails(t, state.anchor, state.seen);
      setS(latest => applyMessages(latest, messages));
      setStatus(`Checked ${new Date().toLocaleTimeString('en-PH', { timeStyle: 'short' })}`);
    } catch (e) {
      if (/Gmail 40[13]/.test(String(e))) setToken('');
      setStatus('Could not check email.');
    }
  }
  async function login() {
    if (!supabase) return setStatus('Add your Supabase URL and key first.');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { scopes: 'https://www.googleapis.com/auth/gmail.readonly', redirectTo: window.location.origin },
    });
    if (error) setStatus('Sign-in failed. Try again.');
  }
  const pay = nextPayday(new Date(), s.pay, s.hol);
  const length = Math.round((+pay.date - +pay.last) / 864e5);
  const tabs = ['Home', 'Summary', 'Savings', 'Bills'];
  const go = (i: number) => pager.current?.scrollTo({ left: i * pager.current.clientWidth, behavior: 'smooth' });
  const reminders = user ? alerts(s, new Date()) : [];
  if (s.skip.length) reminders.push(`${s.skip.length} email(s) could not be read. Check your total.`);

  if (!user) return (
    <main className="welcome">
      <img src="/logo.svg" width={96} alt="Sahod logo" />
      <h1>Sahod</h1><p>Know what you can spend until payday.</p>
      <button className="wide accent" onClick={login}>Continue with Google</button>
      <p>{note || (account.id ? 'Loading your budget…' : status)}</p>
    </main>
  );

  const hero = (
    <header className="hero">
      <div className="ring" style={{ '--p': `${Math.round(100 * (1 - pay.daysLeft / length))}%` } as React.CSSProperties}><b>{pay.daysLeft}</b><small>day{pay.daysLeft > 1 ? 's' : ''}</small></div>
      <span>Available until {pay.date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}</span>
      <strong>{s.bal === null ? '₱ —' : peso(s.bal)}</strong>
      {s.bal === null ? <button className="wide accent" onClick={() => setSheet('set')}>Set your amount</button> : <>
        <div className="actions">
          <button onClick={() => setSheet('deduct')}><b>−</b>Deduct</button>
          <button onClick={() => setSheet('add')}><b>+</b>Add</button>
        </div>
        <button className="link" onClick={() => setSheet('set')}>Correct the total</button>
      </>}
    </header>
  );

  return (
    <main>
      <div className="top">
        <img src="/logo.svg" width={36} alt="" /><b>Sahod</b>
        <button className="bell" aria-label={`Reminders: ${reminders.length}`} onClick={() => setBell(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2 8 2 8H4s2-2 2-8M10 21h4" /></svg>
          {reminders.length > 0 && <i>{reminders.length}</i>}
        </button>
        <button className={`pill ${token ? '' : 'off'}`} onClick={() => (token ? sync(token, s, user) : login())}>{token ? 'Auto-checking email' : 'Reconnect Gmail'}</button>
      </div>
      {note && <p className="notice">{note}</p>}
      <div className="pager" ref={pager} onScroll={e => setTab(tabs[Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth)])}>
        <section>
          {hero}
          <small>{status}</small>
          <h2>Recent activity</h2>
          <div className="card">
            <ul>{s.hist.slice(0, 5).map((e, i) => <Row key={i} e={e} />)}</ul>
            {s.hist.length ? <button className="wide" onClick={() => setAll(true)}>Show more</button> : <p>Your transactions will appear here.</p>}
          </div>
          <h2>Settings</h2>
          <Settings s={s} set={setS} signOut={() => supabase?.auth.signOut()} />
        </section>
        <section><h2>At a glance</h2>{hero}<Summary s={s} /></section>
        <section><Savings s={s} set={setS} /></section>
        <section><Bills s={s} set={setS} /></section>
      </div>
      <nav>
        {tabs.map((t, i) => <button key={t} aria-label={t} aria-current={t === tab} onClick={() => go(i)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[i]} /></svg></button>)}
      </nav>
      {bell && <Sheet label="Reminders" close={() => setBell(false)}>
        {reminders.map(r => <p className="notice" key={r}>{r}</p>)}
        {!reminders.length && <p>You’re all caught up.</p>}
        <button className="wide" onClick={() => setBell(false)}>Close</button>
      </Sheet>}
      {all && <HistoryModal entries={s.hist} close={() => setAll(false)} />}
      {sheet && <Editor key={sheet} title={{ add: 'Add money', deduct: 'Deduct money', set: 'Set total amount' }[sheet]} close={() => setSheet('')}
        fields={sheet === 'set' ? [['Amount', '']] : [['Amount', ''], ['What for? (optional)', '', 'text']]}
        done={([value, why]) => {
          const cents = Math.round(Number(value) * 100);
          if (value === '' || !Number.isFinite(cents) || (sheet !== 'set' && cents <= 0)) return;
          setS(sheet === 'set' ? setAmount(s, cents) : adjust(s, sheet === 'add' ? cents : -cents, why ?? ''));
        }} />}
    </main>
  );
}