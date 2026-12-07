import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="pp-auth-shell">
      <div className="pp-auth-card" style={{ textAlign: 'center' }}>
        <span className="pp-brand-mark">404 Error</span>
        <h1 className="pp-auth-title">Out of Bounds</h1>
        <p className="pp-auth-subtitle">
          The PicklePass page you requested does not exist or has been moved.
        </p>
        <Link to="/login" className="pp-btn pp-btn-primary pp-btn-full">
          Return to Login
        </Link>
      </div>
    </div>
  );
}