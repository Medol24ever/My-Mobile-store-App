import type { Lang } from '../theme';

const nf = (decimals: number) => new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export function num(n: number, decimals = 0): string {
  const safe = Number.isFinite(n) ? n : 0;
  return nf(decimals).format(safe);
}

export function money(n: number, decimals = 2): string {
  return num(n, decimals);
}

export function currency(lang: Lang): string {
  return lang === 'ar' ? 'ج.م' : 'EGP';
}

export function moneyFull(n: number, lang: Lang, decimals = 2): string {
  return `${num(n, decimals)} ${currency(lang)}`;
}

export function compact(n: number): string {
  const a = Math.abs(n);
  if (a >= 1000000) return `${num(n / 1000000, 1)}M`;
  if (a >= 1000) return `${num(n / 1000, a >= 10000 ? 0 : 1)}k`;
  return num(n, 0);
}

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const AR_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad(v: number) {
  return v < 10 ? `0${v}` : `${v}`;
}

export function timeLabel(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const h = d.getHours();
  const m = pad(d.getMinutes());
  if (lang === 'ar') {
    const period = h < 12 ? 'ص' : 'م';
    const hh = h % 12 === 0 ? 12 : h % 12;
    return `${pad(hh)}:${m} ${period}`;
  }
  const period = h < 12 ? 'AM' : 'PM';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${pad(hh)}:${m} ${period}`;
}

export function dateLabel(iso: string, lang: Lang, withTime = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const months = lang === 'ar' ? AR_MONTHS : EN_MONTHS;
  const base = lang === 'ar'
    ? `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`
    : `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  return withTime ? `${base} · ${timeLabel(iso, lang)}` : base;
}

export function dayLabel(iso: string | Date, lang: Lang): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const days = lang === 'ar' ? AR_DAYS : EN_DAYS;
  return days[d.getDay()];
}

export function shortDate(iso: string | Date, lang: Lang): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const months = lang === 'ar' ? AR_MONTHS : EN_MONTHS;
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

export function sameDay(a: string | Date, b: Date): boolean {
  const x = typeof a === 'string' ? new Date(a) : a;
  return x.getFullYear() === b.getFullYear() && x.getMonth() === b.getMonth() && x.getDate() === b.getDate();
}

export function daysAgo(n: number): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}

export function pct(n: number): string {
  return `${num(n, 1)}%`;
}
