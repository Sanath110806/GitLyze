const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'gitlyze_token';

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

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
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
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/me', { method: 'PATCH', body: JSON.stringify(payload) }),
};

export const analysisApi = {
  analyze: (repositoryUrl, forceRefresh = false) =>
    request('/analysis', {
      method: 'POST',
      body: JSON.stringify({ repositoryUrl, forceRefresh }),
    }),
  list: () => request('/analysis'),
  getById: (id) => request(`/analysis/${encodeURIComponent(id)}`),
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
