import { parseMariBank } from './parse';
import { applyEmail, State } from './budget';

export async function fetchEmails(token: string, after: number, seen: string[]) {
  const api = async (p: string) => {
    const r = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${p}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(`Gmail ${r.status}`);
    return r.json();
  };
  const ids: string[] = [];
  let page = '';
  do {
    const r = await api(`messages?q=${encodeURIComponent(`from:maribank after:${Math.floor(after / 1000)}`)}&pageToken=${page}`);
    ids.push(...(r.messages ?? []).map((m: { id: string }) => m.id));
    page = r.nextPageToken ?? '';
  } while (page);
  return Promise.all(ids.filter(id => !seen.includes(id)).map(id => api(`messages/${id}?format=full`)));
}

const decode = (p: any): string =>
  (p.body?.data ? new TextDecoder().decode(Uint8Array.from(atob(p.body.data.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))) : '') +
  (p.parts ?? []).map(decode).join(' ');

export function applyMessages(state: State, messages: any[]) {
  return [...messages].sort((a, b) => a.internalDate - b.internalDate).reduce((s: State, m) => {
    const subject: string = m.payload.headers.find((h: any) => h.name === 'Subject')?.value ?? '';
    const doc = new DOMParser().parseFromString(decode(m.payload), 'text/html');
    doc.querySelectorAll('style,script,title').forEach(e => e.remove());
    const text = `${subject} ${doc.body.textContent}`.replace(/\s+/g, ' ').slice(0, 1500);
    return applyEmail(s, m.id, parseMariBank(text), Number(m.internalDate), subject);
  }, state);
}
