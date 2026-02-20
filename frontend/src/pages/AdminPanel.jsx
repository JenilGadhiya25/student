import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminGetStudents, adminGetActivities, adminGetStats, adminAddStudent, adminLogout } from '../api';
import './AdminPanel.css';

export default function AdminPanel() {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [activities, setActivities] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [addStudentId, setAddStudentId] = useState('');
  const [addName, setAddName] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addError, setAddError] = useState('');
  const [addSuccess, setAddSuccess] = useState(false);

  useEffect(() => {
    if (!admin) {
      navigate('/admin-login', { replace: true });
      return;
    }
    const token = admin.token;
    Promise.all([
      adminGetStats(token),
      adminGetStudents(token),
      adminGetActivities(token),
    ])
      .then(([s, st, a]) => {
        setStats(s);
        setStudents(st);
        setActivities(a);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [admin, navigate]);

  const refreshData = () => {
    if (!admin) return;
    const token = admin.token;
    setLoading(true);
    Promise.all([
      adminGetStats(token),
      adminGetStudents(token),
      adminGetActivities(token),
    ])
      .then(([s, st, a]) => {
        setStats(s);
        setStudents(st);
        setActivities(a);
      })
      .finally(() => setLoading(false));
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    setAddError('');
    setAddSuccess(false);
    try {
      await adminAddStudent(admin.token, addStudentId.trim(), addName.trim(), addPassword);
      setAddStudentId('');
      setAddName('');
      setAddPassword('');
      setAddSuccess(true);
      refreshData();
      setTimeout(() => setAddSuccess(false), 3000);
    } catch (err) {
      setAddError(err.message || 'Failed to add student');
    }
  };

  const handleLogout = () => {
    adminLogout(admin?.token).catch(() => {});
    logout();
    navigate('/');
  };

  if (!admin) return null;

  if (loading && !stats) {
    return (
      <div className="admin-loading">
        <div className="spinner" />
        <p>Loading admin panel...</p>
      </div>
    );
  }

  return (
    <div className="admin-panel">
      <header className="admin-header">
        <div className="admin-header-inner">
          <h1 className="admin-title">Admin Panel</h1>
          <div className="admin-header-actions">
            <span className="admin-user">Logged in as <strong>{admin.username}</strong></span>
            <button type="button" className="btn-admin-logout" onClick={handleLogout}>
              Logout
            </button>
            <Link to="/" className="btn-admin-home">Home</Link>
          </div>
        </div>
      </header>

      <main className="admin-main">
        <nav className="admin-tabs">
          <button type="button" className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}>
            Overview
          </button>
          <button type="button" className={tab === 'students' ? 'active' : ''} onClick={() => setTab('students')}>
            Students
          </button>
          <button type="button" className={tab === 'activities' ? 'active' : ''} onClick={() => setTab('activities')}>
            All Activities
          </button>
        </nav>

        {tab === 'overview' && (
          <div className="admin-content">
            <h2>Dashboard Overview</h2>
            <p className="admin-desc">All data and activities performed by students are visible here.</p>
            <div className="admin-stats">
              <div className="admin-stat-card">
                <span className="admin-stat-value">{stats?.totalStudents ?? 0}</span>
                <span className="admin-stat-label">Total Students</span>
              </div>
              <div className="admin-stat-card">
                <span className="admin-stat-value">{stats?.totalActivities ?? 0}</span>
                <span className="admin-stat-label">Total Activities</span>
              </div>
            </div>
            <div className="recent-activities-section">
              <h3>Recent Student Activities</h3>
              <button type="button" className="btn-refresh" onClick={refreshData}>Refresh</button>
              <ul className="activity-list recent">
                {(stats?.recentActivities || []).length === 0 ? (
                  <li className="activity-empty">No activities yet.</li>
                ) : (
                  (stats?.recentActivities || []).map((a) => (
                    <li key={a.id} className="activity-item">
                      <span className="activity-meta">{new Date(a.timestamp).toLocaleString()}</span>
                      <strong>{a.studentName}</strong> (ID: {a.studentId}) — {a.action}
                      {a.details && Object.keys(a.details).length > 0 && (
                        <span className="activity-details"> {JSON.stringify(a.details)}</span>
                      )}
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        )}

        {tab === 'students' && (
          <div className="admin-content">
            <h2>All Students</h2>
            <p className="admin-desc">Registered students. You can add new students below.</p>
            <div className="add-student-form">
              <h3>Add New Student</h3>
              <form onSubmit={handleAddStudent}>
                {addError && <div className="form-error">{addError}</div>}
                {addSuccess && <div className="form-success">Student added successfully.</div>}
                <div className="form-row">
                  <label>
                    Student ID
                    <input
                      type="text"
                      value={addStudentId}
                      onChange={(e) => setAddStudentId(e.target.value)}
                      placeholder="e.g. STU001"
                      required
                    />
                  </label>
                  <label>
                    Full Name
                    <input
                      type="text"
                      value={addName}
                      onChange={(e) => setAddName(e.target.value)}
                      placeholder="Student name"
                      required
                    />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      value={addPassword}
                      onChange={(e) => setAddPassword(e.target.value)}
                      placeholder="Temporary password"
                      required
                    />
                  </label>
                </div>
                <button type="submit" className="btn btn-primary">Add Student</button>
              </form>
            </div>
            <div className="students-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Name</th>
                  </tr>
                </thead>
                <tbody>
                  {students.length === 0 ? (
                    <tr><td colSpan={2}>No students registered yet.</td></tr>
                  ) : (
                    students.map((s) => (
                      <tr key={s.id}>
                        <td>{s.studentId}</td>
                        <td>{s.name}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'activities' && (
          <div className="admin-content">
            <h2>All Student Activities</h2>
            <p className="admin-desc">Every action performed by students on the portal is logged here.</p>
            <button type="button" className="btn-refresh" onClick={refreshData}>Refresh</button>
            <ul className="activity-list full">
              {activities.length === 0 ? (
                <li className="activity-empty">No activities recorded yet.</li>
              ) : (
                activities.map((a) => (
                  <li key={a.id} className="activity-item">
                    <span className="activity-meta">{new Date(a.timestamp).toLocaleString()}</span>
                    <strong>{a.studentName}</strong> (ID: {a.studentId}) — {a.action}
                    {a.details && Object.keys(a.details).length > 0 && (
                      <span className="activity-details"> {JSON.stringify(a.details)}</span>
                    )}
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </main>
    </div>
  );
}
