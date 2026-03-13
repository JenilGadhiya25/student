import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { studentRegister } from '../api';
import './Auth.css';

export default function StudentRegister() {
  const [studentId, setStudentId] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await studentRegister(studentId.trim(), name.trim(), password);
      navigate('/student-login', { replace: true, state: { message: 'Registration successful. Please sign in.' } });
    } catch (err) {
      const msg = err.message || 'Registration failed';
      setError(msg === 'Failed to fetch' ? 'Cannot reach server. Start the backend: cd backend && npm run dev' : msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <Link to="/" className="auth-back">← Back to Home</Link>
          <h1>Student Registration</h1>
          <p>Create your student account</p>
        </div>
        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="auth-error">{error}</div>}
          <label>
            Student ID
            <input
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="Choose a Student ID (e.g. STU001)"
              required
              autoComplete="username"
            />
          </label>
          <label>
            Full Name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              required
              autoComplete="name"
            />
          </label>
          {/* Email field removed */}
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Choose a password"
              required
              autoComplete="new-password"
            />
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>
        <p className="auth-footer">
          Already have an account? <Link to="/student-login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
