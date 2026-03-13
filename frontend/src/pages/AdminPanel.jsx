import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminGetStudents, adminGetActivities, adminGetStats, adminAddStudent, adminUpdateStudent, adminDeleteStudent, adminLogout, adminGetResult, adminSaveResult, adminGetFee, adminSaveFee } from '../api';
import './AdminPanel.css';

function makeEmptyResult(studentId) {
  return {
    studentId: String(studentId || ''),
    semester: 1,
    subjects: [
      { code: 'SUB101', name: 'Mathematics', credit: 4, max: { th: 70, int: 30, pr: 0, total: 100 }, obtained: {} },
      { code: 'SUB102', name: 'Physics', credit: 4, max: { th: 70, int: 30, pr: 0, total: 100 }, obtained: {} },
      { code: 'SUB103', name: 'Computer Programming', credit: 3, max: { th: 70, int: 30, pr: 0, total: 100 }, obtained: {} },
      { code: 'SUB104', name: 'English', credit: 3, max: { th: 70, int: 30, pr: 0, total: 100 }, obtained: {} },
    ],
  };
}

function toNumberOrNull(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function computeTotal(o) {
  const th = typeof o.th === 'number' ? o.th : 0;
  const intl = typeof o.int === 'number' ? o.int : 0;
  const pr = typeof o.pr === 'number' ? o.pr : 0;
  return th + intl + pr;
}

function toDateInputValue(iso) {
  try {
    const d = iso ? new Date(iso) : new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  } catch {
    return '';
  }
}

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
  const [editId, setEditId] = useState('');
  const [editStudentId, setEditStudentId] = useState('');
  const [editName, setEditName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState(false);
  const [selectedResultStudentId, setSelectedResultStudentId] = useState('');
  const [resultDraft, setResultDraft] = useState(null);
  const [resultLoading, setResultLoading] = useState(false);
  const [resultError, setResultError] = useState('');
  const [resultSaved, setResultSaved] = useState(false);
  const [selectedFeeStudentId, setSelectedFeeStudentId] = useState('');
  const [feeDraft, setFeeDraft] = useState(null);
  const [feeHistory, setFeeHistory] = useState([]);
  const [feeLoading, setFeeLoading] = useState(false);
  const [feeError, setFeeError] = useState('');
  const [feeSaved, setFeeSaved] = useState(false);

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

  const startEditStudent = (s) => {
    setEditError('');
    setEditSuccess(false);
    setEditId(String(s.id));
    setEditStudentId(String(s.studentId || ''));
    setEditName(String(s.name || ''));
    setEditPassword('');
  };

  const cancelEditStudent = () => {
    setEditId('');
    setEditStudentId('');
    setEditName('');
    setEditPassword('');
    setEditError('');
    setEditSuccess(false);
  };

  const handleSaveEditStudent = async (e) => {
    e.preventDefault();
    if (!admin || !editId) return;
    setEditError('');
    setEditSuccess(false);
    try {
      // If password left empty, keep existing password by sending undefined.
      await adminUpdateStudent(
        admin.token,
        editId,
        editStudentId.trim(),
        editName.trim(),
        editPassword ? editPassword : undefined
      );
      setEditSuccess(true);
      refreshData();
      setTimeout(() => setEditSuccess(false), 2500);
    } catch (err) {
      setEditError(err.message || 'Failed to update student');
    }
  };

  const handleDeleteStudent = async (s) => {
    if (!admin) return;
    const ok = window.confirm(`Delete student ${s.name} (ID: ${s.studentId})? This will also remove their results, fee receipts, sessions and activities.`);
    if (!ok) return;
    try {
      await adminDeleteStudent(admin.token, s.id);
      if (editId && String(s.id) === String(editId)) cancelEditStudent();
      refreshData();
    } catch (err) {
      setAddError(err.message || 'Failed to delete student');
    }
  };

  const handleLogout = () => {
    adminLogout(admin?.token).catch(() => {});
    logout();
    navigate('/');
  };

  const loadResultForStudent = async (studentId) => {
    if (!admin || !studentId) return;
    setResultLoading(true);
    setResultError('');
    setResultSaved(false);
    try {
      const existing = await adminGetResult(admin.token, studentId);
      if (existing) {
        const subjects = Array.isArray(existing.subjects) ? existing.subjects : [];
        const normalized = {
          ...makeEmptyResult(studentId),
          ...existing,
          studentId: String(studentId),
          subjects: subjects.length ? subjects : makeEmptyResult(studentId).subjects,
        };
        // Ensure totals are present.
        normalized.subjects = normalized.subjects.map((s) => {
          const o = { ...(s.obtained || {}) };
          const th = toNumberOrNull(o.th);
          const intl = toNumberOrNull(o.int);
          const pr = toNumberOrNull(o.pr);
          const obtained = { ...o, th, int: intl, pr };
          const total = computeTotal(obtained);
          obtained.total = (th === null && intl === null && pr === null) ? null : total;
          return { ...s, obtained };
        });
        setResultDraft(normalized);
      } else {
        setResultDraft(makeEmptyResult(studentId));
      }
    } catch (e) {
      setResultError(e.message || 'Failed to load result');
      setResultDraft(makeEmptyResult(studentId));
    } finally {
      setResultLoading(false);
    }
  };

  const handleSaveResult = async () => {
    if (!admin || !selectedResultStudentId || !resultDraft) return;
    setResultError('');
    setResultSaved(false);
    try {
      const cleaned = {
        ...resultDraft,
        studentId: String(selectedResultStudentId),
        subjects: (resultDraft.subjects || []).map((s) => {
          const o = s.obtained || {};
          const th = toNumberOrNull(o.th);
          const intl = toNumberOrNull(o.int);
          const pr = toNumberOrNull(o.pr);
          const obtained = { th, int: intl, pr };
          const any = th !== null || intl !== null || pr !== null;
          obtained.total = any ? computeTotal(obtained) : null;
          return { ...s, obtained };
        }),
      };
      await adminSaveResult(admin.token, selectedResultStudentId, cleaned);
      setResultSaved(true);
      setTimeout(() => setResultSaved(false), 2500);
    } catch (e) {
      setResultError(e.message || 'Failed to save result');
    }
  };

  const loadFeeForStudent = async (studentId) => {
    if (!admin || !studentId) return;
    setFeeLoading(true);
    setFeeError('');
    setFeeSaved(false);
    try {
      const existing = await adminGetFee(admin.token, studentId);
      const list = Array.isArray(existing) ? existing : (existing ? [existing] : []);
      const sorted = [...list].sort((a, b) => new Date(b.paidAt || b.updatedAt || 0) - new Date(a.paidAt || a.updatedAt || 0));
      setFeeHistory(sorted);
      const latest = sorted[0];
      if (latest) {
        setFeeDraft({
          receiptNo: latest.receiptNo || '',
          semester: latest.semester ?? 1,
          amount: latest.amount ?? '',
          mode: latest.mode || 'Cash',
          transactionId: latest.transactionId || '',
          paidDate: toDateInputValue(latest.paidAt),
        });
      } else {
        setFeeHistory([]);
        setFeeDraft({
          receiptNo: '',
          semester: 1,
          amount: '',
          mode: 'Cash',
          transactionId: '',
          paidDate: toDateInputValue(new Date().toISOString()),
        });
      }
    } catch (e) {
      setFeeError(e.message || 'Failed to load fee');
      setFeeHistory([]);
      setFeeDraft({
        receiptNo: '',
        semester: 1,
        amount: '',
        mode: 'Cash',
        transactionId: '',
        paidDate: toDateInputValue(new Date().toISOString()),
      });
    } finally {
      setFeeLoading(false);
    }
  };

  const handleSaveFee = async () => {
    if (!admin || !selectedFeeStudentId || !feeDraft) return;
    setFeeError('');
    setFeeSaved(false);
    try {
      // Keep the selected date, but use the real current time (hours/min/sec) when saving.
      const paidAt = (() => {
        if (!feeDraft.paidDate) return new Date().toISOString();
        const now = new Date();
        const [yyyy, mm, dd] = String(feeDraft.paidDate).split('-').map((x) => Number(x));
        if (!yyyy || !mm || !dd) return new Date().toISOString();
        return new Date(yyyy, mm - 1, dd, now.getHours(), now.getMinutes(), now.getSeconds()).toISOString();
      })();
      const payload = {
        receiptNo: feeDraft.receiptNo,
        semester: Number(feeDraft.semester) || 1,
        amount: Number(feeDraft.amount),
        mode: feeDraft.mode,
        transactionId: feeDraft.transactionId,
        paidAt,
      };
      const saved = await adminSaveFee(admin.token, selectedFeeStudentId, payload);
      if (Array.isArray(saved?.fees)) {
        const sorted = [...saved.fees].sort((a, b) => new Date(b.paidAt || b.updatedAt || 0) - new Date(a.paidAt || a.updatedAt || 0));
        setFeeHistory(sorted);
      } else {
        // Fallback to re-load.
        loadFeeForStudent(selectedFeeStudentId).catch(() => {});
      }
      setFeeSaved(true);
      setTimeout(() => setFeeSaved(false), 2500);
    } catch (e) {
      setFeeError(e.message || 'Failed to save fee');
    }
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
          <button type="button" className={tab === 'results' ? 'active' : ''} onClick={() => setTab('results')}>
            Results
          </button>
          <button type="button" className={tab === 'fees' ? 'active' : ''} onClick={() => setTab('fees')}>
            Fees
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

            {editId && (
              <div className="add-student-form">
                <h3>Edit Student</h3>
                <form onSubmit={handleSaveEditStudent}>
                  {editError && <div className="form-error">{editError}</div>}
                  {editSuccess && <div className="form-success">Student updated successfully.</div>}
                  <div className="form-row">
                    <label>
                      Student ID
                      <input
                        type="text"
                        value={editStudentId}
                        onChange={(e) => setEditStudentId(e.target.value)}
                        required
                      />
                    </label>
                    <label>
                      Full Name
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        required
                      />
                    </label>
                    <label>
                      New Password (optional)
                      <input
                        type="password"
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        placeholder="Leave blank to keep current"
                      />
                    </label>
                  </div>
                  <div className="results-actions">
                    <button type="submit" className="btn btn-primary">Save Changes</button>
                    <button type="button" className="btn btn-secondary" onClick={cancelEditStudent}>Cancel</button>
                  </div>
                </form>
              </div>
            )}

            <div className="students-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Name</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.length === 0 ? (
                    <tr><td colSpan={3}>No students registered yet.</td></tr>
                  ) : (
                    students.map((s) => (
                      <tr key={s.id}>
                        <td>{s.studentId}</td>
                        <td>{s.name}</td>
                        <td>
                          <div className="row-actions">
                            <button type="button" className="btn btn-secondary btn-small" onClick={() => startEditStudent(s)}>
                              Edit
                            </button>
                            <button type="button" className="btn btn-secondary btn-small danger" onClick={() => handleDeleteStudent(s)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'results' && (
          <div className="admin-content">
            <h2>Results</h2>
            <p className="admin-desc">Add marks for a student. Marks will appear only for that student’s result page.</p>

            <div className="results-toolbar">
              <label className="results-select">
                Student
                <select
                  value={selectedResultStudentId}
                  onChange={(e) => {
                    const sid = e.target.value;
                    setSelectedResultStudentId(sid);
                    setResultDraft(null);
                    if (sid) loadResultForStudent(sid);
                  }}
                >
                  <option value="">Select a student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.studentId}>
                      {s.name} (ID: {s.studentId})
                    </option>
                  ))}
                </select>
              </label>

              <div className="results-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => selectedResultStudentId && loadResultForStudent(selectedResultStudentId)}
                  disabled={!selectedResultStudentId || resultLoading}
                >
                  {resultLoading ? 'Loading...' : 'Reload'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSaveResult}
                  disabled={!selectedResultStudentId || !resultDraft || resultLoading}
                >
                  Save Marks
                </button>
              </div>
            </div>

            {resultError && <div className="form-error">{resultError}</div>}
            {resultSaved && <div className="form-success">Result saved.</div>}

            {!selectedResultStudentId ? (
              <div className="results-empty">Select a student to add marks.</div>
            ) : !resultDraft ? (
              <div className="results-empty">Loading result form...</div>
            ) : (
              <div className="results-table-wrap">
                <table className="admin-table results-table">
                  <thead>
                    <tr>
                      <th>Subject Code</th>
                      <th>Subject Name</th>
                      <th>TH</th>
                      <th>INT</th>
                      <th>PR</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(resultDraft.subjects || []).map((s, idx) => {
                      const o = s.obtained || {};
                      const total = (typeof o.total === 'number') ? o.total : computeTotal({
                        th: toNumberOrNull(o.th) ?? 0,
                        int: toNumberOrNull(o.int) ?? 0,
                        pr: toNumberOrNull(o.pr) ?? 0,
                      });
                      return (
                        <tr key={`${s.code}-${idx}`}>
                          <td>{s.code}</td>
                          <td>{s.name}</td>
                          <td>
                            <input
                              className="marks-input"
                              type="number"
                              min="0"
                              max={s.max?.th ?? 100}
                              value={o.th ?? ''}
                              onChange={(e) => {
                                const v = toNumberOrNull(e.target.value);
                                setResultDraft((prev) => {
                                  const next = { ...prev };
                                  next.subjects = [...next.subjects];
                                  const sub = { ...next.subjects[idx] };
                                  const obtained = { ...(sub.obtained || {}) };
                                  obtained.th = v;
                                  obtained.total = (v === null && obtained.int == null && obtained.pr == null) ? null : computeTotal({ th: v ?? 0, int: obtained.int ?? 0, pr: obtained.pr ?? 0 });
                                  sub.obtained = obtained;
                                  next.subjects[idx] = sub;
                                  return next;
                                });
                              }}
                            />
                          </td>
                          <td>
                            <input
                              className="marks-input"
                              type="number"
                              min="0"
                              max={s.max?.int ?? 100}
                              value={o.int ?? ''}
                              onChange={(e) => {
                                const v = toNumberOrNull(e.target.value);
                                setResultDraft((prev) => {
                                  const next = { ...prev };
                                  next.subjects = [...next.subjects];
                                  const sub = { ...next.subjects[idx] };
                                  const obtained = { ...(sub.obtained || {}) };
                                  obtained.int = v;
                                  obtained.total = (obtained.th == null && v === null && obtained.pr == null) ? null : computeTotal({ th: obtained.th ?? 0, int: v ?? 0, pr: obtained.pr ?? 0 });
                                  sub.obtained = obtained;
                                  next.subjects[idx] = sub;
                                  return next;
                                });
                              }}
                            />
                          </td>
                          <td>
                            <input
                              className="marks-input"
                              type="number"
                              min="0"
                              max={s.max?.pr ?? 100}
                              value={o.pr ?? ''}
                              onChange={(e) => {
                                const v = toNumberOrNull(e.target.value);
                                setResultDraft((prev) => {
                                  const next = { ...prev };
                                  next.subjects = [...next.subjects];
                                  const sub = { ...next.subjects[idx] };
                                  const obtained = { ...(sub.obtained || {}) };
                                  obtained.pr = v;
                                  obtained.total = (obtained.th == null && obtained.int == null && v === null) ? null : computeTotal({ th: obtained.th ?? 0, int: obtained.int ?? 0, pr: v ?? 0 });
                                  sub.obtained = obtained;
                                  next.subjects[idx] = sub;
                                  return next;
                                });
                              }}
                            />
                          </td>
                          <td><span className="marks-total">{(o.total ?? total) === null ? '' : (o.total ?? total)}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="results-hint">
                  Student view: student must log in and open <code>/student-result</code>. If no marks are saved, the template shows without marks.
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'fees' && (
          <div className="admin-content">
            <h2>Fee Receipt</h2>
            <p className="admin-desc">Mark a student’s fee as paid. Only then the student can view the fee receipt.</p>

            <div className="results-toolbar">
              <label className="results-select">
                Student
                <select
                  value={selectedFeeStudentId}
                  onChange={(e) => {
                    const sid = e.target.value;
                    setSelectedFeeStudentId(sid);
                    setFeeDraft(null);
                    if (sid) loadFeeForStudent(sid);
                  }}
                >
                  <option value="">Select a student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.studentId}>
                      {s.name} (ID: {s.studentId})
                    </option>
                  ))}
                </select>
              </label>

              <div className="results-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => selectedFeeStudentId && loadFeeForStudent(selectedFeeStudentId)}
                  disabled={!selectedFeeStudentId || feeLoading}
                >
                  {feeLoading ? 'Loading...' : 'Reload'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSaveFee}
                  disabled={!selectedFeeStudentId || !feeDraft || feeLoading}
                >
                  Save Fee
                </button>
              </div>
            </div>

            {feeError && <div className="form-error">{feeError}</div>}
            {feeSaved && <div className="form-success">Fee updated. Student can now view the receipt.</div>}

            {!selectedFeeStudentId ? (
              <div className="results-empty">Select a student to update fee.</div>
            ) : !feeDraft ? (
              <div className="results-empty">Loading fee form...</div>
            ) : (
              <>
                <div className="fee-latest">
                  <div className="fee-latest-title">Latest Receipt</div>
                  <div className="fee-latest-meta">
                    <div><strong>Receipt No:</strong> {feeHistory[0]?.receiptNo || '(new)'}</div>
                    <div><strong>Paid At:</strong> {feeHistory[0]?.paidAt ? new Date(feeHistory[0].paidAt).toLocaleString() : '-'}</div>
                    <div><strong>Amount:</strong> {typeof feeHistory[0]?.amount === 'number' ? feeHistory[0].amount : '-'}</div>
                  </div>
                </div>

                <div className="fee-form-grid">
                  <label>
                    Receipt No (optional)
                    <input
                      type="text"
                      value={feeDraft.receiptNo}
                      onChange={(e) => setFeeDraft((p) => ({ ...p, receiptNo: e.target.value }))}
                      placeholder="Leave empty to create a new receipt"
                    />
                  </label>
                  <label>
                    Semester
                    <input
                      type="number"
                      min="1"
                      value={feeDraft.semester}
                      onChange={(e) => setFeeDraft((p) => ({ ...p, semester: e.target.value }))}
                    />
                  </label>
                  <label>
                    Amount
                    <input
                      type="number"
                      min="1"
                      value={feeDraft.amount}
                      onChange={(e) => setFeeDraft((p) => ({ ...p, amount: e.target.value }))}
                      placeholder="e.g. 15000"
                      required
                    />
                  </label>
                  <label>
                    Payment Mode
                    <input
                      type="text"
                      value={feeDraft.mode}
                      onChange={(e) => setFeeDraft((p) => ({ ...p, mode: e.target.value }))}
                      placeholder="Cash / UPI / Card / Bank"
                    />
                  </label>
                  <label>
                    Transaction ID (optional)
                    <input
                      type="text"
                      value={feeDraft.transactionId}
                      onChange={(e) => setFeeDraft((p) => ({ ...p, transactionId: e.target.value }))}
                      placeholder="UPI/Bank ref"
                    />
                  </label>
                  <label>
                    Paid Date
                    <input
                      type="date"
                      value={feeDraft.paidDate}
                      onChange={(e) => setFeeDraft((p) => ({ ...p, paidDate: e.target.value }))}
                    />
                  </label>
                </div>

                <div className="fee-history">
                  <div className="fee-history-head">
                    <h3>Receipt History</h3>
                    <div className="fee-history-hint">Previous receipts stay saved even if the student pays again.</div>
                  </div>
                  {feeHistory.length === 0 ? (
                    <div className="results-empty">No receipts yet for this student.</div>
                  ) : (
                    <div className="results-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Receipt No</th>
                            <th>Semester</th>
                            <th>Amount</th>
                            <th>Mode</th>
                            <th>Transaction ID</th>
                            <th>Paid At</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {feeHistory.map((r, i) => (
                            <tr key={`${r.receiptNo || 'rcpt'}-${i}`}>
                              <td>{r.receiptNo || '-'}</td>
                              <td>{r.semester ?? '-'}</td>
                              <td>{typeof r.amount === 'number' ? r.amount : '-'}</td>
                              <td>{r.mode || '-'}</td>
                              <td>{r.transactionId || '-'}</td>
                              <td>{r.paidAt ? new Date(r.paidAt).toLocaleString() : '-'}</td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-small"
                                  onClick={() => setFeeDraft({
                                    receiptNo: r.receiptNo || '',
                                    semester: r.semester ?? 1,
                                    amount: r.amount ?? '',
                                    mode: r.mode || 'Cash',
                                    transactionId: r.transactionId || '',
                                    paidDate: toDateInputValue(r.paidAt),
                                  })}
                                >
                                  Load
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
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
