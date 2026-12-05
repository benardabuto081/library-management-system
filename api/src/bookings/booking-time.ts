// Library local time is Africa/Nairobi: UTC+3, no daylight saving.
export const LIBRARY_UTC_OFFSET_HOURS = 3;

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isRealDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// Current date (YYYY-MM-DD) and time (HH:MM) in library local time.
export function libraryNow(now: Date = new Date()): { date: string; time: string } {
  const local = new Date(now.getTime() + LIBRARY_UTC_OFFSET_HOURS * 3600000);
  const iso = local.toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

// Returns an error message, or null when the slot is acceptable.
export function checkSlot(date: string, startTime: string, endTime: string, now: Date = new Date()): string | null {
  if (startTime >= endTime) return 'endTime must be after startTime';
  const current = libraryNow(now);
  if (date < current.date) return 'Cannot book a date in the past';
  if (date === current.date && startTime <= current.time) return 'Cannot book a time that has already started';
  return null;
}
