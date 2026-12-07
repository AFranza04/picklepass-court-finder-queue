import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';

  const [form, setForm] = useState({
    token: initialToken,
    newPassword: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setMessage('');
    setError('');

    if (form.newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', {
        token: form.token.trim(),
        newPassword: form.newPassword,
        confirmPassword: form.confirmPassword,
      });
      setMessage(res.data.message || 'Password has been reset successfully!');
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired reset token.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pp-auth-shell">
      <div className="pp-auth-card">
        <span className="pp-brand-mark">PicklePass</span>
        <h2 className="pp-auth-title">Create New Password</h2>
        <p className="pp-auth-subtitle">
          Choose a strong new password (at least 6 characters) for your PicklePass account.
        </p>

        {message && <div className="pp-alert pp-alert-success">{message}</div>}
        {error && <div className="pp-alert pp-alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="pp-form">
          {!initialToken && (
            <div className="pp-field">
              <label className="pp-label">Reset Token</label>
              <input
                type="text"
                required
                placeholder="Paste your reset token"
                value={form.token}
                onChange={(e) => setForm({ ...form, token: e.target.value })}
                className="pp-input"
              />
            </div>
          )}

          <div className="pp-field">
            <label className="pp-label">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              className="pp-input"
            />
          </div>

          <div className="pp-field">
            <label className="pp-label">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Re-enter new password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className="pp-input"
            />
          </div>

          <button type="submit" disabled={loading} className="pp-btn pp-btn-primary pp-btn-full">
            {loading ? 'Resetting Password...' : 'Reset Password'}
          </button>
        </form>

        <p className="pp-footer-note">
          <Link to="/login" className="pp-link">
            ← Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}