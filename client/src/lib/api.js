const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5050/api').replace(/\/+$/, '');

export class ApiClientError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = data?.error || {};
    throw new ApiClientError(
      res.status,
      err.code || 'API_ERROR',
      err.message || `Request failed with status ${res.status}`,
      err.details,
    );
  }
  return data;
}

export async function checkApiHealth() {
  try {
    return await apiRequest('/health');
  } catch {
    return null;
  }
}

export { API_BASE };
