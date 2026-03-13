// Use relative URL so Vite dev proxy can forward to backend (avoids CORS and "Failed to fetch")
const API_BASE = '/api';

function extractHtmlPre(text) {
  if (!text) return '';
  const m = text.match(/<pre>([\s\S]*?)<\/pre>/i);
  if (!m) return '';
  return String(m[1] || '').replace(/\n/g, '').trim();
}

function parseJsonOrEmpty(text) {
  try { return text ? JSON.parse(text) : {}; } catch { return {}; }
}

function bestErrorMessage(res, text, data, fallback) {
  const pre = extractHtmlPre(text);
  const msg = data?.error || pre || text || fallback;
  // Common dev issue: backend not restarted after adding routes.
  if (typeof msg === 'string' && msg.includes('Cannot ') && msg.includes('/api/')) {
    return `${msg}. Restart backend: cd backend && npm run dev`;
  }
  return msg;
}

export async function studentRegister(studentId, name, password) {
  const res = await fetch(`${API_BASE}/students/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, name, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Registration failed');
  return data;
}

export async function studentLogin(studentId, password) {
  const res = await fetch(`${API_BASE}/students/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Login failed');
  return data;
}

export async function getStudentMe(token) {
  const res = await fetch(`${API_BASE}/students/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Session invalid');
  return data;
}

export async function studentGetResult(token) {
  const res = await fetch(`${API_BASE}/students/result`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to fetch result');
  return data;
}

export async function studentGetFeeReceipt(token) {
  const res = await fetch(`${API_BASE}/students/fee-receipt`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to fetch fee receipt');
  return data;
}

export async function studentGetFeeReceipts(token) {
  const res = await fetch(`${API_BASE}/students/fee-receipts`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => ([]));
  if (!res.ok) throw new Error((data && data.error) || 'Failed to fetch fee receipts');
  return Array.isArray(data) ? data : [];
}

export async function logActivity(token, action, details = {}) {
  const res = await fetch(`${API_BASE}/students/activity`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ action, details }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to log activity');
  return data;
}

export async function studentLogout(token) {
  await fetch(`${API_BASE}/students/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminLogin(username, password) {
  const res = await fetch(`${API_BASE}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Login failed');
  return data;
}

export async function adminGetStudents(token) {
  const res = await fetch(`${API_BASE}/admin/students`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to fetch students');
  return data;
}

export async function adminGetResult(token, studentId) {
  const res = await fetch(`${API_BASE}/admin/results/${encodeURIComponent(studentId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await res.text().catch(() => '');
  const data = parseJsonOrEmpty(text);
  if (!res.ok) throw new Error(bestErrorMessage(res, text, data, 'Failed to fetch result'));
  return data;
}

export async function adminSaveResult(token, studentId, result) {
  const res = await fetch(`${API_BASE}/admin/results/${encodeURIComponent(studentId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ result }),
  });
  const text = await res.text().catch(() => '');
  const data = parseJsonOrEmpty(text);
  if (!res.ok) throw new Error(bestErrorMessage(res, text, data, 'Failed to save result'));
  return data;
}

export async function adminGetFee(token, studentId) {
  const res = await fetch(`${API_BASE}/admin/fees/${encodeURIComponent(studentId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await res.text().catch(() => '');
  const data = parseJsonOrEmpty(text);
  if (!res.ok) throw new Error(bestErrorMessage(res, text, data, 'Failed to fetch fee'));
  return data;
}

export async function adminSaveFee(token, studentId, fee) {
  const res = await fetch(`${API_BASE}/admin/fees/${encodeURIComponent(studentId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ fee }),
  });
  const text = await res.text().catch(() => '');
  const data = parseJsonOrEmpty(text);
  if (!res.ok) throw new Error(bestErrorMessage(res, text, data, 'Failed to save fee'));
  return data;
}

export async function adminGetActivities(token) {
  const res = await fetch(`${API_BASE}/admin/activities`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to fetch activities');
  return data;
}

export async function adminGetStats(token) {
  const res = await fetch(`${API_BASE}/admin/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to fetch stats');
  return data;
}

export async function adminAddStudent(token, studentId, name, password) {
  const res = await fetch(`${API_BASE}/admin/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ studentId, name, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to add student');
  return data;
}

export async function adminUpdateStudent(token, id, studentId, name, password) {
  const res = await fetch(`${API_BASE}/admin/students/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ studentId, name, password }),
  });
  const text = await res.text().catch(() => '');
  const data = parseJsonOrEmpty(text);
  if (!res.ok) throw new Error(bestErrorMessage(res, text, data, 'Failed to update student'));
  return data;
}

export async function adminDeleteStudent(token, id) {
  const res = await fetch(`${API_BASE}/admin/students/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await res.text().catch(() => '');
  const data = parseJsonOrEmpty(text);
  if (!res.ok) throw new Error(bestErrorMessage(res, text, data, 'Failed to delete student'));
  return data;
}

export async function adminLogout(token) {
  await fetch(`${API_BASE}/admin/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}
