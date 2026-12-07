import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function ProfileSettings() {
  const navigate = useNavigate();
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');

  const [profile, setProfile] = useState({
    email: storedUser.email || '',
    role: storedUser.role || 'PLAYER',
    fullName: storedUser.fullName || '',
    phoneNumber: storedUser.phoneNumber || '',
  });

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showPasswords, setShowPasswords] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/profile');
        setProfile({
          email: res.data.email || storedUser.email || '',
          role: res.data.role || storedUser.role || 'PLAYER',
          fullName: res.data.fullName || '',
          phoneNumber: res.data.phoneNumber || '',
        });
      } catch {
        // Keep cached user fields if request fails
      }
    };
    fetchProfile();
  }, []);

  const handleBack = () => {
    if (profile.role === 'ORGANIZER') {
      navigate('/organizer/dashboard');
    } else {
      navigate('/player/dashboard');
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    setMessage('');
    setError('');
    try {
      const res = await api.put('/profile', {
        fullName: profile.fullName.trim(),
        phoneNumber: profile.phoneNumber.trim(),
      });
      const updatedUser = {
        ...storedUser,
        fullName: res.data.fullName ?? profile.fullName.trim(),
        phoneNumber: res.data.phoneNumber ?? profile.phoneNumber.trim(),
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setMessage(res.data.message || 'Profile information updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (savingPassword) return;
    setMessage('');
    setError('');

    if (passwords.newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await api.put('/profile/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
        confirmPassword: passwords.confirmPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMessage(res.data.message || 'Password updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const initials = (profile.fullName || 'PP')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="pp-page">
      {/* Top Bar matching Player & Organizer Dashboards */}
      <header className="pp-topbar">
        <div className="pp-topbar-left">
          <span className="pp-topbar-badge">PicklePass</span>
          <h2>Account & Security Settings</h2>
        </div>
        <div className="pp-topbar-actions">
          <button type="button" onClick={handleBack} className="pp-btn pp-btn-ghost-light pp-btn-sm">
            ← Back to Dashboard
          </button>
        </div>
      </header>

      {/* Member Hero Card */}
      <section className="pp-panel pp-panel-highlight" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, var(--forest-950), var(--court-green))',
              color: 'var(--ball-yellow)',
              fontWeight: 800,
              fontSize: '1.2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 10px rgba(21, 128, 61, 0.25)',
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: '1.18rem', fontWeight: 800, color: 'var(--forest-950)', margin: 0 }}>
                {profile.fullName || 'PicklePass Member'}
              </h3>
              <span className={`pp-pill ${profile.role === 'ORGANIZER' ? 'pp-pill-oncourt' : 'pp-pill-open'}`}>
                {profile.role}
              </span>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', marginTop: '4px' }}>
              {profile.email} • {profile.role === 'ORGANIZER' ? 'Court Session & Queue Manager' : 'Active Open-Play Player'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#ffffff', padding: '8px 14px', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
          <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: 'var(--court-green)' }} />
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--forest-950)' }}>
            SMS Turn Alerts: {profile.phoneNumber ? 'Ready' : 'Not Set'}
          </span>
        </div>
      </section>

      {message && <div className="pp-alert pp-alert-success">{message}</div>}
      {error && <div className="pp-alert pp-alert-error">{error}</div>}

      {/* Two-Column Settings Cards */}
      <div className="pp-settings-grid">
        {/* Profile Details Card */}
        <section className="pp-panel" style={{ borderTop: '4px solid var(--court-green)', marginBottom: 0 }}>
          <div className="pp-panel-header">
            <div>
              <h3 className="pp-panel-title">Profile Information</h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                Manage your court display name and mobile number for turn alerts.
              </p>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="pp-form">
            <div className="pp-field">
              <label className="pp-label">Email Address (Read-only)</label>
              <input
                type="email"
                value={profile.email}
                readOnly
                disabled
                className="pp-input"
                style={{ backgroundColor: '#eef2f0', color: 'var(--ink-muted)', cursor: 'not-allowed' }}
              />
            </div>

            <div className="pp-field">
              <label className="pp-label">Account Role</label>
              <input
                type="text"
                value={profile.role === 'ORGANIZER' ? 'ORGANIZER — Court & Queue Manager' : 'PLAYER — Court Finder & Queue'}
                readOnly
                disabled
                className="pp-input"
                style={{ backgroundColor: '#eef2f0', color: 'var(--ink-muted)', cursor: 'not-allowed' }}
              />
            </div>

            <div className="pp-field">
              <label className="pp-label">Full Name</label>
              <input
                type="text"
                required
                maxLength={100}
                placeholder="Enter your full name"
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                className="pp-input"
              />
            </div>

            <div className="pp-field">
              <label className="pp-label">Mobile Number (SMS Turn Alerts)</label>
              <input
                type="text"
                required
                maxLength={20}
                placeholder="09XXXXXXXXX"
                value={profile.phoneNumber}
                onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })}
                className="pp-input"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="pp-btn pp-btn-green pp-btn-full"
              style={{ marginTop: '6px' }}
            >
              {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </form>
        </section>

        {/* Security & Password Card */}
        <section className="pp-panel" style={{ borderTop: '4px solid var(--ball-yellow)', marginBottom: 0 }}>
          <div className="pp-panel-header">
            <div>
              <h3 className="pp-panel-title">Security & Password</h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                Update your password to protect your PicklePass account.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords(!showPasswords)}
              className="pp-btn pp-btn-outline pp-btn-sm"
            >
              {showPasswords ? 'Hide' : 'Show'}
            </button>
          </div>

          <form onSubmit={handlePasswordSave} className="pp-form">
            <div className="pp-field">
              <label className="pp-label">Current Password</label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                placeholder="Enter current password"
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                className="pp-input"
              />
            </div>

            <div className="pp-field">
              <label className="pp-label">New Password (min 6 characters)</label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={6}
                placeholder="Enter new password"
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                className="pp-input"
              />
            </div>

            <div className="pp-field">
              <label className="pp-label">Confirm New Password</label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={6}
                placeholder="Re-enter new password"
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                className="pp-input"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="pp-btn pp-btn-primary pp-btn-full"
              style={{ marginTop: '6px' }}
            >
              {savingPassword ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}