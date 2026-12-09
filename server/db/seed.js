const bcrypt = require('bcrypt');
const pool = require('../src/db');

const DEMO_EMAIL = 'demo@sweety.app';
const DEMO_PASSWORD = 'Password123';

const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

function mulberry32(seed) {
  return function random() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toDateString(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function buildReadings(days = 45) {
  const random = mulberry32(42);
  const readings = [];
  const today = new Date();

  for (let offset = days; offset >= 0; offset -= 1) {
    const day = new Date(today);
    day.setDate(day.getDate() - offset);
    const date = toDateString(day);

    for (const slot of SLOTS) {
      if (random() < 0.12) continue;
      const base = slot === 'morning' ? 95 : 145;
      const value = Math.round(base + random() * 55 - 15);
      readings.push({ date, slot, value: Math.min(600, Math.max(40, value)) });
    }
  }

  return readings;
}

async function seed() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const user = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
     RETURNING id`,
    ['Demo User', DEMO_EMAIL, passwordHash]
  );
  const userId = user.rows[0].id;

  await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

  const readings = buildReadings();
  for (const reading of readings) {
    await pool.query(
      'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
      [userId, reading.date, reading.slot, reading.value]
    );
  }

  console.log(`Seeded ${readings.length} readings for ${DEMO_EMAIL} (password: ${DEMO_PASSWORD})`);
}

seed()
  .then(() => pool.end())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
