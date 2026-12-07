import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function PlayerDashboard() {
  const [courts, setCourts] = useState([]);
  const [myQueues, setMyQueues] = useState([]);
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [queue, setQueue] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const loadCourts = async (q = searchQuery, st = statusFilter, p = page) => {
    setLoading(true);
    try {
      const res = await api.get('/courts', { params: { query: q, status: st, page: p, size: 6 } });
      const items = res.data.content || res.data;
      setCourts(items);
      setTotalPages(res.data.totalPages || 1);
    } catch {
      setError('Failed to load courts.');
    } finally {
      setLoading(false);
    }
  };

  const loadMyQueues = async () => {
    try {
      const res = await api.get('/courts/my-queues');
      setMyQueues(res.data);
    } catch {
      setMyQueues([]);
    }
  };

  const loadQueue = async (court) => {
    setSelectedCourt(court);
    setError('');
    try {
      const res = await api.get(`/courts/${court.id}/queue`);
      setQueue(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load queue details.');
    }
  };

  useEffect(() => {
    loadCourts();
    loadMyQueues();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
    loadCourts(searchQuery, statusFilter, 0);
  };

  const handleJoin = async (court) => {
    if (submitting) return;
    setSubmitting(true);
    setMessage('');
    setError('');
    try {
      const res = await api.post(`/courts/${court.id}/join`);
      setMessage(res.data.message);
      await loadCourts();
      await loadMyQueues();
      await loadQueue(court);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to join queue.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLeave = async (courtId) => {
    if (submitting) return;
    if (!window.confirm('Are you sure you want to leave the queue?')) return;
    setSubmitting(true);
    setMessage('');
    setError('');
    try {
      const res = await api.delete(`/courts/${courtId}/leave`);
      setMessage(res.data.message);
      await loadCourts();
      await loadMyQueues();
      if (selectedCourt && selectedCourt.id === courtId) {
        await loadQueue(selectedCourt);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to leave queue.');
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
          <span className="pp-topbar-badge">PicklePass</span>
          <h2>Player Court Finder & Queue</h2>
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

      <div style={{ marginBottom: '18px' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
          Welcome back, {user.fullName || 'Player'}
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
          Search open pickleball courts, check live court rotation, and claim your spot in line.
        </p>
      </div>

      {message && <div className="pp-alert pp-alert-success">{message}</div>}
      {error && <div className="pp-alert pp-alert-error">{error}</div>}

      {myQueues.length > 0 && (
        <section className="pp-panel pp-panel-highlight">
          <div className="pp-panel-header">
            <h3 className="pp-panel-title">My Active Queue Turns</h3>
            <span className="pp-pill pp-pill-oncourt">{myQueues.length} Active</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {myQueues.map((q) => (
              <div
                key={q.entryId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  padding: '10px 14px',
                  backgroundColor: 'var(--bg-subtle)',
                  borderRadius: '8px',
                  border: '1px solid var(--border-light)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--brand-dark)' }}>
                    #{q.position}
                  </span>
                  <div>
                    <strong>{q.courtName}</strong>{' '}
                    <span style={{ color: 'var(--ink-secondary)', fontSize: '0.88rem' }}>({q.location})</span>
                  </div>
                  <span className={`pp-pill ${q.status === 'ON_COURT' ? 'pp-pill-oncourt' : 'pp-pill-waiting'}`}>
                    {q.status.replace('_', ' ')}
                  </span>
                </div>
                {q.status === 'WAITING' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleLeave(q.courtId)}
                    className="pp-btn pp-btn-danger pp-btn-sm"
                  >
                    Cancel Turn
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <form onSubmit={handleSearch} className="pp-searchbar">
        <input
          type="text"
          placeholder="Search court name or venue location..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pp-input"
          style={{ flex: 2, minWidth: '220px' }}
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(0);
            loadCourts(searchQuery, e.target.value, 0);
          }}
          className="pp-select"
          style={{ flex: 1, minWidth: '160px' }}
        >
          <option value="ALL">All Statuses</option>
          <option value="OPEN">OPEN Courts Only</option>
          <option value="CLOSED">CLOSED Courts</option>
        </select>
        <button type="submit" disabled={loading} className="pp-btn pp-btn-dark">
          {loading ? 'Searching...' : 'Search Courts'}
        </button>
      </form>

      {loading ? (
        <div className="pp-panel" style={{ textAlign: 'center', color: 'var(--ink-secondary)' }}>
          Loading courts...
        </div>
      ) : courts.length === 0 ? (
        <div className="pp-panel" style={{ textAlign: 'center', color: 'var(--ink-secondary)' }}>
          No courts matched your filter. Try clearing your search terms or selecting <strong>All Statuses</strong>.
        </div>
      ) : (
        <div className="pp-grid">
          {courts.map((c) => {
            const isSelected = selectedCourt?.id === c.id;
            return (
              <div key={c.id} className={`pp-card ${isSelected ? 'pp-card-active' : ''}`}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--ink-primary)' }}>{c.name}</h3>
                    <span className={`pp-pill ${c.status === 'OPEN' ? 'pp-pill-open' : 'pp-pill-closed'}`}>
                      {c.status}
                    </span>
                  </div>
                  <p style={{ marginTop: '4px', color: 'var(--ink-secondary)', fontSize: '0.88rem' }}>
                    {c.location}
                  </p>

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
                    className="pp-btn pp-btn-outline"
                    style={{ flex: 1 }}
                  >
                    {isSelected ? 'Viewing Queue' : 'View Queue'}
                  </button>
                  <button
                    type="button"
                    disabled={c.status !== 'OPEN' || submitting}
                    onClick={() => handleJoin(c)}
                    className="pp-btn pp-btn-primary"
                    style={{ flex: 1 }}
                  >
                    {submitting ? 'Joining...' : 'Join Queue'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'center', marginTop: '22px' }}>
          <button
            type="button"
            disabled={page === 0 || loading}
            onClick={() => { const next = page - 1; setPage(next); loadCourts(searchQuery, statusFilter, next); }}
            className="pp-btn pp-btn-outline pp-btn-sm"
          >
            Previous
          </button>
          <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page + 1 >= totalPages || loading}
            onClick={() => { const next = page + 1; setPage(next); loadCourts(searchQuery, statusFilter, next); }}
            className="pp-btn pp-btn-outline pp-btn-sm"
          >
            Next
          </button>
        </div>
      )}

      {selectedCourt && (
        <section className="pp-panel pp-panel-highlight" style={{ marginTop: '28px' }}>
          <div className="pp-panel-header">
            <div>
              <h3 className="pp-panel-title">Live Queue — {selectedCourt.name}</h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                {selectedCourt.location} • {selectedCourt.playersPerMatch === 4 ? 'Doubles (4 players)' : 'Singles (2 players)'}
              </p>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleLeave(selectedCourt.id)}
              className="pp-btn pp-btn-danger pp-btn-sm"
            >
              Leave Waiting Queue
            </button>
          </div>

          {queue.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
              No players in this queue yet. Click <strong>Join Queue</strong> to claim Turn #1.
            </p>
          ) : (
            <div className="pp-table-wrap">
              <table className="pp-table">
                <thead>
                  <tr>
                    <th>Turn #</th>
                    <th>Player</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((item, idx) => (
                    <tr key={item.entryId}>
                      <td style={{ fontWeight: 700 }}>#{idx + 1}</td>
                      <td>{item.playerName}</td>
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