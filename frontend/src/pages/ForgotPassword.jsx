import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setMessage('');
    setError('');

    try {
      const res = await api.post('/auth/forgot-password', { email: email.trim() });
      setMessage(
        res.data.message ||
          'If an account exists for that email, a password reset link has been sent (valid for 15 minutes).'
      );
      setEmail('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process password reset request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pp-auth-shell">
      <div className="pp-auth-card">
        <span className="pp-brand-mark">PicklePass</span>
        <h2 className="pp-auth-title">Reset Your Password</h2>
        <p className="pp-auth-subtitle">
          Enter your registered email address and we will send you a secure 15-minute password reset link.
        </p>

        {message && <div className="pp-alert pp-alert-success">{message}</div>}
        {error && <div className="pp-alert pp-alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="pp-form">
          <div className="pp-field">
            <label className="pp-label">Registered Email Address</label>
            <input
              type="email"
              required
              placeholder="player@picklepass.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pp-input"
            />
          </div>

          <button type="submit" disabled={loading} className="pp-btn pp-btn-primary pp-btn-full">
            {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
          </button>
        </form>

        <p className="pp-footer-note">
          Remembered your password?{' '}
          <Link to="/login" className="pp-link">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}