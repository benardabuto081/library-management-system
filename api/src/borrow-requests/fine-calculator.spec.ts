import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  it('returns 0 when returned on or before the due date', () => {
    const due = new Date('2026-12-10T12:00:00Z');
    const onTime = new Date('2026-12-10T10:00:00Z');
    expect(calculateFine(due, onTime, 2)).toBe(0);
  });

  it('calculates fine based on overdue days when returned late', () => {
    const due = new Date('2026-12-10T12:00:00Z');
    const lateBy3Days = new Date('2026-12-13T12:00:00Z');
    expect(calculateFine(due, lateBy3Days, 2)).toBe(6);
  });
});
