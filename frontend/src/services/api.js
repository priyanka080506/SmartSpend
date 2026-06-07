const API_URL = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data;
}

export const api = {
  auth: {
    register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    profile: () => request('/auth/profile'),
  },
  expenses: {
    list: (params) => request(`/expenses?${new URLSearchParams(params)}`),
    create: (body) => request('/expenses', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),
  },
  income: {
    list: (params) => request(`/income?${new URLSearchParams(params)}`),
    create: (body) => request('/income', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/income/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id) => request(`/income/${id}`, { method: 'DELETE' }),
  },
  budgets: {
    list: (params) => request(`/budgets?${new URLSearchParams(params)}`),
    create: (body) => request('/budgets', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/budgets/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id) => request(`/budgets/${id}`, { method: 'DELETE' }),
  },
  analytics: {
    dashboard: (params) => request(`/analytics/dashboard?${new URLSearchParams(params)}`),
    categories: (params) => request(`/analytics/categories?${new URLSearchParams(params)}`),
    trends: (params) => request(`/analytics/trends?${new URLSearchParams(params)}`),
    incomeVsExpense: (params) => request(`/analytics/income-vs-expense?${new URLSearchParams(params)}`),
    topCategories: (params) => request(`/analytics/top-categories?${new URLSearchParams(params)}`),
    insights: () => request('/analytics/insights'),
  },
  categories: {
    list: (type) => request(`/categories${type ? `?type=${type}` : ''}`),
    create: (body) => request('/categories', { method: 'POST', body: JSON.stringify(body) }),
  },
  cache: {
    metrics: () => request('/cache/metrics'),
    performance: () => request('/cache/performance'),
    invalidate: () => request('/cache/invalidate', { method: 'POST' }),
  },
  admin: {
    userStats: () => request('/admin/users/stats'),
    systemUsage: () => request('/admin/system/usage'),
    cacheMetrics: () => request('/admin/cache/metrics'),
    comparePerformance: () => request('/admin/cache/compare'),
  },
};

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}
