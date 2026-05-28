import { combineDateAndTime } from './tz';

export function calculateHours(date: Date | string, startTime: string, endTime: string): number {
  const start = combineDateAndTime(date, startTime).getTime();
  const end = combineDateAndTime(date, endTime).getTime();
  if (end <= start) {
    throw new Error('endTime deve ser posterior a startTime (sem suporte a virada de dia)');
  }
  const hours = (end - start) / (1000 * 60 * 60);
  return Math.round(hours * 100) / 100;
}

export function isValidHHMM(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}
