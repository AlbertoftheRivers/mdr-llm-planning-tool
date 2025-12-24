import { Link, useLocation } from 'react-router-dom';
import './Header.css';

export default function Header() {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="header">
      <div className="container header-content">
        <Link to="/" className="logo">
          <span className="logo-icon">⚕️</span>
          <span className="logo-text">
            <span className="logo-title">MDR Planning Assistant</span>
            <span className="logo-subtitle">Research Prototype</span>
          </span>
        </Link>

        <nav className="nav">
          <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>
            Device Form
          </Link>
          <Link to="/results" className={`nav-link ${isActive('/results') ? 'active' : ''}`}>
            Results
          </Link>
          <Link to="/explain" className={`nav-link ${isActive('/explain') ? 'active' : ''}`}>
            Explain
          </Link>
          <Link to="/admin" className={`nav-link ${isActive('/admin') ? 'active' : ''}`}>
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}

