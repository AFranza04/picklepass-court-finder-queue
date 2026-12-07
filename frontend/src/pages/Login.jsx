import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data));

      if (res.data.role === 'ORGANIZER') {
        navigate('/organizer/dashboard');
      } else {
        navigate('/player/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pp-auth-shell">
      <div className="pp-auth-card">
        <span className="pp-brand-mark">PicklePass</span>
        <h1 className="pp-auth-title">Welcome back</h1>
        <p className="pp-auth-subtitle">Sign in to find open courts or manage your live queue.</p>

        {error && <div className="pp-alert pp-alert-error">{error}</div>}

        <form onSubmit={handleLogin} className="pp-form">
          <div className="pp-field">
            <label className="pp-label">Email Address</label>
            <input
              type="email"
              placeholder="you@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pp-input"
            />
          </div>

          <div className="pp-field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="pp-label">Password</label>
              <Link to="/forgot-password" className="pp-link" style={{ fontSize: '0.82rem' }}>
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              placeholder="••••••••"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pp-input"
            />
          </div>

          <button type="submit" disabled={submitting} className="pp-btn pp-btn-primary pp-btn-full" style={{ marginTop: '6px' }}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="pp-footer-note">
          New to PicklePass? <Link to="/register" className="pp-link">Create an account</Link>
        </p>
      </div>
    </div>
  );
}