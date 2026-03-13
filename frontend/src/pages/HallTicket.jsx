import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMemo } from 'react';
import './HallTicket.css';

export default function HallTicket() {
  const location = useLocation();
  const navigate = useNavigate();

  const draft = useMemo(() => {
    return location.state?.draft || null;
  }, [location.state?.draft]);

  const studentId = String(draft?.studentId || '').trim();
  const name = String(draft?.name || '').trim();
  const course = String(draft?.course || '').trim();
  const semester = String(draft?.semester || '').trim();
  const photoDataUrl = String(draft?.photoDataUrl || '');

  function handlePrint() {
    window.print();
  }

  function handleEdit() {
    navigate('/hall-ticket-login', { state: { prefill: { studentId, name, course, semester, photoDataUrl } } });
  }

  if (!studentId || !name || !course || !semester) {
    return (
      <div className="hallticket-page">
        <div className="hallticket-topbar no-print">
          <Link to="/" className="hallticket-link">← Home</Link>
        </div>
        <div className="hallticket-empty">
          <h1>Hall Ticket</h1>
          <p>Student ID, name, course, and semester are required to open the hall ticket.</p>
          <Link className="btn btn-primary" to="/hall-ticket-login">Go to Hall Ticket Login</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="hallticket-page">
      <div className="hallticket-topbar no-print">
        <Link to="/" className="hallticket-link">← Home</Link>
        <div className="hallticket-actions">
          <button className="btn btn-secondary" onClick={handleEdit}>Edit Details</button>
          <button className="btn btn-primary" onClick={handlePrint}>Print</button>
        </div>
      </div>

      <div className="hallticket-sheet-wrap">
        <div className="hallticket-sheet" role="document" aria-label="Hall Ticket">
          <div className="hallticket-header">
            <div className="hallticket-header-left">
              <div className="hallticket-university">UNIVERSITY OF EXCELLENCE</div>
              <div className="hallticket-title">HALL TICKET</div>
              <div className="hallticket-subtitle">Examination Admit Card</div>
            </div>
            <div className="hallticket-photo-box" aria-label="Candidate photo">
              {photoDataUrl ? (
                <img className="hallticket-photo" src={photoDataUrl} alt="Candidate" />
              ) : (
                <div className="hallticket-photo-placeholder">PHOTO</div>
              )}
            </div>
          </div>

          <div className="hallticket-meta">
            <div className="hallticket-meta-row">
              <div className="hallticket-meta-item">
                <div className="label">Student ID</div>
                <div className="value">{studentId}</div>
              </div>
              <div className="hallticket-meta-item">
                <div className="label">Candidate Name</div>
                <div className="value">{name}</div>
              </div>
            </div>
            <div className="hallticket-meta-row">
              <div className="hallticket-meta-item">
                <div className="label">Course</div>
                <div className="value">{course}</div>
              </div>
              <div className="hallticket-meta-item">
                <div className="label">Semester</div>
                <div className="value">{semester}</div>
              </div>
              <div className="hallticket-meta-item">
                <div className="label">Exam Session</div>
                <div className="value">April 2026</div>
              </div>
            </div>
          </div>

          <div className="hallticket-section-title">Exam Schedule</div>
          <table className="hallticket-table">
            <thead>
              <tr>
                <th>Sr.</th>
                <th>Subject Code</th>
                <th>Subject Name</th>
                <th>Date</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1</td>
                <td>CS601</td>
                <td>Computer Networks</td>
                <td>10/04/2026</td>
                <td>10:30 AM - 01:30 PM</td>
              </tr>
              <tr>
                <td>2</td>
                <td>CS602</td>
                <td>Operating Systems</td>
                <td>13/04/2026</td>
                <td>10:30 AM - 01:30 PM</td>
              </tr>
              <tr>
                <td>3</td>
                <td>CS603</td>
                <td>Database Management Systems</td>
                <td>16/04/2026</td>
                <td>10:30 AM - 01:30 PM</td>
              </tr>
              <tr>
                <td>4</td>
                <td>CS604</td>
                <td>Software Engineering</td>
                <td>19/04/2026</td>
                <td>10:30 AM - 01:30 PM</td>
              </tr>
            </tbody>
          </table>

          <div className="hallticket-section-title">Instructions</div>
          <ol className="hallticket-instructions">
            <li>Carry this hall ticket and a valid photo ID to every exam.</li>
            <li>Reach the exam center at least 30 minutes before the start time.</li>
            <li>Mobile phones and smart watches are not allowed inside the exam hall.</li>
            <li>Sign in the invigilator’s presence only.</li>
          </ol>

          <div className="hallticket-signatures">
            <div className="hallticket-signature">
              <div className="line" />
              <div className="caption">Candidate Signature</div>
            </div>
            <div className="hallticket-signature">
              <div className="line" />
              <div className="caption">Controller of Examination</div>
            </div>
          </div>

          <div className="hallticket-footer">
            <div>Generated on: {new Date().toLocaleString()}</div>
            <div className="muted">This is a system generated hall ticket.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
