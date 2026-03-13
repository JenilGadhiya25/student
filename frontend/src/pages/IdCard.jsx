import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMemo } from 'react';
import QrCode from '../components/QrCode';
import './IdCard.css';

function formatPhone(digits) {
  const d = String(digits || '').replace(/\D/g, '');
  if (d.length === 10) return `${d.slice(0, 5)} ${d.slice(5)}`;
  return d;
}

export default function IdCard() {
  const location = useLocation();
  const navigate = useNavigate();

  const draft = useMemo(() => {
    return location.state?.draft || null;
  }, [location.state?.draft]);

  const studentId = String(draft?.studentId || '').trim();
  const name = String(draft?.name || '').trim();
  const phone = String(draft?.phone || '').trim();
  const photoDataUrl = String(draft?.photoDataUrl || '');

  const qrValue = useMemo(() => {
    // Keep QR payload simple and deterministic.
    return JSON.stringify({
      studentId,
      name,
      phone,
      type: 'student_id_card',
    });
  }, [studentId, name, phone]);

  function handlePrint() {
    window.print();
  }

  function handleEdit() {
    navigate('/id-card-login', { state: { prefill: { studentId, name, phone, photoDataUrl } } });
  }

  if (!studentId || !name || !phone) {
    return (
      <div className="idcard-page">
        <div className="idcard-topbar no-print">
          <Link to="/" className="idcard-link">← Home</Link>
        </div>
        <div className="idcard-empty">
          <h1>Student ID Card</h1>
          <p>Name, Student ID, and phone number are required to generate an ID card.</p>
          <Link className="btn btn-primary" to="/id-card-login">Go to ID Card Form</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="idcard-page">
      <div className="idcard-topbar no-print">
        <Link to="/" className="idcard-link">← Home</Link>
        <div className="idcard-actions">
          <button className="btn btn-secondary" onClick={handleEdit}>Edit Details</button>
          <button className="btn btn-primary" onClick={handlePrint}>Print</button>
        </div>
      </div>

      <div className="idcard-wrap">
        <div className="idcard" role="document" aria-label="Student ID Card">
          <div className="idcard-header">
            <div>
              <div className="idcard-university">University of Excellence</div>
              <div className="idcard-subtitle">Student Identity Card</div>
            </div>
            <div className="idcard-chip" aria-hidden="true" />
          </div>

          <div className="idcard-body">
            <div className="idcard-photo-box" aria-label="Student photo">
              {photoDataUrl ? (
                <img className="idcard-photo" src={photoDataUrl} alt="Student" />
              ) : (
                <div className="idcard-photo-placeholder">PHOTO</div>
              )}
            </div>

            <div className="idcard-details">
              <div className="idcard-field">
                <div className="label">Name</div>
                <div className="value">{name}</div>
              </div>
              <div className="idcard-field">
                <div className="label">Student ID</div>
                <div className="value">{studentId}</div>
              </div>
              <div className="idcard-field">
                <div className="label">Phone</div>
                <div className="value">{formatPhone(phone)}</div>
              </div>
            </div>
          </div>

          <div className="idcard-footer">
            <div className="idcard-qr">
              <QrCode value={qrValue} size={116} ecc="M" />
              <div className="idcard-qr-caption">Scan for details</div>
            </div>
            <div className="idcard-sign">
              <div className="line" />
              <div className="caption">Authorized Signatory</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
