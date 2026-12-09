const SLOTS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

const SLOT_KEYS = Object.keys(SLOTS);
const MIN_VALUE = 40;
const MAX_VALUE = 600;
const MAX_READINGS_PER_DAY = 4;

function isDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function todayString(now = new Date()) {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function article(label) {
  return /^[aeiou]/i.test(label) ? 'an' : 'a';
}

// Returns an error message for the first rule that fails, or null when the reading is valid.
function validateReading(input, { existing = [], today = todayString() } = {}) {
  const { date, slot } = input || {};
  const rawValue = input ? input.value : undefined;

  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return 'Please enter a glucose value.';
  }

  const value = Number(rawValue);
  if (!Number.isInteger(value) || value < MIN_VALUE || value > MAX_VALUE) {
    return `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
  }

  if (!isDateString(date)) {
    return 'Please choose a valid date.';
  }

  if (date > today) {
    return 'Date cannot be in the future.';
  }

  if (!SLOT_KEYS.includes(slot)) {
    return 'Please choose a time slot.';
  }

  if (existing.some((reading) => reading.date === date && reading.slot === slot)) {
    return `You already have ${article(SLOTS[slot])} ${SLOTS[slot]} reading for this date.`;
  }

  if (existing.filter((reading) => reading.date === date).length >= MAX_READINGS_PER_DAY) {
    return `You can add only ${MAX_READINGS_PER_DAY} readings per day.`;
  }

  return null;
}

module.exports = {
  SLOTS,
  SLOT_KEYS,
  MIN_VALUE,
  MAX_VALUE,
  MAX_READINGS_PER_DAY,
  isDateString,
  todayString,
  validateReading,
};
