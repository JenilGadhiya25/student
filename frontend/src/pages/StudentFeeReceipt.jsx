import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { logActivity, studentGetFeeReceipts } from '../api';
import './StudentFeeReceipt.css';

function formatINR(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
}

export default function StudentFeeReceipt() {
  const { student, token, loading } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [selectedReceiptNo, setSelectedReceiptNo] = useState('');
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
      studentGetFeeReceipts(token),
      logActivity(token, 'Viewed fee receipt', {}).catch(() => {}),
    ])
      .then(([r]) => {
        if (r.status === 'fulfilled') {
          const list = Array.isArray(r.value) ? r.value : [];
          setHistory(list);
          setSelectedReceiptNo(list[0]?.receiptNo || '');
        } else {
          setHistory([]);
          setSelectedReceiptNo('');
          setError(r.reason?.message || 'Failed to load fee receipt');
        }
      })
      .finally(() => setFetching(false));
  }, [token]);

  const selected = history.find((x) => x && x.receiptNo === selectedReceiptNo) || history[0] || null;

  function handlePrint() {
    window.print();
  }

  return (
    <div className="fee-page">
      <header className="fee-topbar no-print">
        <div className="fee-navlinks">
          <Link to="/" className="fee-link">Home</Link>
          <Link to="/student-dashboard" className="fee-link">Dashboard</Link>
        </div>
        <div className="fee-actions">
          <button type="button" className="btn btn-secondary" onClick={() => window.location.reload()}>
            Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={handlePrint}>
            Print
          </button>
        </div>
      </header>

      <div className="fee-wrap">
        <div className="fee-card">
          <div className="fee-heading">
            <h1>Fee Receipt</h1>
            <div className="fee-meta">
              <div><strong>Name:</strong> {student?.name}</div>
              <div><strong>Student ID:</strong> {student?.studentId}</div>
              <div className={`badge ${selected ? 'ok' : 'pending'}`}>
                {fetching ? 'Loading...' : (selected ? 'Paid' : 'Not Paid')}
              </div>
            </div>
            {error && <div className="fee-error">{error}</div>}
          </div>

          {!fetching && !selected && (
            <div className="fee-empty">
              Fee receipt is not available yet. It will appear here only after the admin updates your fee as paid.
            </div>
          )}

          {selected && (
            <div className="fee-receipt">
              <div className="receipt-head">
                <div className="uni">
                  <div className="name">University of Excellence</div>
                  <div className="sub">Official Fee Receipt</div>
                </div>
                <div className="receipt-no">
                  <div className="label">Receipt No</div>
                  <div className="value">{selected.receiptNo}</div>
                </div>
              </div>

              <div className="receipt-grid">
                <div className="item">
                  <div className="label">Student Name</div>
                  <div className="value">{student?.name}</div>
                </div>
                <div className="item">
                  <div className="label">Student ID</div>
                  <div className="value">{student?.studentId}</div>
                </div>
                <div className="item">
                  <div className="label">Semester</div>
                  <div className="value">{selected.semester}</div>
                </div>
                <div className="item">
                  <div className="label">Payment Mode</div>
                  <div className="value">{selected.mode}</div>
                </div>
                <div className="item">
                  <div className="label">Transaction ID</div>
                  <div className="value">{selected.transactionId || '-'}</div>
                </div>
                <div className="item">
                  <div className="label">Paid At</div>
                  <div className="value">{selected.paidAt ? new Date(selected.paidAt).toLocaleString() : '-'}</div>
                </div>
              </div>

              <div className="amount-row">
                <div className="label">Amount Paid</div>
                <div className="value">{formatINR(selected.amount)}</div>
              </div>

              <div className="receipt-footer">
                <div className="sig">
                  <div className="line" />
                  <div className="cap">Authorized Signatory</div>
                </div>
                <div className="note">This is a system generated receipt.</div>
              </div>
            </div>
          )}

          {history.length > 0 && (
            <div className="fee-history">
              <div className="fee-history-head">
                <h2>Receipt History</h2>
                <div className="fee-history-hint">Previous receipts stay saved even if you pay again.</div>
              </div>
              <div className="fee-history-tablewrap">
                <table className="fee-history-table">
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
                    {history.map((r, i) => (
                      <tr key={`${r.receiptNo || 'rcpt'}-${i}`}>
                        <td>{r.receiptNo || '-'}</td>
                        <td>{r.semester ?? '-'}</td>
                        <td>{formatINR(r.amount)}</td>
                        <td>{r.mode || '-'}</td>
                        <td>{r.transactionId || '-'}</td>
                        <td>{r.paidAt ? new Date(r.paidAt).toLocaleString() : '-'}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-small"
                            onClick={() => setSelectedReceiptNo(r.receiptNo)}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
