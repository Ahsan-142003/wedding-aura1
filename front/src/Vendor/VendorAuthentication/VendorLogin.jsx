import React, { useEffect, useState } from 'react';
import styles from './VendorLogin.module.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import axios from 'axios';
import logo from './images/logo.png';

const Login = () => {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark';
    }
    return false;
  });
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [otpMessage, setOtpMessage] = useState('');

  useEffect(() => {
    const body = document.body;
    if (darkMode) {
      body.classList.add('darkMode');
      localStorage.setItem('theme', 'dark');
    } else {
      body.classList.remove('darkMode');
      localStorage.setItem('theme', 'light');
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
      const response = await axios.post('http://localhost:5000/api/vendor/login', {
  phone,
  password,
});

      // Save token or vendor in localStorage

  localStorage.setItem('vendorToken', response.data.token);
  localStorage.setItem('vendorInfo', JSON.stringify(response.data.vendor));
  // Debug: Log what is being stored
  console.log('Saved vendorInfo:', response.data.vendor);

      // Redirect based on approval and role
      const vendor = response.data.vendor;
      if (!vendor.isApproved) {
        alert('Your account is not approved yet. Please wait for admin approval.');
        window.location.href = '/vendor/details';
        return;
      }
      if (vendor.role === 'Wedding Shop') {
        window.location.href = '/wedding/dashboard';
      } else if (vendor.role === 'Parlor') {
        window.location.href = '/parlor/dashboard';
      } else {
        window.location.href = '/vendor/details';
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenOtpModal = () => {
    setOtpEmail('');
    setOtpError('');
    setOtpMessage('');
    setShowOtpModal(true);
  };

  const handleCloseOtpModal = () => {
    if (otpLoading) return;
    setShowOtpModal(false);
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setOtpError('');
    setOtpMessage('');

    const email = otpEmail.trim().toLowerCase();
    if (!email) {
      setOtpError('Please enter your registered email');
      return;
    }

    setOtpLoading(true);
    try {
      const res = await axios.post('http://localhost:5000/api/vendor/send-otp', { email });
      if (res.status === 200) {
        localStorage.setItem('pendingVendorEmail', email);
        setOtpMessage('OTP sent! Redirecting to verification page...');
        setTimeout(() => {
          window.location.href = '/vendor/VendorAuthentication/Otp';
        }, 1000);
      }
    } catch (err) {
      setOtpError(err.response?.data?.error || 'Failed to send OTP. Please try again.');
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <div className={styles.authCard}>
      <button type="button" onClick={toggleTheme} className={styles.themeToggle} aria-label="Toggle theme">
        {darkMode ? '🌙' : '☀️'}
      </button>
      <div className={styles.authFormContainer}>

        <h1 className={styles.authTitle}>Welcome Back!</h1>
        <p className={styles.authSubtitle}>Login to your premium account</p>

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <div className="form-floating">
              <input
                type="tel"
                className="form-control"
                id="loginPhone"
                placeholder=" "
                pattern="03[0-9]{2}-?[0-9]{7}"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <label htmlFor="loginPhone">
                <i className="fas fa-phone-alt me-2"></i>Phone Number
              </label>
            </div>
          </div>

          <div className="mb-3">
            <div className="form-floating">
              <input
                type="password"
                className="form-control"
                id="loginPassword"
                placeholder=" "
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <label htmlFor="loginPassword">
                <i className="fas fa-lock me-2"></i>Password
              </label>
            </div>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          <button type="submit" className="btn btn-primary w-100 mb-3" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" />
                Logging in...
              </>
            ) : (
              <>
                <i className="fas fa-sign-in-alt me-2"></i> Login
              </>
            )}
          </button>

          <div className="text-center mb-3">
            <button
              type="button"
              className={styles.forgotLink}
              onClick={handleOpenOtpModal}
            >
              Forgot password? Login with OTP
            </button>
          </div>

          <div className="text-center">
            <p>
              Don't have an account?{' '}
              <a href="/vendor/signup" className="text-decoration-none">
                Sign up
              </a>
            </p>
          </div>
        </form>
      </div>

      <div className={styles.authIllustration}>
        <div className={`${styles.bubble} ${styles.bubble1}`}></div>
        <div className={`${styles.bubble} ${styles.bubble2}`}></div>
        <div className={`${styles.bubble} ${styles.bubble3}`}></div>
        <div className="text-white text-center px-4">
          <img src={logo} alt="Wedding Aura Logo" className={styles.rightLogo} />
          <h2 className="mb-3">Welcome Back!</h2>
          <p>We're glad to see you again</p>
        </div>
      </div>

      {showOtpModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h5>Login with OTP</h5>
              <button className={styles.modalClose} onClick={handleCloseOtpModal} aria-label="Close">
                &times;
              </button>
            </div>
            <form onSubmit={handleSendOtp}>
              <label className="form-label fw-semibold">Registered Email</label>
              <input
                type="email"
                className="form-control mb-3"
                placeholder="vendor@example.com"
                value={otpEmail}
                onChange={(e) => setOtpEmail(e.target.value)}
                required
                disabled={otpLoading}
              />
              {otpError && <div className="alert alert-danger py-2">{otpError}</div>}
              {otpMessage && <div className="alert alert-success py-2">{otpMessage}</div>}
              <div className={styles.modalActions}>
                <button type="button" className="btn btn-outline-secondary" onClick={handleCloseOtpModal} disabled={otpLoading}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={otpLoading}>
                  {otpLoading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" />
                      Sending...
                    </>
                  ) : (
                    'Send OTP'
                  )}
                </button>
              </div>
              <p className={styles.helperText}>We'll send OTP only if this email exists in our system.</p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
