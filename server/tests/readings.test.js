const request = require('supertest');
const app = require('../src/app');
const { resetDatabase, closePool } = require('./helpers');

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

const today = daysAgo(0);

async function registerUser(email) {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'Password123' });
  return response.body.token;
}

beforeAll(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await closePool();
});

describe('auth', () => {
  test('registers a user and returns a token', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'asha@example.com', password: 'Password123' });

    expect(response.status).toBe(201);
    expect(response.body.token).toBeTruthy();
    expect(response.body.user.email).toBe('asha@example.com');
  });

  test('does not allow the same email twice', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'asha@example.com', password: 'Password123' });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('An account with this email already exists.');
  });

  test('rejects a wrong password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Email or password is incorrect.');
  });

  test('rejects requests without a token', async () => {
    const response = await request(app).get('/api/readings');
    expect(response.status).toBe(401);
  });
});

describe('readings', () => {
  let token;

  beforeAll(async () => {
    token = await registerUser('readings@example.com');
  });

  test('creates a reading', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'morning', value: 98 });

    expect(response.status).toBe(201);
    expect(response.body.reading).toMatchObject({ date: today, slot: 'morning', value: 98 });
  });

  test('rejects a missing value', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'after_lunch' });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Please enter a glucose value.');
  });

  test('rejects a value outside the allowed range', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'after_lunch', value: 30 });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects a future date', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: daysAgo(-1), slot: 'after_lunch', value: 130 });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Date cannot be in the future.');
  });

  test('rejects a second reading in the same slot on the same day', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'morning', value: 110 });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('You already have a Morning (fasting) reading for this date.');
  });

  test('updates a reading', async () => {
    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'after_dinner', value: 160 });

    const response = await request(app)
      .put(`/api/readings/${created.body.reading.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'after_dinner', value: 150 });

    expect(response.status).toBe(200);
    expect(response.body.reading.value).toBe(150);
  });

  test('deletes a reading', async () => {
    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: daysAgo(1), slot: 'after_breakfast', value: 140 });

    const response = await request(app)
      .delete(`/api/readings/${created.body.reading.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(204);
  });

  test('paginates the list of readings', async () => {
    for (let day = 2; day <= 26; day += 1) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: daysAgo(day), slot: 'morning', value: 95 });
    }

    const firstPage = await request(app)
      .get('/api/readings?page=1&limit=20')
      .set('Authorization', `Bearer ${token}`);

    expect(firstPage.status).toBe(200);
    expect(firstPage.body.readings).toHaveLength(20);
    expect(firstPage.body.total).toBe(27);
    expect(firstPage.body.totalPages).toBe(2);

    const secondPage = await request(app)
      .get('/api/readings?page=2&limit=20')
      .set('Authorization', `Bearer ${token}`);

    expect(secondPage.body.readings).toHaveLength(7);
  });
});

describe('reports', () => {
  let token;
  let otherToken;

  beforeAll(async () => {
    token = await registerUser('reports@example.com');
    otherToken = await registerUser('other@example.com');

    const readings = [
      { date: daysAgo(0), slot: 'morning', value: 90 },
      { date: daysAgo(0), slot: 'after_lunch', value: 150 },
      { date: daysAgo(0), slot: 'after_dinner', value: 120 },
    ];

    for (const reading of readings) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send(reading);
    }
  });

  test('returns the daily report with stats and readings', async () => {
    const response = await request(app)
      .get(`/api/reports/daily?date=${today}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.stats).toEqual({ count: 3, highest: 150, lowest: 90, average: 120 });
    expect(response.body.readings).toHaveLength(3);
  });

  test('returns an empty daily report for a day without readings', async () => {
    const response = await request(app)
      .get(`/api/reports/daily?date=${daysAgo(3)}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.body.stats).toEqual({ count: 0, highest: null, lowest: null, average: null });
    expect(response.body.readings).toHaveLength(0);
  });

  test('returns month-to-date and monthly reports', async () => {
    const monthToDate = await request(app)
      .get(`/api/reports/month-to-date?date=${today}`)
      .set('Authorization', `Bearer ${token}`);
    const monthly = await request(app)
      .get(`/api/reports/monthly?date=${today}`)
      .set('Authorization', `Bearer ${token}`);

    expect(monthToDate.status).toBe(200);
    expect(monthToDate.body.start.slice(8)).toBe('01');
    expect(monthToDate.body.end).toBe(today);

    expect(monthly.status).toBe(200);
    expect(monthly.body.start < monthly.body.end).toBe(true);
  });

  test('keeps each user to their own readings', async () => {
    const response = await request(app)
      .get(`/api/reports/daily?date=${today}`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(response.body.stats.count).toBe(0);
  });

  test('does not let a user delete another user reading', async () => {
    const list = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${token}`);

    const response = await request(app)
      .delete(`/api/readings/${list.body.readings[0].id}`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(response.status).toBe(404);
  });
});
