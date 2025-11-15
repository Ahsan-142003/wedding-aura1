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


  
  return (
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
              <button type="button" className={style.forgotPassword}>
                Forgot password?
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
  );
};

export default Login;