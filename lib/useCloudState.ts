import { useEffect, useRef, useState } from 'react';
import { fresh, State } from './budget';
import { supabase } from './supabase';

/** Budget state stored in Supabase. A version number stops a stale device from overwriting newer data. */
export function useCloudState(userId: string, email: string) {
  const [s, setS] = useState<State>(fresh);
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState('');
  const version = useRef(0);
  const synced = useRef<State | null>(null);
  const latest = useRef(s);
  const queue = useRef(Promise.resolve());
  latest.current = s;

  async function load() {
    const { data, error } = await supabase!.from('budgets').select('state,version').eq('user_id', userId).maybeSingle();
    if (error) return setNote('Could not load your data. Reload to try again.');
    let state: State = { ...fresh(), ...data?.state };
    if (!data) {
      // First sign-in: bring over data already saved on this device
      state = { ...fresh(), ...JSON.parse(localStorage.getItem(`sahod:${email}`) ?? '{}') };
      const res = await supabase!.from('budgets').insert({ user_id: userId, state });
      if (res.error) return setNote('Could not create your data. Reload to try again.');
    }
    version.current = data?.version ?? 1;
    synced.current = state;
    setS(state);
    setReady(true);
  }

  useEffect(() => {
    setReady(false); setS(fresh()); synced.current = null;
    if (!userId) return;
    load();
    const refresh = () => { if (!document.hidden && latest.current === synced.current) load(); };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [userId]);

  useEffect(() => {
    if (!ready || s === synced.current) return;
    queue.current = queue.current.then(async () => {
      if (s !== latest.current || s === synced.current) return;
      const { data, error } = await supabase!.from('budgets').update({ state: s, version: version.current + 1 })
        .eq('user_id', userId).eq('version', version.current).select('version');
      if (error) return setNote('Not saved. Check your connection, then make the change again.');
      if (!data.length) { setNote('Loaded newer data from another device. Check your last change.'); return load(); }
      version.current += 1;
      synced.current = s;
      setNote('');
    });
  }, [s, ready]);

  return [s, setS, ready, note] as const;
}
