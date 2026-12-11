const RAW_API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');
const API_URL = RAW_API_URL.replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 65000;
const TOKEN_KEY = 'expense_tracker_token';

export const CATEGORIES = ['Food', 'Travel', 'Bills', 'Shopping', 'Other'];

export const CATEGORY_COLORS = {
  Food: '#10b981',
  Travel: '#3b82f6',
  Bills: '#f59e0b',
  Shopping: '#ec4899',
  Other: '#8b5cf6',
};

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// Build query string skipping empty values
function buildQueryString(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'All') {
      query.set(key, String(value));
    }
  });
  const str = query.toString();
  return str ? `?${str}` : '';
}

// Shared fetch wrapper that attaches Bearer token, enforces timeout, handles 401/204, and parses backend errors
async function request(path, options = {}, { skipAuthRedirect = false } = {}) {
  if (!API_URL) {
    throw new Error('VITE_API_URL is not configured. Set it in your deployment environment.');
  }

  const token = getToken();
  const headers = { ...(options.headers || {}) };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const timeoutController = new AbortController();
  let didTimeout = false;
  const externalSignal = options.signal;

  const onExternalAbort = () => timeoutController.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      timeoutController.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timeoutId = setTimeout(() => {
    didTimeout = true;
    timeoutController.abort();
  }, REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      signal: timeoutController.signal,
    });
  } catch (err) {
    if (didTimeout) {
      throw new Error('Request timed out. The server may be waking up—please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }

  if (response.status === 401 && !skipAuthRedirect) {
    clearToken();
    if (window.location.pathname !== '/login') {
      window.location.assign('/login');
    }
    throw new Error('Session expired. Please log in again.');
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const data = await response.json();
      if (data && data.message) {
        message = data.message;
      }
    } catch {
      // Keep fallback error message if response is not JSON
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// Auth API
export function registerUser(payload) {
  return request(
    '/api/auth/register',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    { skipAuthRedirect: true }
  );
}

export function loginUser(payload) {
  return request(
    '/api/auth/login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    { skipAuthRedirect: true }
  );
}

export function getMe({ signal } = {}) {
  return request('/api/auth/me', { signal }, { skipAuthRedirect: true });
}

export function updateBudget(monthlyBudget) {
  return request('/api/auth/budget', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ monthlyBudget }),
  });
}

// Expenses API
export function getExpenses(filters = {}, { signal } = {}) {
  return request(`/api/expenses${buildQueryString(filters)}`, { signal });
}

export function createExpense(payload) {
  return request('/api/expenses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateExpense(id, payload) {
  return request(`/api/expenses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteExpense(id) {
  return request(`/api/expenses/${id}`, {
    method: 'DELETE',
  });
}

export function getSummary(month, { signal } = {}) {
  return request(`/api/summary${buildQueryString({ month })}`, { signal });
}

// Download matching expenses as a CSV file
export async function exportExpensesCsv(filters = {}) {
  if (!API_URL) {
    throw new Error('VITE_API_URL is not configured. Set it in your deployment environment.');
  }
  const token = getToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await fetch(`${API_URL}/api/expenses/export${buildQueryString(filters)}`, {
    headers,
  });

  if (response.status === 401) {
    clearToken();
    window.location.assign('/login');
    throw new Error('Session expired. Please log in again.');
  }

  if (!response.ok) {
    let message = 'Failed to export CSV';
    try {
      const data = await response.json();
      if (data && data.message) message = data.message;
    } catch {
      // Ignore JSON parse failure
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'expenses.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
