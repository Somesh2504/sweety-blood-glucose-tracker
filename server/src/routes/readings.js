const express = require('express');
const pool = require('../db');
const requireAuth = require('../middleware/auth');
const { validateReading } = require('../validation');

const router = express.Router();

router.use(requireAuth);

const SLOT_ORDER = `CASE slot
  WHEN 'morning' THEN 1
  WHEN 'after_breakfast' THEN 2
  WHEN 'after_lunch' THEN 3
  ELSE 4
END`;

async function readingsForDate(userId, date, excludeId = null) {
  const result = await pool.query(
    `SELECT id, reading_date::text AS date, slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND ($3::int IS NULL OR id <> $3::int)`,
    [userId, date, excludeId]
  );
  return result.rows;
}

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const conditions = ['user_id = $1'];
    const params = [req.user.id];

    if (req.query.from) {
      params.push(req.query.from);
      conditions.push(`reading_date >= $${params.length}`);
    }
    if (req.query.to) {
      params.push(req.query.to);
      conditions.push(`reading_date <= $${params.length}`);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const countResult = await pool.query(`SELECT COUNT(*)::int AS total FROM readings ${where}`, params);
    const total = countResult.rows[0].total;

    const listParams = [...params, limit, (page - 1) * limit];
    const result = await pool.query(
      `SELECT id, reading_date::text AS date, slot, value
       FROM readings
       ${where}
       ORDER BY reading_date DESC, ${SLOT_ORDER}
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    return res.json({
      readings: result.rows,
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const input = {
      date: req.body.date,
      slot: req.body.slot,
      value: req.body.value,
    };

    const shapeError = validateReading(input);
    if (shapeError) {
      return res.status(400).json({ error: shapeError });
    }

    const existing = await readingsForDate(req.user.id, input.date);
    const error = validateReading(input, { existing });
    if (error) {
      return res.status(400).json({ error });
    }

    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, reading_date::text AS date, slot, value`,
      [req.user.id, input.date, input.slot, Number(input.value)]
    );

    return res.status(201).json({ reading: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'You already have a reading for this date and time slot.' });
    }
    return next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const current = await pool.query(
      'SELECT id, reading_date::text AS date FROM readings WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (current.rowCount === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    const input = {
      date: req.body.date || current.rows[0].date,
      slot: req.body.slot,
      value: req.body.value,
    };

    const existing = await readingsForDate(req.user.id, input.date, id);
    const error = validateReading(input, { existing });
    if (error) {
      return res.status(400).json({ error });
    }

    const result = await pool.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3, updated_at = now()
       WHERE id = $4 AND user_id = $5
       RETURNING id, reading_date::text AS date, slot, value`,
      [input.date, input.slot, Number(input.value), id, req.user.id]
    );

    return res.json({ reading: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'You already have a reading for this date and time slot.' });
    }
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [Number(req.params.id), req.user.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
