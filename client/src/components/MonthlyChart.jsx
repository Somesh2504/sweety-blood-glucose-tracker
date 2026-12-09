import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function MonthlyChart({ data }) {
  if (data.length === 0) {
    return <p className="empty">No readings this month yet.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={230}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} interval="preserveStartEnd" />
        <YAxis domain={[40, 240]} tick={{ fontSize: 12 }} />
        <Tooltip formatter={(value) => [`${value} mg/dl`, 'Daily average']} />
        <Line type="monotone" dataKey="average" stroke="#0f766e" strokeWidth={2} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
