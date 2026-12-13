const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'gitlyze_token';
const GUEST_KEY = 'gitlyze_guest_id';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getGuestId() {
  let id = localStorage.getItem(GUEST_KEY);
  if (!id || !/^[a-zA-Z0-9_-]{8,80}$/.test(id)) {
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? `g-${crypto.randomUUID()}`
        : `g-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    localStorage.setItem(GUEST_KEY, id);
  }
  return id;
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    'x-guest-id': getGuestId(),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.code = data.code;
    throw error;
  }

  return data;
}

export const authApi = {
  quickSignup: (name) => request('/auth/quick', { method: 'POST', body: JSON.stringify({ name }) }),
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
};

export const analysisApi = {
  analyze: (repositoryUrl, forceRefresh = false) =>
    request('/analysis', {
      method: 'POST',
      body: JSON.stringify({ repositoryUrl, forceRefresh }),
    }),
  list: () => request('/analysis'),
  getById: (id) => request(`/analysis/${encodeURIComponent(id)}`),
  claim: (id) => request(`/analysis/${encodeURIComponent(id)}/claim`, { method: 'POST' }),
  remove: (id) => request(`/analysis/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const chatApi = {
  history: (analysisId) => request(`/chat/${encodeURIComponent(analysisId)}`),
  send: (analysisId, message) =>
    request(`/chat/${encodeURIComponent(analysisId)}`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  clear: (analysisId) => request(`/chat/${encodeURIComponent(analysisId)}`, { method: 'DELETE' }),
};
