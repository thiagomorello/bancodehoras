import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/pt-br';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);
dayjs.locale('pt-br');

export const APP_TZ = 'America/Sao_Paulo';
dayjs.tz.setDefault(APP_TZ);

export function tz(input?: dayjs.ConfigType) {
  return dayjs.tz(input, APP_TZ);
}

export function todayISO(): string {
  return tz().format('YYYY-MM-DD');
}

export function formatDateBR(input: dayjs.ConfigType): string {
  return tz(input).format('DD/MM/YYYY');
}

export function formatDateTimeBR(input: dayjs.ConfigType): string {
  return tz(input).format('DD/MM/YYYY HH:mm');
}

export function monthLabelBR(yyyyMm: string): string {
  return dayjs.tz(yyyyMm + '-01', 'YYYY-MM-DD', APP_TZ).format('MMM/YY');
}

export function formatHours(h: number): string {
  const sign = h < 0 ? '-' : '';
  const abs = Math.abs(h);
  const hh = Math.floor(abs);
  const mm = Math.round((abs - hh) * 60);
  return `${sign}${hh}h${mm > 0 ? ` ${mm}min` : ''}`;
}

export function formatHoursDecimal(h: number): string {
  return `${h.toFixed(2)}h`;
}

export { dayjs };
