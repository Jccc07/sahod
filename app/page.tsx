'use client';
import { useEffect, useState } from 'react';
import { peso, setAmount, State } from '@/lib/budget';
import { applyMessages, fetchEmails } from '@/lib/gmail';
import { supabase } from '@/lib/supabase';
import { useCloudState } from '@/lib/useCloudState';
import { nextPayday } from '@/lib/payday';
import { alerts } from '@/lib/plan';
import { Bills, Savings, Settings, Summary } from '@/components/Tabs';
import { HistoryModal, Row } from '@/components/History';

export default function Home() {
  const [account, setAccount] = useState({ id: '', email: '' });
  const [s, setS, ready, note] = useCloudState(account.id, account.email);
  const user = ready ? account.email : '';
  const [token, setToken] = useState('');
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('');
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState(false);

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
    const timer = setInterval(again, 120000);
    document.addEventListener('visibilitychange', again);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', again); };
  }, [token, ready, s.anchor, s.seen]);
  async function sync(t: string, state: State, _email: string) {
    if (!state.anchor) return;
    setBusy(true);
    try {
      const messages = await fetchEmails(t, state.anchor, state.seen);
      setS(latest => applyMessages(latest, messages));
      setStatus('Email checked.');
    } catch { setToken(''); setStatus('Could not read email. Sign in again.'); }
    setBusy(false);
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
  const amount = Math.round(Number(input) * 100);

  return (
    <main>
      {!user ? (
        <div className="hero">
          <img src="/logo.svg" width={72} alt="Sahod logo" />
          <h1>Sahod</h1><p>Know what you can spend until payday.</p>
          <button onClick={login}>Continue with Google</button><p>{note || (account.id ? 'Loading your budget…' : status)}</p>
        </div>
      ) : (
        <>
          {(tab === 'Home' || tab === 'Summary') && <div className="hero">
            <p>Available until {pay.date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}</p>
            <h1>{s.bal === null ? '₱ —' : peso(s.bal)}</h1>
            <p>{pay.daysLeft} day{pay.daysLeft > 1 ? 's' : ''} to payday</p>
          </div>}
          {(tab === 'Home' || tab === 'Summary') && alerts(s, new Date()).map(a => <p className="card" key={a}>{a}</p>)}
          {tab === 'Summary' && <Summary s={s} />}
          {tab === 'Savings' && <Savings s={s} set={setS} />}
          {tab === 'Bills' && <Bills s={s} set={setS} />}
          {tab === 'Home' && <>
          <label>Set available amount<input type="number" inputMode="decimal" value={input} onChange={e => setInput(e.target.value)} /></label>
          <button disabled={busy || input === '' || !Number.isFinite(amount)} onClick={() => { setS(setAmount(s, amount)); setInput(''); }}>Save amount</button>{' '}
          <button disabled={busy} onClick={() => (token ? sync(token, s, user) : login())}>Sync email</button>
          <p>{note || status}</p>
          {s.skip.length > 0 && <p>{s.skip.length} email(s) could not be read. Check your amount.</p>}
          <h2>Recent</h2>
          {s.hist.slice(0, 5).map((e, i) => <Row key={i} e={e} />)}
          <button onClick={() => setAll(true)}>Show more</button>
          {all && <HistoryModal entries={s.hist} close={() => setAll(false)} />}
          <Settings s={s} set={setS} />
          <button onClick={() => supabase?.auth.signOut()}>Sign out</button>
          </>}
          <nav>{['Home', 'Summary', 'Savings', 'Bills'].map(t => <button key={t} aria-current={t === tab} onClick={() => setTab(t)}>{t}</button>)}</nav>
        </>
      )}
    </main>
  );
}
