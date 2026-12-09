const BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('sweety_token');
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || 'Something went wrong. Please try again.');
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  listReadings: (params = {}) => request(`/readings?${new URLSearchParams(params)}`),
  createReading: (body) => request('/readings', { method: 'POST', body: JSON.stringify(body) }),
  updateReading: (id, body) => request(`/readings/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteReading: (id) => request(`/readings/${id}`, { method: 'DELETE' }),
  dailyReport: (date) => request(`/reports/daily?date=${date}`),
  monthToDateReport: (date) => request(`/reports/month-to-date?date=${date}`),
  monthlyReport: (date) => request(`/reports/monthly?date=${date}`),
};
