import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { logActivity, studentGetResult } from '../api';
import './StudentResult.css';

function hasAnyMarks(result) {
  const subs = result?.subjects;
  if (!Array.isArray(subs)) return false;
  return subs.some((s) => {
    const o = s?.obtained || {};
    return ['th', 'int', 'pr', 'total'].some((k) => {
      const v = o[k];
      return typeof v === 'number' && Number.isFinite(v);
    });
  });
}

function isFailMark(v) {
  return typeof v === 'number' && Number.isFinite(v) && v === 5;
}

export default function StudentResult() {
  const { student, token, loading } = useAuth();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !student) {
      navigate('/student-login', { replace: true });
    }
  }, [loading, student, navigate]);

  useEffect(() => {
    if (!token) return;
    setFetching(true);
    setError('');
    Promise.allSettled([
      studentGetResult(token),
      logActivity(token, 'Viewed result', {}).catch(() => {}),
    ])
      .then(([r]) => {
        if (r.status === 'fulfilled') {
          setResult(r.value);
        } else {
          setResult(null);
          setError(r.reason?.message || 'Failed to load result');
        }
      })
      .catch(() => setResult(null))
      .finally(() => setFetching(false));
  }, [token]);

  const declared = useMemo(() => hasAnyMarks(result), [result]);

  const subjects = Array.isArray(result?.subjects) ? result.subjects : [];
  const computedRows = subjects.map((s) => {
    const o = s?.obtained || {};
    const th = typeof o.th === 'number' ? o.th : null;
    const intl = typeof o.int === 'number' ? o.int : null;
    const pr = typeof o.pr === 'number' ? o.pr : null;
    const total = typeof o.total === 'number'
      ? o.total
      : [th, intl, pr].every((v) => v === null) ? null : (th || 0) + (intl || 0) + (pr || 0);
    const thFail = isFailMark(th);
    const intFail = isFailMark(intl);
    const prFail = isFailMark(pr);
    const subjectFail = thFail || intFail || prFail;
    return { ...s, obtained: { th, int: intl, pr, total }, _fail: { thFail, intFail, prFail, subjectFail } };
  });
  const anyFail = computedRows.some((r) => r?._fail?.subjectFail);

  function handlePrint() {
    window.print();
  }

  return (
    <div className="result-page">
      <header className="result-topbar no-print">
        <div className="result-navlinks">
          <Link to="/" className="result-link">Home</Link>
          <Link to="/student-dashboard" className="result-link">Dashboard</Link>
        </div>
        <div className="result-actions">
          <button type="button" className="btn btn-secondary" onClick={() => window.location.reload()}>
            Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={handlePrint}>
            Print
          </button>
        </div>
      </header>

      <div className="result-wrap">
        <div className="result-card">
          <div className="result-heading">
            <h1>Result</h1>
            <div className="result-meta">
              <div><strong>Name:</strong> {student?.name}</div>
              <div><strong>Student ID:</strong> {student?.studentId}</div>
              <div className={declared ? 'badge ok' : 'badge pending'}>
                {fetching ? 'Loading...' : (declared ? 'Declared' : 'Not Declared')}
              </div>
            </div>
            {error && <div className="result-error">{error}</div>}
          </div>

          {declared && (
            <div className="result-table-wrap">
              <h2 className="result-subheading">Marks</h2>
              <table className="result-table">
                <thead>
                  <tr>
                    <th>Subject Code</th>
                    <th>Subject Name</th>
                    <th>TH</th>
                    <th>INT</th>
                    <th>PR</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {computedRows.length === 0 ? (
                    <tr><td colSpan={7}>No subjects found.</td></tr>
                  ) : (
                    computedRows.map((s, idx) => (
                      <tr key={`${s.code || 'sub'}-${idx}`}>
                        <td>{s.code || '-'}</td>
                        <td>{s.name || '-'}</td>
                        <td className={s._fail.thFail ? 'fail' : ''}>{s.obtained.th ?? ''}</td>
                        <td className={s._fail.intFail ? 'fail' : ''}>{s.obtained.int ?? ''}</td>
                        <td className={s._fail.prFail ? 'fail' : ''}>{s.obtained.pr ?? ''}</td>
                        <td className="total">{s.obtained.total ?? ''}</td>
                        <td className={s._fail.subjectFail ? 'fail' : ''}>{s._fail.subjectFail ? 'Fail' : 'Pass'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {anyFail && (
                <div className="result-bottom-fail">You have failed in this subject</div>
              )}
            </div>
          )}

          {!fetching && !declared && (
            <div className="result-note">
              Result is not declared yet. Once admin adds marks for your Student ID, they will appear on this page.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
