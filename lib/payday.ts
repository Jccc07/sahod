export const iso = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');

function holidays(y: number, extra: string[]) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  const easter = (offset: number) => iso(new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1 + offset));
  const heroes = new Date(y, 7, 31);
  while (heroes.getDay() !== 1) heroes.setDate(heroes.getDate() - 1);
  const fixed = '01-01 04-09 05-01 06-12 08-21 11-01 11-30 12-08 12-25 12-30 12-31'.split(' ').map(d => `${y}-${d}`);
  return [...fixed, easter(-3), easter(-2), easter(-1), iso(heroes), ...extra];
}

/** Next payday after `now`, moved earlier past weekends and holidays. Day 31 means end of month. */
export function nextPayday(now: Date, days: number[], extra: string[] = []) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dates: Date[] = [];
  for (let i = -2; i <= 2; i++) for (const day of days) {
    const y = today.getFullYear(), m = today.getMonth() + i;
    const d = new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
    while (d.getDay() % 6 === 0 || holidays(d.getFullYear(), extra).includes(iso(d))) d.setDate(d.getDate() - 1);
    dates.push(d);
  }
  dates.sort((x, z) => +x - +z);
  const date = dates.find(d => d > today)!;
  const last = dates.filter(d => d <= today).pop()!;
  return { date, last, key: iso(last), daysLeft: Math.round((+date - +today) / 864e5) };
}
