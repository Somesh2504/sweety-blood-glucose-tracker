import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import ReadingForm from '../components/ReadingForm.jsx';
import ReadingList from '../components/ReadingList.jsx';
import ReportCard from '../components/ReportCard.jsx';
import MonthlyChart from '../components/MonthlyChart.jsx';
import { formatDate, lastDayOfMonth, todayISO } from '../slots.js';

const PAGE_SIZE = 8;

function groupByDay(readings) {
  const byDate = new Map();

  for (const reading of readings) {
    const entry = byDate.get(reading.date) || { date: reading.date, total: 0, count: 0 };
    entry.total += reading.value;
    entry.count += 1;
    byDate.set(reading.date, entry);
  }

  return [...byDate.values()]
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((entry) => ({
      date: entry.date,
      label: formatDate(entry.date).replace(/ \d{4}$/, ''),
      average: Math.round((entry.total / entry.count) * 10) / 10,
    }));
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [page, setPage] = useState(1);
  const [list, setList] = useState({ readings: [], total: 0, totalPages: 1 });
  const [reports, setReports] = useState(null);
  const [chart, setChart] = useState([]);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .listReadings({ page, limit: PAGE_SIZE })
      .then((data) => {
        if (active) setList(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [page, version]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.dailyReport(selectedDate),
      api.monthToDateReport(selectedDate),
      api.monthlyReport(selectedDate),
    ])
      .then(([daily, monthToDate, monthly]) => {
        if (active) setReports({ daily, monthToDate, monthly });
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [selectedDate, version]);

  useEffect(() => {
    let active = true;
    const from = `${selectedDate.slice(0, 7)}-01`;
    const to = lastDayOfMonth(selectedDate);

    api
      .listReadings({ from, to, limit: 100 })
      .then((data) => {
        if (active) setChart(groupByDay(data.readings));
      })
      .catch(() => {
        if (active) setChart([]);
      });
    return () => {
      active = false;
    };
  }, [selectedDate, version]);

  function refresh(message) {
    setNotice(message);
    setError('');
    setEditing(null);
    setPage(1);
    setVersion((value) => value + 1);
  }

  async function handleDelete(reading) {
    if (!window.confirm(`Delete the ${reading.value} mg/dl reading on ${formatDate(reading.date)}?`)) {
      return;
    }

    try {
      await api.deleteReading(reading.id);
      refresh('Reading deleted.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">Sweety</div>
        <div className="user">
          <span>{user.name}</span>
          <button type="button" className="link-button" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <main className="layout">
        <section className="column">
          {notice && <p className="notice">{notice}</p>}
          {error && <p className="alert" role="alert">{error}</p>}

          <ReadingForm editing={editing} onSaved={refresh} onCancel={() => setEditing(null)} />

          <ReadingList
            readings={list.readings}
            page={list.page}
            totalPages={list.totalPages}
            total={list.total}
            onEdit={setEditing}
            onDelete={handleDelete}
            onChangePage={setPage}
          />
        </section>

        <section className="column">
          <div className="card">
            <div className="card-header">
              <h2>Reports</h2>
              <input
                type="date"
                value={selectedDate}
                max={todayISO()}
                onChange={(event) => setSelectedDate(event.target.value)}
                aria-label="Report date"
              />
            </div>

            <div className="report-grid">
              <ReportCard title="Daily" report={reports && reports.daily} showReadings />
              <ReportCard title="Month to date" report={reports && reports.monthToDate} />
              <ReportCard title="Previous month" report={reports && reports.monthly} />
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2>Daily averages this month</h2>
            </div>
            <MonthlyChart data={chart} />
          </div>
        </section>
      </main>
    </div>
  );
}
