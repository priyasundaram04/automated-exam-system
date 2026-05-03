import React from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';

const Navbar = () => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const role      = localStorage.getItem('role');
  const name      = localStorage.getItem('name') || '';

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  if (location.pathname === '/') return null;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        .nav {
          font-family: 'Inter', sans-serif;
          background: #ffffff;
          border-bottom: 2px solid #e2e8f0;
          padding: 0 32px;
          display: flex; align-items: center; justify-content: space-between;
          height: 64px; position: sticky; top: 0; z-index: 100;
          box-shadow: 0 2px 12px rgba(0,0,0,0.08);
        }
        .nav-logo {
          display: flex; align-items: center; gap: 11px;
          text-decoration: none; color: #0f172a;
          font-size: 17px; font-weight: 800; letter-spacing: -.01em;
        }
        .nav-logo span { font-size: 24px; }

        .nav-links { display: flex; align-items: center; gap: 6px; }

        .nav-link {
          padding: 8px 16px; border-radius: 9px; font-size: 14px; font-weight: 700;
          color: #475569; text-decoration: none; transition: all .18s;
          border: 1.5px solid transparent;
        }
        .nav-link:hover   { color: #1e293b; background: #f1f5f9; border-color: #e2e8f0; }
        .nav-link.active  { color: #2563eb; background: #eff6ff; border-color: #bfdbfe; }

        .nav-role {
          font-size: 12px; font-weight: 800; padding: 6px 14px; border-radius: 20px;
          text-transform: uppercase; letter-spacing: .07em; margin-right: 5px;
        }
        .role-student { background: #eff6ff; color: #2563eb; border: 2px solid #bfdbfe; }
        .role-staff   { background: #f0fdf4; color: #15803d; border: 2px solid #bbf7d0; }
        .role-admin   { background: #f5f3ff; color: #6d28d9; border: 2px solid #ddd6fe; }

        .nav-name { font-size: 14px; color: #64748b; margin-right: 6px; font-weight: 600; }

        .logout-btn {
          padding: 8px 16px; background: #fff5f5; border: 2px solid #fecaca;
          border-radius: 9px; color: #dc2626; font-size: 14px; font-weight: 700;
          cursor: pointer; font-family: 'Inter', sans-serif; transition: all .18s;
        }
        .logout-btn:hover { background: #fee2e2; border-color: #f87171; }
      `}</style>

      <nav className="nav">
        <Link to={role ? `/${role}` : '/'} className="nav-logo">
          <span>🎓</span> Exam Management
        </Link>

        <div className="nav-links">
          {!role && (
            <>
              <Link to="/"      className={`nav-link ${location.pathname === '/'      ? 'active' : ''}`}>Home</Link>
              <Link to="/login" className={`nav-link ${location.pathname === '/login' ? 'active' : ''}`}>Login</Link>
            </>
          )}

          {role === 'admin' && (
            <>
              <Link to="/admin"            className={`nav-link ${location.pathname === '/admin'            ? 'active' : ''}`}>Dashboard</Link>
              <Link to="/admin/feedback"   className={`nav-link ${location.pathname === '/admin/feedback'   ? 'active' : ''}`}>📊 Feedback</Link>
              <Link to="/admin/database"   className={`nav-link ${location.pathname === '/admin/database'   ? 'active' : ''}`}>🗄️ Database</Link>
            </>
          )}

          {role === 'student' && (
            <>
              <Link to="/student"  className={`nav-link ${location.pathname === '/student'  ? 'active' : ''}`}>My Seat</Link>
              <Link to="/feedback" className={`nav-link ${location.pathname === '/feedback' ? 'active' : ''}`}>📝 Feedback</Link>
            </>
          )}

          {role === 'staff' && (
            <Link to="/staff" className={`nav-link ${location.pathname === '/staff' ? 'active' : ''}`}>My Duty</Link>
          )}

          {role && (
            <>
              {name && <span className="nav-name">Hi, {name.split(' ')[0]}</span>}
              <span className={`nav-role role-${role}`}>{role}</span>
              <button className="logout-btn" onClick={handleLogout}>Logout</button>
            </>
          )}
        </div>
      </nav>
    </>
  );
};

export default Navbar;