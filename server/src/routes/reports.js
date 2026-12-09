const express = require('express');
const pool = require('../db');
const requireAuth = require('../middleware/auth');
const { isDateString, todayString } = require('../validation');

const router = express.Router();

router.use(requireAuth);

function stats(readings) {
  if (readings.length === 0) {
    return { count: 0, highest: null, lowest: null, average: null };
  }

  const values = readings.map((reading) => reading.value);
  const sum = values.reduce((total, value) => total + value, 0);

  return {
    count: values.length,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round((sum / values.length) * 10) / 10,
  };
}

function monthToDateRange(date) {
  return { start: `${date.slice(0, 7)}-01`, end: date };
}

function previousMonthRange(date) {
  const [year, month] = date.split('-').map(Number);
  const start = new Date(Date.UTC(year, month - 2, 1));
  const end = new Date(Date.UTC(year, month - 1, 0));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

async function readingsBetween(userId, start, end) {
  const result = await pool.query(
    `SELECT id, reading_date::text AS date, slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     ORDER BY reading_date ASC,
       CASE slot
         WHEN 'morning' THEN 1
         WHEN 'after_breakfast' THEN 2
         WHEN 'after_lunch' THEN 3
         ELSE 4
       END`,
    [userId, start, end]
  );
  return result.rows;
}

function selectedDate(req) {
  const date = req.query.date || todayString();
  return isDateString(date) ? date : null;
}

router.get('/daily', async (req, res, next) => {
  try {
    const date = selectedDate(req);
    if (!date) {
      return res.status(400).json({ error: 'Please choose a valid date.' });
    }

    const readings = await readingsBetween(req.user.id, date, date);
    return res.json({
      type: 'daily',
      start: date,
      end: date,
      stats: stats(readings),
      readings,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/month-to-date', async (req, res, next) => {
  try {
    const date = selectedDate(req);
    if (!date) {
      return res.status(400).json({ error: 'Please choose a valid date.' });
    }

    const { start, end } = monthToDateRange(date);
    const readings = await readingsBetween(req.user.id, start, end);
    return res.json({ type: 'month-to-date', start, end, stats: stats(readings) });
  } catch (err) {
    return next(err);
  }
});

router.get('/monthly', async (req, res, next) => {
  try {
    const date = selectedDate(req);
    if (!date) {
      return res.status(400).json({ error: 'Please choose a valid date.' });
    }

    const { start, end } = previousMonthRange(date);
    const readings = await readingsBetween(req.user.id, start, end);
    return res.json({ type: 'monthly', start, end, stats: stats(readings) });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
