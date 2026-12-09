const { validateReading } = require('../src/validation');

const today = '2026-10-15';

function messageFor(input, existing = []) {
  return validateReading(input, { existing, today });
}

describe('validateReading', () => {
  test('requires a value', () => {
    expect(messageFor({ date: today, slot: 'morning' })).toBe('Please enter a glucose value.');
    expect(messageFor({ date: today, slot: 'morning', value: '' })).toBe('Please enter a glucose value.');
  });

  test('rejects values outside 40-600', () => {
    expect(messageFor({ date: today, slot: 'morning', value: 39 })).toBe(
      'Value must be between 40 and 600 mg/dl.'
    );
    expect(messageFor({ date: today, slot: 'morning', value: 601 })).toBe(
      'Value must be between 40 and 600 mg/dl.'
    );
  });

  test('rejects decimal values', () => {
    expect(messageFor({ date: today, slot: 'morning', value: 98.6 })).toBe(
      'Value must be between 40 and 600 mg/dl.'
    );
  });

  test('rejects future dates', () => {
    expect(messageFor({ date: '2026-10-16', slot: 'morning', value: 100 })).toBe(
      'Date cannot be in the future.'
    );
  });

  test('allows only one reading per slot per day', () => {
    const existing = [{ date: today, slot: 'after_lunch', value: 140 }];
    expect(messageFor({ date: today, slot: 'after_lunch', value: 150 }, existing)).toBe(
      'You already have an After lunch reading for this date.'
    );
  });

  test('allows at most four readings per day', () => {
    const existing = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'].map((slot) => ({
      date: today,
      slot,
      value: 120,
    }));
    expect(messageFor({ date: today, slot: 'morning', value: 100 }, existing)).toBe(
      'You already have a Morning (fasting) reading for this date.'
    );
  });

  test('stops at four readings a day even when the slots differ', () => {
    const existing = [
      { date: today, slot: 'morning', value: 95 },
      { date: today, slot: 'after_breakfast', value: 140 },
      { date: today, slot: 'after_lunch', value: 150 },
      { date: today, slot: 'after_dinner', value: 160 },
    ];
    const message = validateReading(
      { date: today, slot: 'morning', value: 100 },
      { existing: existing.slice(1).concat([{ date: today, slot: 'extra', value: 120 }]), today }
    );
    expect(message).toBe('You can add only 4 readings per day.');
  });

  test('accepts a valid reading', () => {
    expect(messageFor({ date: today, slot: 'morning', value: 98 })).toBeNull();
  });
});
