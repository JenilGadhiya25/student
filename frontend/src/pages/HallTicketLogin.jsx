import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './Auth.css';
import './HallTicketLogin.css';

export default function HallTicketLogin() {
  const navigate = useNavigate();
  const location = useLocation();

  const initial = useMemo(() => {
    const fromState = location.state?.prefill;
    return fromState || {};
  }, [location.state?.prefill]);

  const [studentId, setStudentId] = useState(initial.studentId || '');
  const [name, setName] = useState(initial.name || '');
  const [course, setCourse] = useState(initial.course || 'B.Tech');
  const [semester, setSemester] = useState(initial.semester || 'VI');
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
    if (!trimmedId || !trimmedName) {
      setError('Student ID and name are required.');
      return;
    }
    const trimmedCourse = String(course || '').trim();
    const trimmedSemester = String(semester || '').trim();
    if (!trimmedCourse || !trimmedSemester) {
      setError('Course and semester are required.');
      return;
    }

    const draft = { studentId: trimmedId, name: trimmedName, course: trimmedCourse, semester: trimmedSemester, photoDataUrl };
    navigate('/hall-ticket', { state: { draft }, replace: true });
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <Link to="/" className="auth-back">← Back to Home</Link>
          <h1>Hall Ticket</h1>
          <p>Enter your Student ID and name to open your hall ticket</p>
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
            Course
            <select value={course} onChange={(e) => setCourse(e.target.value)} required>
              <option value="B.Tech">B.Tech</option>
              <option value="B.Sc">B.Sc</option>
              <option value="B.Com">B.Com</option>
              <option value="M.Tech">M.Tech</option>
              <option value="MBA">MBA</option>
            </select>
          </label>

          <label>
            Semester
            <select value={semester} onChange={(e) => setSemester(e.target.value)} required>
              <option value="I">I</option>
              <option value="II">II</option>
              <option value="III">III</option>
              <option value="IV">IV</option>
              <option value="V">V</option>
              <option value="VI">VI</option>
              <option value="VII">VII</option>
              <option value="VIII">VIII</option>
            </select>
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
            Open Hall Ticket
          </button>
        </form>
      </div>
    </div>
  );
}
