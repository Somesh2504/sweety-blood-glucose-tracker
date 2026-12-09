import { formatDate, slotLabel } from '../slots.js';

export default function ReadingList({ readings, page, totalPages, total, onEdit, onDelete, onChangePage }) {
  return (
    <div className="card">
      <div className="card-header">
        <h2>Your readings</h2>
        <span className="muted">{total} in total</span>
      </div>

      {readings.length === 0 ? (
        <p className="empty">No readings yet. Add your first one above.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Time slot</th>
              <th className="number">Value (mg/dl)</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {readings.map((reading) => (
              <tr key={reading.id}>
                <td>{formatDate(reading.date)}</td>
                <td>{slotLabel(reading.slot)}</td>
                <td className="number">{reading.value}</td>
                <td className="actions">
                  <button type="button" className="link-button" onClick={() => onEdit(reading)}>
                    Edit
                  </button>
                  <button type="button" className="link-button danger" onClick={() => onDelete(reading)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {totalPages > 1 && (
        <div className="pagination">
          <button type="button" className="secondary" disabled={page <= 1} onClick={() => onChangePage(page - 1)}>
            Previous
          </button>
          <span className="muted">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="secondary"
            disabled={page >= totalPages}
            onClick={() => onChangePage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
