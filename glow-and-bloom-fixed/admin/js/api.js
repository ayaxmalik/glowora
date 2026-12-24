const API_BASE = (localStorage.getItem('gb_api_base') || `${location.origin}/api`).replace(/\/$/, '');

async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('gb_admin_token');
  const headers = { ...(options.headers || {}) };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }
  const res = await fetch(API_BASE + path, { ...options, headers });
  if (res.status === 401) { localStorage.removeItem('gb_admin_token'); location.href = 'login.html'; }
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = { raw: text }; }
  if (!res.ok) throw new Error(data.error || 'API error ' + res.status);
  return data;
}
const API = {
  get: (p) => apiFetch(p),
  post: (p, body) => apiFetch(p, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) }),
  put: (p, body) => apiFetch(p, { method: 'PUT', body: JSON.stringify(body) }),
  patch: (p, body) => apiFetch(p, { method: 'PATCH', body: JSON.stringify(body) }),
  del: (p) => apiFetch(p, { method: 'DELETE' }),
};