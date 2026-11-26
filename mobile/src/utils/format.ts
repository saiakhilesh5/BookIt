const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type DateLike = string | Date | null | undefined;

const toDate = (d: DateLike) => {
  if (!d) return null;
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? null : dt;
};

const fmtTime = (dt: Date) => {
  const h = dt.getHours() % 12 || 12;
  return `${h}:${String(dt.getMinutes()).padStart(2, '0')} ${dt.getHours() >= 12 ? 'PM' : 'AM'}`;
};

export const fmtDateTime = (d: DateLike) => {
  const dt = toDate(d);
  if (!dt) return '';
  return `${DAYS[dt.getDay()]}, ${MONTHS[dt.getMonth()]} ${dt.getDate()} · ${fmtTime(dt)}`;
};

export const fmtDate = (d: DateLike) => {
  const dt = toDate(d);
  if (!dt) return '';
  return `${MONTHS[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`;
};

export const fmtMoney = (n: number | null | undefined) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(n) || 0);

export const fmtCompact = (n: number | null | undefined) =>
  new Intl.NumberFormat('en-US', { notation: 'compact' }).format(Number(n) || 0);

export const daysUntil = (d: DateLike) => {
  const dt = toDate(d);
  if (!dt) return 0;
  return Math.max(0, Math.ceil((dt.getTime() - Date.now()) / 86_400_000));
};

export const fmtCountdown = (ms: number) => {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`;
};

export const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
