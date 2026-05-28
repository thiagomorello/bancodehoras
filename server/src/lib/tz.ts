import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);

export const APP_TZ = 'America/Sao_Paulo';

dayjs.tz.setDefault(APP_TZ);

export function tz(input?: dayjs.ConfigType) {
  return dayjs.tz(input, APP_TZ);
}

export function parseLocalDate(yyyyMmDd: string): Date {
  const d = dayjs.tz(yyyyMmDd, 'YYYY-MM-DD', APP_TZ);
  if (!d.isValid()) throw new Error(`Data inválida: ${yyyyMmDd}`);
  return d.startOf('day').toDate();
}

export function combineDateAndTime(date: Date | string, hhmm: string): Date {
  const base = typeof date === 'string' ? dayjs.tz(date, APP_TZ) : dayjs.tz(date).tz(APP_TZ);
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) throw new Error(`Hora inválida: ${hhmm}`);
  return base.hour(h).minute(m).second(0).millisecond(0).toDate();
}

export function startOfDayTZ(date: string | Date): Date {
  return dayjs.tz(date, APP_TZ).startOf('day').toDate();
}

export function endOfDayTZ(date: string | Date): Date {
  return dayjs.tz(date, APP_TZ).endOf('day').toDate();
}

export function formatDateTZ(date: Date, fmt = 'YYYY-MM-DD'): string {
  return dayjs(date).tz(APP_TZ).format(fmt);
}

export function startOfMonthTZ(date: Date | string): Date {
  return dayjs.tz(date, APP_TZ).startOf('month').toDate();
}

export function endOfMonthTZ(date: Date | string): Date {
  return dayjs.tz(date, APP_TZ).endOf('month').toDate();
}

export function monthKeyTZ(date: Date): string {
  return dayjs(date).tz(APP_TZ).format('YYYY-MM');
}

export function nowTZ() {
  return dayjs.tz(undefined, APP_TZ);
}
