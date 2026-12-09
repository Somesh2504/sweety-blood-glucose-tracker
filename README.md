# Sweety - Blood Glucose Tracker

Sweety is a small web app where a diabetes patient records up to four blood glucose readings a day and views daily and monthly reports.

- **Backend:** Node.js, Express, PostgreSQL (`pg`), bcrypt, JWT
- **Frontend:** React (Vite), React Router, Recharts
- **Tests:** Jest + Supertest (API), Vitest + React Testing Library (client)

## Features

- Sign up and log in. Passwords are hashed with bcrypt, and every reading query is scoped to the logged-in user.
- Add, view, edit and delete readings. Each reading has a date, one of four time slots and a value in mg/dl.
- Validation with clear error messages, on both the client and the server (see the table below).
- Daily report for a selected date, including the readings for that day.
- Month-to-date report (1st of the month to the selected date).
- Monthly report for the whole previous month.
- Each report shows highest, lowest, average (rounded to one decimal) and the number of readings, with an empty state when there is no data.

### Bonus tasks

Implemented:

- Pagination on `GET /api/readings` (`?page=1&limit=20`).
- A line chart of daily averages for the selected month (Recharts).
- `docker-compose.yml` that starts PostgreSQL.
- Frontend tests with React Testing Library for the reading form.

Not attempted: Redis report caching, the BullMQ reminder job, and the doctor role.

## Project structure

```
sweety/
├── server/
│   ├── db/
│   │   ├── migrations/001_init.sql   # tables and constraints
│   │   ├── migrate.js                # small migration runner
│   │   └── seed.js                   # demo user with sample readings
│   ├── src/
│   │   ├── app.js                    # express app
│   │   ├── index.js                  # starts the server
│   │   ├── config.js
│   │   ├── db.js                     # pg pool
│   │   ├── validation.js             # reading rules and error messages
│   │   ├── middleware/auth.js
│   │   └── routes/                   # auth, readings, reports
│   └── tests/                        # jest + supertest
├── client/
│   └── src/
│       ├── pages/                    # Login, Register, Dashboard
│       ├── components/               # form, list, report cards, chart
│       ├── api.js
│       ├── auth.jsx
│       └── slots.js
├── docker-compose.yml                # PostgreSQL only
├── .env.example
└── README.md
```

## Prerequisites

- Node.js 18 or newer
- PostgreSQL 14 or newer (or Docker)

## Setup

1. Install dependencies:

   ```bash
   npm run install:all
   ```

2. Create the database:

   ```bash
   createdb sweety
   # or: docker compose up -d
   ```

3. Create your environment file and adjust the credentials if needed:

   ```bash
   cp .env.example server/.env
   ```

4. Create the tables:

   ```bash
   npm run migrate
   ```

5. (Optional) Load the demo user and sample readings:

   ```bash
   npm run seed
   ```

   Demo login: `demo@sweety.app` / `Password123`

6. Start the API on port 4000:

   ```bash
   npm run dev:server
   ```

7. In a second terminal, start the client on port 5173:

   ```bash
   npm run dev:client
   ```

   Open http://localhost:5173. Vite proxies `/api` to the server.

## Running the tests

```bash
npm test
```

The server tests use a separate database, `sweety_test`, and reset its schema before running:

```bash
createdb sweety_test
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/sweety_test npm test --prefix server
npm test --prefix client
```

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account, returns a JWT |
| POST | `/api/auth/login` | Log in, returns a JWT |
| GET | `/api/auth/me` | Current user |
| GET | `/api/readings` | List readings, paginated (`page`, `limit`), optional `from` and `to` dates |
| POST | `/api/readings` | Add a reading |
| PUT | `/api/readings/:id` | Update a reading |
| DELETE | `/api/readings/:id` | Delete a reading |
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Report for one day, with its readings |
| GET | `/api/reports/month-to-date?date=YYYY-MM-DD` | 1st of the month to the date |
| GET | `/api/reports/monthly?date=YYYY-MM-DD` | The whole previous month |

All `/api/readings` and `/api/reports` routes need an `Authorization: Bearer <token>` header.

## Validation rules

| Rule | Message |
| --- | --- |
| Value is required | Please enter a glucose value. |
| Whole number between 40 and 600 | Value must be between 40 and 600 mg/dl. |
| One reading per slot per day | You already have an After lunch reading for this date. |
| At most four readings a day | You can add only 4 readings per day. |
| Date cannot be in the future | Date cannot be in the future. |

The client checks the value rules before submitting so the message appears immediately. The server checks every rule again, and it owns the rules that need the database (duplicate slot, four per day).

## Notes

Assumptions:

- A reading date is a calendar date, not a timestamp. "Today" is the server's local date, and the client never offers a future date in the picker.
- The four slots are fixed (`morning`, `after_breakfast`, `after_lunch`, `after_dinner`). A unique constraint on `(user_id, reading_date, slot)` enforces one reading per slot per day. That already caps a day at four readings; the explicit four-per-day check stays in place because the requirement lists it.
- The monthly report is relative to the selected date, not to today, so the report can be checked for any date. The default date is today.
- The chart shows the daily average for every day of the selected date's month, so a month with no readings shows an empty state instead of a broken chart.
- Authentication is a JWT kept in `localStorage`. It keeps the exercise small, but it is readable by JavaScript, so a production version would use an httpOnly cookie with refresh tokens.
- `docker-compose.yml` starts only PostgreSQL. The app runs with `npm run dev:*` so the frontend keeps its dev server and proxy.

What I would improve with more time:

- Integration tests that run against a disposable database in CI, plus coverage for the report ranges across month and year boundaries.
- Rate limiting and account lockout on login.
- A softer mobile layout: the two-column dashboard collapses to one column below 900px, but the tables still scroll awkwardly on small screens.
- Caching the report queries in Redis once the reading history grows.
