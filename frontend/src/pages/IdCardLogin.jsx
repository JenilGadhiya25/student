import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './Auth.css';
import './IdCardLogin.css';

function normalizePhone(phone) {
  const digits = String(phone).replace(/\D/g, '');
  return digits;
}

export default function IdCardLogin() {
  const navigate = useNavigate();
  const location = useLocation();

  const initial = useMemo(() => {
    const fromState = location.state?.prefill;
    return fromState || {};
  }, [location.state?.prefill]);

  const [studentId, setStudentId] = useState(initial.studentId || '');
  const [name, setName] = useState(initial.name || '');
  const [phone, setPhone] = useState(initial.phone || '');
  const [photoDataUrl, setPhotoDataUrl] = useState(initial.photoDataUrl || '');
  const [error, setError] = useState('');

  function handlePhotoChange(e) {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type?.startsWith('image/')) {
      setError('Please upload an image file (jpg/png).');
      return;
    }
    const maxBytes = 2 * 1024 * 1024;
    if (file.size > maxBytes) {
      setError('Photo is too large. Please upload an image under 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(String(reader.result || ''));
    reader.onerror = () => setError('Could not read the photo. Try a different file.');
    reader.readAsDataURL(file);
  }

  function handleRemovePhoto() {
    setPhotoDataUrl('');
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const trimmedId = studentId.trim();
    const trimmedName = name.trim();
    const normalizedPhone = normalizePhone(phone);
    if (!trimmedId || !trimmedName) {
      setError('Student ID and name are required.');
      return;
    }
    if (normalizedPhone.length < 10) {
      setError('Please enter a valid phone number (at least 10 digits).');
      return;
    }

    const draft = { studentId: trimmedId, name: trimmedName, phone: normalizedPhone, photoDataUrl };
    navigate('/id-card', { state: { draft }, replace: true });
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <Link to="/" className="auth-back">← Back to Home</Link>
          <h1>Student ID Card</h1>
          <p>Enter details to generate your ID card</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="auth-error">{error}</div>}

          <label>
            Student ID
            <input
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="Enter your Student ID"
              required
              autoComplete="off"
            />
          </label>

          <label>
            Name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              required
              autoComplete="name"
            />
          </label>

          <label>
            Phone Number
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter your phone number"
              required
              autoComplete="tel"
            />
          </label>

          <label>
            Upload Photo (optional)
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="auth-file-input"
            />
          </label>

          {photoDataUrl && (
            <div className="auth-photo-preview">
              <img src={photoDataUrl} alt="Uploaded" />
              <button type="button" className="btn btn-secondary" onClick={handleRemovePhoto}>
                Remove Photo
              </button>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block">
            Generate ID Card
          </button>
        </form>
      </div>
    </div>
  );
}
