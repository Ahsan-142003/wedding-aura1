import React, { useState, useEffect } from "react";
import style from './Login.module.css';
import loginSvg from './images/login.svg';
import logo from './images/logo.png';
import { useNavigate } from "react-router-dom";
import { FiMail, FiLock, FiLogIn } from "react-icons/fi";

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark';
    }
    return false;
  });

  useEffect(() => {
    const body = document.body;
    if (darkMode) {
      body.classList.add('darkMode');
      localStorage.setItem('theme', 'dark');
    } else {
      body.classList.remove('darkMode');
      localStorage.setItem('theme', 'light');
    }
    // Dispatch a custom event so other components listening can react
    window.dispatchEvent(new Event('themeChange'));
  }, [darkMode]);

  const toggleTheme = () => setDarkMode(prev => !prev);

  // OTP login via email state
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpStep, setOtpStep] = useState(1); // 1: email, 2: otp
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    let interval;
    if (otpStep === 2 && timer > 0) {
      interval = setInterval(() => {
        setTimer((prevTimer) => prevTimer - 1);
      }, 1000);
    } else if (timer === 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [otpStep, timer]);

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // If already logged in, prevent access to Login page
  useEffect(() => {
    try {
      const token = localStorage.getItem('token');
      const user = localStorage.getItem('user');
      let expiry = Number(localStorage.getItem('tokenExpiry') || 0);
      let valid = false;
      if (token && user) {
        if (!expiry) {
          // Try to read JWT exp if available
          try {
            const parts = token.split('.');
            if (parts.length >= 2) {
              const payload = JSON.parse(atob(parts[1]));
              if (payload && payload.exp) {
                expiry = payload.exp * 1000;
              }
            }
          } catch { /* ignore */ }
        }
        valid = !expiry || Date.now() < expiry;
      }
      if (valid) {
        // Already authenticated -> redirect away from login
        navigate('/', { replace: true });
      } else if (expiry && Date.now() > expiry) {
        // Expired -> cleanup so user can log in
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('tokenExpiry');
      }
    } catch { /* ignore */ }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const res = await fetch("http://localhost:5000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (res.ok) {
      // Persist auth across tabs using localStorage
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      // store token expiry for client-side auto-logout (2 hours)
      const expiry = Date.now() + 2 * 60 * 60 * 1000; // 2 hours in ms
      localStorage.setItem('tokenExpiry', String(expiry));

      // Notify other tabs (storage event will fire automatically on other tabs when localStorage changes)

      // Schedule logout for current tab as well
      setTimeout(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('tokenExpiry');
        window.location.href = '/login';
      }, 2 * 60 * 60 * 1000);

      alert("Login successful!");
      window.location.href = "/";
    } else {
      alert(data.message || "Invalid email or password. Please try again.");
    }
  };

  const openOtpModal = () => {
    setOtpEmail("");
    setOtpCode("");
    setOtpStep(1);
    setOtpLoading(false);
    setOtpError("");
    setOtpMessage("");
    setShowOtpModal(true);
  };

  const closeOtpModal = () => {
    if (otpLoading) return;
    setShowOtpModal(false);
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setOtpError("");
    setOtpMessage("");
    const email = otpEmail.trim().toLowerCase();
    if (!email) {
      setOtpError('Please enter your registered email');
      return;
    }
    setOtpLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send OTP');
      }
      setOtpMessage('OTP sent to your email. Please check inbox.');
      setOtpStep(2);
      setTimer(120);
    } catch (err) {
      setOtpError(err.message || 'Failed to send OTP. Please try again.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setOtpError("");
    setOtpMessage("");
    const email = otpEmail.trim().toLowerCase();
    if (!email) {
      setOtpError('Please enter your registered email');
      return;
    }
    setOtpLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to resend OTP');
      }
      setOtpMessage('OTP resent to your email. Please check inbox.');
      setTimer(120);
    } catch (err) {
      setOtpError(err.message || 'Failed to resend OTP. Please try again.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setOtpError("");
    setOtpMessage("");
    const email = otpEmail.trim().toLowerCase();
    const otp = otpCode.trim();
    if (!email || !otp) {
      setOtpError('Email and OTP are required');
      return;
    }
    setOtpLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid or expired OTP');
      }
      // Complete login like password login
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      const expiry = Date.now() + 2 * 60 * 60 * 1000;
      localStorage.setItem('tokenExpiry', String(expiry));
      setTimeout(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('tokenExpiry');
        window.location.href = '/login';
      }, 2 * 60 * 60 * 1000);
      setShowOtpModal(false);
      alert('Login successful via OTP!');
      window.location.href = '/';
    } catch (err) {
      setOtpError(err.message || 'OTP verification failed');
    } finally {
      setOtpLoading(false);
    }
  };


  
  return (
    <>
    <div className={style.loginPage}>
      <button type="button" onClick={toggleTheme} className={style.themeToggle} aria-label="Toggle theme">
        {darkMode ? '🌙' : '☀️'}
      </button>
      <div className={style.loginContainer}>
        <div className={style.loginBox}>
          <div className={style.loginHeader}>
            <img src={logo} alt="Wedding Aura Logo" className={style.logo} />
            <h1 className={style.title}>Welcome Back</h1>
            <p className={style.subtitle}>Sign in to your account</p>
          </div>

          <form className={style.loginForm} onSubmit={handleSubmit}>
            <div className={style.inputGroup}>
              <label htmlFor="email" className={style.inputLabel}>
                <FiMail className={style.inputIcon} />
                Email Address
              </label>
              <input
                type="email"
                id="email"
                className={style.inputField}
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className={style.inputGroup}>
              <label htmlFor="password" className={style.inputLabel}>
                <FiLock className={style.inputIcon} />
                Password
              </label>
              <input
                type="password"
                id="password"
                className={style.inputField}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className={style.options}>
              <div className={style.rememberMe}>
                <input type="checkbox" id="remember" className={style.checkbox} />
                <label htmlFor="remember">Remember me</label>
              </div>
              <button type="button" className={style.forgotPassword} onClick={openOtpModal}>
                Forgot password? Login with OTP
              </button>
            </div>

            <button type="submit" className={style.loginButton}>
              <FiLogIn className={style.buttonIcon} />
              Login
            </button>
          </form>

          <div className={style.signupPrompt}>
            Don't have an account?{" "}
            <button 
              onClick={() => navigate("/signup")} 
              className={style.signupLink}
            >
              Sign up
            </button>
          </div>
        </div>

        <div className={style.illustration}>
          <img src={loginSvg} alt="Login Illustration" className={style.loginImage} />
        </div>
      </div>
    </div>

    {showOtpModal && (
      <div className={style.modalOverlay} role="dialog" aria-modal="true">
        <div className={style.modalContent}>
          <div className={style.modalHeader}>
            <h3>Login with OTP</h3>
            <button className={style.modalClose} onClick={closeOtpModal} aria-label="Close">&times;</button>
          </div>

          {otpStep === 1 && (
            <form onSubmit={handleSendOtp} className={style.modalBody}>
              <label className={style.modalLabel}>Registered Email</label>
              <input
                type="email"
                className={style.modalInput}
                placeholder="you@example.com"
                value={otpEmail}
                onChange={(e) => setOtpEmail(e.target.value)}
                required
                disabled={otpLoading}
              />
              {otpError && <div className={style.alertDanger}>{otpError}</div>}
              {otpMessage && <div className={style.alertSuccess}>{otpMessage}</div>}
              <div className={style.modalActions}>
                <button type="button" className={style.btnSecondary} onClick={closeOtpModal} disabled={otpLoading}>Cancel</button>
                <button type="submit" className={style.btnPrimary} disabled={otpLoading}>
                  {otpLoading ? 'Sending...' : 'Send OTP'}
                </button>
              </div>
              <p className={style.helperText}>We'll send an OTP if this email exists.</p>
            </form>
          )}

          {otpStep === 2 && (
            <form onSubmit={handleVerifyOtp} className={style.modalBody}>
              <label className={style.modalLabel}>Enter OTP sent to {otpEmail}</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                className={style.modalInput}
                placeholder="6-digit OTP"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                required
                disabled={otpLoading}
              />
              {otpError && <div className={style.alertDanger}>{otpError}</div>}
              {otpMessage && <div className={style.alertSuccess}>{otpMessage}</div>}
              <div className={style.modalActions}>
                <button type="button" className={style.btnSecondary} onClick={() => setOtpStep(1)} disabled={otpLoading}>Back</button>
                <button type="submit" className={style.btnPrimary} disabled={otpLoading}>
                  {otpLoading ? 'Verifying...' : 'Verify & Login'}
                </button>
              </div>
              <div className={style.helperText}>
                {timer > 0 ? (
                  `OTP expires in ${formatTime(timer)}`
                ) : (
                  "OTP expired."
                )}
              </div>
              <button 
                type="button" 
                className={style.resendButton} 
                onClick={handleResendOtp}
                disabled={timer > 0 || otpLoading}
              >
                Resend OTP
              </button>
            </form>
          )}
        </div>
      </div>
    )}
    </>
  );
};

export default Login;