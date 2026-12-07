import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function OrganizerDashboard() {
  const [courts, setCourts] = useState([]);
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [queue, setQueue] = useState([]);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [playersPerMatch, setPlayersPerMatch] = useState(4);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadCourts = async () => {
    setLoading(true);
    try {
      const res = await api.get('/courts', { params: { page: 0, size: 20 } });
      setCourts(res.data.content || res.data);
    } catch {
      setError('Failed to load courts.');
    } finally {
      setLoading(false);
    }
  };

  const loadQueue = async (court) => {
    setSelectedCourt(court);
    setError('');
    setMessage('');
    try {
      const res = await api.get(`/courts/${court.id}/queue`);
      setQueue(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load court queue.');
    }
  };

  useEffect(() => {
    loadCourts();
  }, []);

  const handleCreateCourt = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setMessage('');
    setError('');
    try {
      const res = await api.post('/courts', { name, location, playersPerMatch: Number(playersPerMatch) });
      setMessage(res.data.message);
      setName('');
      setLocation('');
      await loadCourts();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create court.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (court) => {
    if (submitting) return;
    if (court.status === 'OPEN' && !window.confirm('Are you sure you want to close this court?')) return;
    setSubmitting(true);
    setMessage('');
    setError('');
    try {
      const res = await api.put(`/courts/${court.id}/toggle-status`);
      setMessage(res.data.message);
      await loadCourts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCallNext = async (court) => {
    if (submitting) return;
    setSubmitting(true);
    setMessage('');
    setError('');
    try {
      const res = await api.post(`/courts/${court.id}/call-next`);
      setMessage(res.data.message);
      await loadCourts();
      await loadQueue(court);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to call next match.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteMatch = async (court) => {
    if (submitting) return;
    setSubmitting(true);
    setMessage('');
    setError('');
    try {
      const res = await api.post(`/courts/${court.id}/complete-match`);
      setMessage(res.data.message);
      await loadCourts();
      await loadQueue(court);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to complete match.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="pp-page">
      <header className="pp-topbar">
        <div className="pp-topbar-left">
          <span className="pp-topbar-badge">Organizer</span>
          <h2>Court & Queue Control</h2>
        </div>
        <div className="pp-topbar-actions">
          <Link to="/profile" className="pp-btn pp-btn-ghost-light pp-btn-sm">
            Profile & Password
          </Link>
          <button type="button" onClick={handleLogout} className="pp-btn pp-btn-danger pp-btn-sm">
            Logout
          </button>
        </div>
      </header>

      {message && <div className="pp-alert pp-alert-success">{message}</div>}
      {error && <div className="pp-alert pp-alert-error">{error}</div>}

      <section className="pp-panel pp-panel-highlight">
        <div className="pp-panel-header">
          <h3 className="pp-panel-title">Open a New Court Session</h3>
        </div>
        <form onSubmit={handleCreateCourt} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
          <input
            type="text"
            placeholder="Court Name (e.g., Tungkop Court 1)"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="pp-input"
          />
          <input
            type="text"
            placeholder="Venue Location"
            required
            maxLength={200}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="pp-input"
          />
          <select
            value={playersPerMatch}
            onChange={(e) => setPlayersPerMatch(e.target.value)}
            className="pp-select"
          >
            <option value={4}>Doubles (4 Players / Match)</option>
            <option value={2}>Singles (2 Players / Match)</option>
          </select>
          <button type="submit" disabled={submitting} className="pp-btn pp-btn-primary">
            {submitting ? 'Creating...' : '+ Create Court'}
          </button>
        </form>
      </section>

      {loading ? (
        <div className="pp-panel" style={{ textAlign: 'center', color: 'var(--ink-secondary)' }}>
          Loading courts...
        </div>
      ) : courts.length === 0 ? (
        <div className="pp-panel" style={{ textAlign: 'center', color: 'var(--ink-secondary)' }}>
          No court sessions created yet. Use the form above to open your first court.
        </div>
      ) : (
        <div className="pp-grid">
          {courts.map((c) => {
            const isSelected = selectedCourt?.id === c.id;
            return (
              <div key={c.id} className={`pp-card ${isSelected ? 'pp-card-active' : ''}`}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>{c.name}</h3>
                    <span className={`pp-pill ${c.status === 'OPEN' ? 'pp-pill-open' : 'pp-pill-closed'}`}>
                      {c.status}
                    </span>
                  </div>
                  <p style={{ marginTop: '4px', color: 'var(--ink-secondary)', fontSize: '0.88rem' }}>{c.location}</p>

                  <div className="pp-stats">
                    <div>
                      Format: <strong>{c.playersPerMatch === 4 ? 'Doubles (4)' : 'Singles (2)'}</strong>
                    </div>
                    <div>•</div>
                    <div>
                      On Court: <strong>{c.onCourtCount}</strong>
                    </div>
                    <div>•</div>
                    <div>
                      Waiting: <strong>{c.waitingCount}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => loadQueue(c)}
                    className="pp-btn pp-btn-green"
                    style={{ flex: 1 }}
                  >
                    Manage Queue
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleToggleStatus(c)}
                    className="pp-btn pp-btn-outline"
                    style={{ flex: 1 }}
                  >
                    {c.status === 'OPEN' ? 'Close Court' : 'Reopen Court'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedCourt && (
        <section className="pp-panel pp-panel-highlight" style={{ marginTop: '28px' }}>
          <div className="pp-panel-header">
            <div>
              <h3 className="pp-panel-title">Queue Rotation — {selectedCourt.name}</h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                Call the next group onto the court or complete the active game to advance the line.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleCallNext(selectedCourt)}
                className="pp-btn pp-btn-primary pp-btn-sm"
              >
                {submitting ? 'Calling...' : `Call Next Match (${selectedCourt.playersPerMatch} Players)`}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleCompleteMatch(selectedCourt)}
                className="pp-btn pp-btn-dark pp-btn-sm"
              >
                {submitting ? 'Finishing...' : 'Finish Current Match'}
              </button>
            </div>
          </div>

          {queue.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
              No players currently queued for this court.
            </p>
          ) : (
            <div className="pp-table-wrap">
              <table className="pp-table">
                <thead>
                  <tr>
                    <th>Turn #</th>
                    <th>Player Name</th>
                    <th>Mobile (Alert)</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((item, idx) => (
                    <tr key={item.entryId}>
                      <td style={{ fontWeight: 700 }}>#{idx + 1}</td>
                      <td>{item.playerName}</td>
                      <td style={{ fontFamily: 'monospace' }}>{item.phoneNumber}</td>
                      <td>
                        <span className={`pp-pill ${item.status === 'ON_COURT' ? 'pp-pill-oncourt' : 'pp-pill-waiting'}`}>
                          {item.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}