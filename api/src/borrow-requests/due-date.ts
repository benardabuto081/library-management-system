export const MAX_LOAN_DAYS = 60;
export const DEFAULT_LOAN_DAYS = 14;

const DAY_MS = 86400000;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

// Returns the parsed date, or null when the text is not a real ISO date.
export function parseDueDate(value: string): Date | null {
  if (DATE_ONLY.test(value)) {
    const d = new Date(`${value}T23:59:59Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value ? d : null;
  }
  if (ISO_TIMESTAMP.test(value)) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

// Returns an error message, or null when the due date is acceptable.
export function checkDueDate(value: string, now: Date = new Date()): string | null {
  const d = parseDueDate(value);
  if (!d) return 'dueDate must be a valid ISO date, for example 2026-12-25';
  if (d.getTime() <= now.getTime()) return 'dueDate must be in the future';
  if (d.getTime() > now.getTime() + MAX_LOAN_DAYS * DAY_MS) {
    return `dueDate cannot be more than ${MAX_LOAN_DAYS} days ahead`;
  }
  return null;
}
