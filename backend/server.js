import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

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
    return JSON.parse(raw);
  } catch {
    return { admin: { username: 'admin', password: 'Admin@123' }, students: [], activities: [], sessions: {}, adminSession: null };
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

// Admin: get all students
app.get('/api/admin/students', adminAuth, (req, res) => {
  const data = readData();
  const students = data.students.map(({ password, ...s }) => s);
  res.json(students);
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

// Admin logout
app.post('/api/admin/logout', adminAuth, (req, res) => {
  const data = readData();
  data.adminSession = null;
  writeData(data);
  res.json({ message: 'Logged out' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
