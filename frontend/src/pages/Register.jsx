import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';

export default function Register() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    password: '',
    role: 'PLAYER',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await api.post('/auth/register', form);
      alert('Account created! Please log in.');
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Check all fields.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pp-auth-shell">
      <div className="pp-auth-card" style={{ maxWidth: '480px' }}>
        <span className="pp-brand-mark">PicklePass</span>
        <h1 className="pp-auth-title">Create your account</h1>
        <p className="pp-auth-subtitle">Join open play queues or run structured court rotations.</p>

        {error && <div className="pp-alert pp-alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="pp-form">
          <div className="pp-field">
            <label className="pp-label">Full Name</label>
            <input
              type="text"
              placeholder="Juan Dela Cruz"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="pp-input"
            />
          </div>

          <div className="pp-field">
            <label className="pp-label">Email Address</label>
            <input
              type="email"
              placeholder="you@example.com"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="pp-input"
            />
          </div>

          <div className="pp-field">
            <label className="pp-label">Mobile Number (for Turn Alerts)</label>
            <input
              type="text"
              placeholder="09171234567"
              required
              value={form.phoneNumber}
              onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
              className="pp-input"
            />
          </div>

          <div className="pp-field">
            <label className="pp-label">Password (min 6 characters)</label>
            <input
              type="password"
              placeholder="••••••••"
              minLength={6}
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="pp-input"
            />
          </div>

          <div className="pp-field">
            <label className="pp-label">Account Role</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="pp-select"
            >
              <option value="PLAYER">Pickleball Player — Find courts & join queues</option>
              <option value="ORGANIZER">Court Organizer — Open courts & call matches</option>
            </select>
          </div>

          <button type="submit" disabled={submitting} className="pp-btn pp-btn-primary pp-btn-full" style={{ marginTop: '6px' }}>
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="pp-footer-note">
          Already have an account? <Link to="/login" className="pp-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}