import { formatDate, slotLabel } from '../slots.js';

function rangeLabel(report) {
  if (!report) return '';
  if (report.start === report.end) return formatDate(report.start);
  return `${formatDate(report.start)} - ${formatDate(report.end)}`;
}

export default function ReportCard({ title, report, showReadings = false }) {
  return (
    <div className="report">
      <h3>{title}</h3>
      <p className="range">{rangeLabel(report)}</p>

      {!report ? (
        <p className="muted">Loading...</p>
      ) : report.stats.count === 0 ? (
        <p className="empty">No readings in this period yet.</p>
      ) : (
        <>
          <dl className="stats">
            <div>
              <dt>Highest</dt>
              <dd>{report.stats.highest}</dd>
            </div>
            <div>
              <dt>Lowest</dt>
              <dd>{report.stats.lowest}</dd>
            </div>
            <div>
              <dt>Average</dt>
              <dd>{report.stats.average.toFixed(1)}</dd>
            </div>
            <div>
              <dt>Readings</dt>
              <dd>{report.stats.count}</dd>
            </div>
          </dl>

          {showReadings && (
            <ul className="slot-list">
              {report.readings.map((reading) => (
                <li key={reading.id}>
                  <span>{slotLabel(reading.slot)}</span>
                  <strong>{reading.value}</strong>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
