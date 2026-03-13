import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, 'data.json');

const app = express();
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
}));
app.use(express.json());



function readData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const feesRaw = parsed.fees && typeof parsed.fees === 'object' ? parsed.fees : {};
    // Normalize fees to: { [studentId]: FeeReceipt[] }
    const fees = {};
    for (const [sid, v] of Object.entries(feesRaw)) {
      if (Array.isArray(v)) fees[sid] = v;
      else if (v && typeof v === 'object') fees[sid] = [v];
      else fees[sid] = [];
    }
    // Backward-compatible defaults for older data.json files.
    return {
      admin: parsed.admin || { username: 'admin', password: 'Admin@123' },
      students: Array.isArray(parsed.students) ? parsed.students : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
      adminSession: parsed.adminSession ?? null,
      results: parsed.results && typeof parsed.results === 'object' ? parsed.results : {},
      fees,
    };
  } catch {
    return {
      admin: { username: 'admin', password: 'Admin@123' },
      students: [],
      activities: [],
      sessions: {},
      adminSession: null,
      results: {},
      fees: {},
    };
  }
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Student registration (optional - or admin can add; for demo we allow self-register with ID)
app.post('/api/students/register', (req, res) => {
  const { studentId, name, password } = req.body;
  if (!studentId || !name || !password) {
    return res.status(400).json({ error: 'Student ID, name and password required' });
  }
  const data = readData();
  if (data.students.some(s => s.studentId === String(studentId))) {
    return res.status(400).json({ error: 'Student ID already registered' });
  }
  const student = { id: Date.now().toString(), studentId: String(studentId), name: name.trim(), password };
  data.students.push(student);
  writeData(data);
  res.status(201).json({ message: 'Registered successfully', studentId: student.studentId });
});

// Student login
app.post('/api/students/login', (req, res) => {
  const { studentId, password } = req.body;
  if (!studentId || !password) {
    return res.status(400).json({ error: 'Student ID and password required' });
  }
  const data = readData();
  const student = data.students.find(s => s.studentId === String(studentId) && s.password === password);
  if (!student) {
    return res.status(401).json({ error: 'Invalid Student ID or password' });
  }
  const token = 'stu_' + Date.now() + '_' + Math.random().toString(36).slice(2);
  data.sessions[token] = { studentId: student.studentId, id: student.id };
  writeData(data);
  const { password: _, ...safe } = student;
  res.json({ token, student: safe });
});



// Get current student (auth)
app.get('/api/students/me', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  const data = readData();
  const session = data.sessions[token];
  if (!session) return res.status(401).json({ error: 'Session expired' });
  const student = data.students.find(s => s.id === session.id);
  if (!student) return res.status(401).json({ error: 'Student not found' });
  const { password: _, ...safe } = student;
  res.json(safe);
});

// Log activity (student)
app.post('/api/students/activity', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  const data = readData();
  const session = data.sessions[token];
  if (!session) return res.status(401).json({ error: 'Session expired' });
  const student = data.students.find(s => s.id === session.id);
  if (!student) return res.status(401).json({ error: 'Student not found' });
  const { action, details } = req.body;
  const activity = {
    id: Date.now().toString(),
    studentId: student.studentId,
    studentName: student.name,
    action: action || 'activity',
    details: details || {},
    timestamp: new Date().toISOString()
  };
  data.activities.push(activity);
  writeData(data);
  res.status(201).json(activity);
});

// Student logout
app.post('/api/students/logout', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token) {
    const data = readData();
    delete data.sessions[token];
    writeData(data);
  }
  res.json({ message: 'Logged out' });
});

// Admin login (single admin only)
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  const data = readData();
  if (data.admin.username !== username || data.admin.password !== password) {
    return res.status(401).json({ error: 'Invalid admin credentials' });
  }
  const token = 'adm_' + Date.now() + '_' + Math.random().toString(36).slice(2);
  data.adminSession = token;
  writeData(data);
  res.json({ token, username: data.admin.username });
});

// Admin middleware
function adminAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const data = readData();
  if (!token || data.adminSession !== token) {
    return res.status(401).json({ error: 'Admin authentication required' });
  }
  next();
}

function studentAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  const data = readData();
  const session = data.sessions[token];
  if (!session) return res.status(401).json({ error: 'Session expired' });
  const student = data.students.find(s => s.id === session.id);
  if (!student) return res.status(401).json({ error: 'Student not found' });
  req.student = student;
  req.studentSession = session;
  next();
}

// Admin: get all students
app.get('/api/admin/students', adminAuth, (req, res) => {
  const data = readData();
  const students = data.students.map(({ password, ...s }) => s);
  res.json(students);
});

// Student: get my result (null if not declared yet)
app.get('/api/students/result', studentAuth, (req, res) => {
  const data = readData();
  const result = data.results[String(req.student.studentId)] || null;
  res.json(result);
});

// Student: get my fee receipt (null until paid)
app.get('/api/students/fee-receipt', studentAuth, (req, res) => {
  const data = readData();
  const list = data.fees[String(req.student.studentId)] || [];
  if (!Array.isArray(list) || list.length === 0) return res.json(null);
  // Student sees only the latest PAID receipt.
  const latest = [...list]
    .filter(r => r && r.status === 'PAID')
    .sort((a, b) => new Date(b.paidAt || b.updatedAt || 0) - new Date(a.paidAt || a.updatedAt || 0))[0] || null;
  res.json(latest);
});

// Student: get my fee receipt history (all paid receipts, newest first)
app.get('/api/students/fee-receipts', studentAuth, (req, res) => {
  const data = readData();
  const list = data.fees[String(req.student.studentId)] || [];
  if (!Array.isArray(list) || list.length === 0) return res.json([]);
  const paid = list
    .filter(r => r && r.status === 'PAID')
    .sort((a, b) => new Date(b.paidAt || b.updatedAt || 0) - new Date(a.paidAt || a.updatedAt || 0));
  res.json(paid);
});

// Admin: get a student's result (null if not declared yet)
app.get('/api/admin/results/:studentId', adminAuth, (req, res) => {
  const data = readData();
  const sid = String(req.params.studentId);
  res.json(data.results[sid] || null);
});

// Admin: upsert a student's result
app.put('/api/admin/results/:studentId', adminAuth, (req, res) => {
  const sid = String(req.params.studentId);
  const { result } = req.body || {};
  if (!result || typeof result !== 'object') {
    return res.status(400).json({ error: 'Result object required' });
  }
  const data = readData();
  const exists = data.students.some(s => String(s.studentId) === sid);
  if (!exists) return res.status(404).json({ error: 'Student not found' });
  data.results[sid] = {
    ...result,
    studentId: sid,
    updatedAt: new Date().toISOString(),
  };
  writeData(data);
  res.json({ message: 'Result saved', result: data.results[sid] });
});

// Admin: get a student's fee receipt (null if not paid yet)
app.get('/api/admin/fees/:studentId', adminAuth, (req, res) => {
  const data = readData();
  const sid = String(req.params.studentId);
  res.json(data.fees[sid] || []);
});

// Admin: upsert fee receipt (marks fee as PAID)
app.put('/api/admin/fees/:studentId', adminAuth, (req, res) => {
  const sid = String(req.params.studentId);
  const { fee } = req.body || {};
  if (!fee || typeof fee !== 'object') {
    return res.status(400).json({ error: 'Fee object required' });
  }
  const data = readData();
  const exists = data.students.some(s => String(s.studentId) === sid);
  if (!exists) return res.status(404).json({ error: 'Student not found' });

  const amount = Number(fee.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Valid amount required' });
  }

  const paidAt = fee.paidAt ? String(fee.paidAt) : new Date().toISOString();
  const receiptNo = fee.receiptNo ? String(fee.receiptNo) : `RCPT-${Date.now()}`;

  if (!data.fees[sid] || !Array.isArray(data.fees[sid])) data.fees[sid] = [];
  const newReceipt = {
    studentId: sid,
    receiptNo,
    semester: fee.semester ?? 1,
    amount,
    mode: fee.mode ? String(fee.mode) : 'Cash',
    transactionId: fee.transactionId ? String(fee.transactionId) : '',
    status: 'PAID',
    paidAt,
    updatedAt: new Date().toISOString(),
  };

  // If receiptNo matches an existing receipt, update that receipt (edit).
  // Otherwise, append a new receipt (history preserved).
  const idx = data.fees[sid].findIndex(r => r && String(r.receiptNo) === receiptNo);
  if (idx >= 0) data.fees[sid][idx] = { ...data.fees[sid][idx], ...newReceipt };
  else data.fees[sid].push(newReceipt);

  writeData(data);
  res.json({ message: 'Fee updated', fee: newReceipt, fees: data.fees[sid] });
});

// Admin: get all activities
app.get('/api/admin/activities', adminAuth, (req, res) => {
  const data = readData();
  res.json(data.activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
});

// Admin: get dashboard stats
app.get('/api/admin/stats', adminAuth, (req, res) => {
  const data = readData();
  res.json({
    totalStudents: data.students.length,
    totalActivities: data.activities.length,
    recentActivities: data.activities.slice(-10).reverse()
  });
});

// Admin: add student (optional)
app.post('/api/admin/students', adminAuth, (req, res) => {
  const { studentId, name, password } = req.body;
  if (!studentId || !name || !password) {
    return res.status(400).json({ error: 'Student ID, name and password required' });
  }
  const data = readData();
  if (data.students.some(s => s.studentId === String(studentId))) {
    return res.status(400).json({ error: 'Student ID already exists' });
  }
  const student = { id: Date.now().toString(), studentId: String(studentId), name: name.trim(), password };
  data.students.push(student);
  writeData(data);
  res.status(201).json({ message: 'Student added', student: { id: student.id, studentId: student.studentId, name: student.name } });
});

// Admin: update student (by internal id)
app.put('/api/admin/students/:id', adminAuth, (req, res) => {
  const id = String(req.params.id);
  const { studentId, name, password } = req.body || {};
  const data = readData();
  const idx = data.students.findIndex(s => String(s.id) === id);
  if (idx < 0) return res.status(404).json({ error: 'Student not found' });

  const current = data.students[idx];
  const nextStudentId = studentId !== undefined ? String(studentId).trim() : current.studentId;
  const nextName = name !== undefined ? String(name).trim() : current.name;
  const nextPassword = password !== undefined ? String(password) : current.password;

  if (!nextStudentId || !nextName || !nextPassword) {
    return res.status(400).json({ error: 'Student ID, name and password required' });
  }
  const conflict = data.students.some(s => String(s.id) !== id && String(s.studentId) === nextStudentId);
  if (conflict) return res.status(400).json({ error: 'Student ID already exists' });

  // If studentId changes, migrate keyed data.
  const oldStudentId = String(current.studentId);
  if (oldStudentId !== nextStudentId) {
    if (data.results?.[oldStudentId]) {
      data.results[nextStudentId] = { ...data.results[oldStudentId], studentId: nextStudentId };
      delete data.results[oldStudentId];
    }
    if (data.fees?.[oldStudentId]) {
      data.fees[nextStudentId] = (Array.isArray(data.fees[oldStudentId]) ? data.fees[oldStudentId] : [data.fees[oldStudentId]])
        .map((r) => ({ ...r, studentId: nextStudentId }));
      delete data.fees[oldStudentId];
    }
    // Update active sessions to reflect new studentId.
    for (const [token, sess] of Object.entries(data.sessions || {})) {
      if (sess && String(sess.id) === id) {
        data.sessions[token] = { ...sess, studentId: nextStudentId };
      }
    }
    // Update activities' studentId.
    if (Array.isArray(data.activities)) {
      data.activities = data.activities.map((a) => {
        if (a && String(a.studentId) === oldStudentId) return { ...a, studentId: nextStudentId };
        return a;
      });
    }
  }

  data.students[idx] = { ...current, studentId: nextStudentId, name: nextName, password: nextPassword };
  writeData(data);
  res.json({ message: 'Student updated', student: { id: data.students[idx].id, studentId: data.students[idx].studentId, name: data.students[idx].name } });
});

// Admin: delete student (by internal id)
app.delete('/api/admin/students/:id', adminAuth, (req, res) => {
  const id = String(req.params.id);
  const data = readData();
  const idx = data.students.findIndex(s => String(s.id) === id);
  if (idx < 0) return res.status(404).json({ error: 'Student not found' });

  const student = data.students[idx];
  const studentId = String(student.studentId);
  data.students.splice(idx, 1);

  // Remove keyed data.
  if (data.results) delete data.results[studentId];
  if (data.fees) delete data.fees[studentId];

  // Remove sessions for this student.
  for (const [token, sess] of Object.entries(data.sessions || {})) {
    if (sess && String(sess.id) === id) delete data.sessions[token];
  }

  // Remove activities for this student.
  if (Array.isArray(data.activities)) {
    data.activities = data.activities.filter((a) => !(a && String(a.studentId) === studentId));
  }

  writeData(data);
  res.json({ message: 'Student deleted' });
});

// Admin logout
app.post('/api/admin/logout', adminAuth, (req, res) => {
  const data = readData();
  data.adminSession = null;
  writeData(data);
  res.json({ message: 'Logged out' });
});

// API fallback: return JSON (avoid Express HTML error pages for API routes)
app.use('/api', (req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
