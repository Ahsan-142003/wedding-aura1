import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './AdminLogin.module.css'; // Make sure to create this CSS file
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import '../admin-dark-theme.css'; // Import global admin dark theme styles

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('adminTheme') === 'dark';
    }
    return false;
  });
  const navigate = useNavigate();

  useEffect(() => {
    const body = document.body;
    if (darkMode) {
      body.classList.add('darkMode');
      localStorage.setItem('adminTheme', 'dark');
    } else {
      body.classList.remove('darkMode');
      localStorage.setItem('adminTheme', 'light');
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('themeChange'));
    }
  }, [darkMode]);

  const toggleTheme = () => setDarkMode(prev => !prev);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('http://localhost:5000/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      setLoading(false);
      if (res.status === 200) {
        if (data && data.token) {
          try {
            localStorage.setItem('adminToken', data.token);
            // Optionally persist expiry from JWT 'exp'
            const parts = data.token.split('.');
            if (parts.length >= 2) {
              const payload = JSON.parse(atob(parts[1]));
              if (payload && payload.exp) {
                localStorage.setItem('adminTokenExpiry', String(payload.exp * 1000));
              }
            }
          } catch (_) { /* ignore storage errors */ }
        }
        navigate('/admin/dashboard');
      } else {
        setError(data.message || 'Invalid credentials');
      }
    } catch (err) {
      setLoading(false);
      setError('Server error. Please try again.');
    }
  };

  return (
    <div className={styles.loginWrapper}>
      <button type="button" onClick={toggleTheme} className={styles.themeToggle} aria-label="Toggle theme">
        {darkMode ? '🌙' : '☀️'}
      </button>
      <div className={styles.loginCard}>
        <div className={styles.logoArea}>
          <i className="fas fa-user-shield fa-3x mb-3 text-primary"></i>
          <h2 className="mb-2">Admin Login</h2>
          <p className="text-muted">Sign in to manage your dashboard</p>
        </div>
        <form onSubmit={handleSubmit} className={styles.formArea}>
          <div className="mb-3">
            <label htmlFor="email" className="form-label">Email address</label>
            <input
              type="email"
              className="form-control"
              id="email"
              placeholder="admin@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="mb-3">
            <label htmlFor="password" className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              id="password"
              placeholder="Enter password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <div className="alert alert-danger py-2">{error}</div>}
          <button type="submit" className="btn btn-primary w-100" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" />
                Signing in...
              </>
            ) : (
              <>
                <i className="fas fa-sign-in-alt me-2"></i> Login
              </>
            )}
          </button>
        </form>
        <div className="text-center mt-3">
          <small className="text-muted">© {new Date().getFullYear()} Wedding Aura Admin</small>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
