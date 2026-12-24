// Always call the API on the same origin as the admin dashboard.
// Clear any old manually configured API host that may have been saved by a previous deployment.
try { localStorage.removeItem('gb_api_base'); } catch (_) {}
const API_BASE = `${window.location.origin}/api`;

async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('gb_admin_token');
  const headers = { ...(options.headers || {}) };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  let res;
  try {
    res = await fetch(API_BASE + path, { ...options, headers, cache: 'no-store' });
  } catch (error) {
    throw new Error('Server se connection nahi ho saka. Internet ya server check karein.');
  }

  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }

  if (res.status === 401) {
    localStorage.removeItem('gb_admin_token');
    localStorage.removeItem('gb_admin_email');
    location.href = '/admin/login.html';
    throw new Error('Session expire ho gaya. Dobara login karein.');
  }
  if (!res.ok || data.success === false) {
    throw new Error(data.error || data.message || ('API error ' + res.status));
  }
  return data;
}
const API = {
  get: (p) => apiFetch(p),
  post: (p, body) => apiFetch(p, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) }),
  put: (p, body) => apiFetch(p, { method: 'PUT', body: JSON.stringify(body) }),
  patch: (p, body) => apiFetch(p, { method: 'PATCH', body: JSON.stringify(body) }),
  del: (p) => apiFetch(p, { method: 'DELETE' }),
};