import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminLogin } from '../api';
import './Auth.css';

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAdminAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token } = await adminLogin(username.trim(), password);
      login(token, username.trim());
      navigate('/admin-panel', { replace: true });
    } catch (err) {
      const msg = err.message || 'Invalid credentials';
      setError(msg === 'Failed to fetch' ? 'Cannot reach server. Start the backend: cd backend && npm run dev' : msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page admin-auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <Link to="/" className="auth-back">← Back to Home</Link>
          <h1>Admin Panel Login</h1>
          <p>Restricted access. One admin only.</p>
        </div>
        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="auth-error">{error}</div>}
          <label>
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Admin username"
              required
              autoComplete="username"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin password"
              required
              autoComplete="current-password"
            />
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In as Admin'}
          </button>
        </form>
        <p className="auth-footer">
          <Link to="/">Return to college website</Link>
        </p>
      </div>
    </div>
  );
}
