import React, { useState, useEffect } from 'react';
import { FiUser, FiMail, FiCalendar, FiLock } from 'react-icons/fi';
import style from './Signup.module.css';
import signupSvg from './images/login.svg';
import logo from './images/logo.png';
import { useNavigate } from 'react-router-dom';

const Signup = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    dob: '',
    gender: '',
    password: '',
    confirmPassword: '',
  });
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
    window.dispatchEvent(new Event('themeChange'));
  }, [darkMode]);

  const toggleTheme = () => setDarkMode(prev => !prev);

  // If already logged in, prevent access to Signup page
  useEffect(() => {
    try {
      const token = localStorage.getItem('token');
      const user = localStorage.getItem('user');
      let expiry = Number(localStorage.getItem('tokenExpiry') || 0);
      let valid = false;
      if (token && user) {
        if (!expiry) {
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
        navigate('/', { replace: true });
      } else if (expiry && Date.now() > expiry) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('tokenExpiry');
      }
    } catch { /* ignore */ }
  }, [navigate]);

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData({ ...formData, [id]: value });
  };

  const handleGenderChange = (gender) => {
    setFormData({ ...formData, gender });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      alert("Passwords don't match");
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.name,
          email: formData.email,
          dob: formData.dob,
          gender: formData.gender,
          password: formData.password
        })
      });

      const data = await response.json();

      if (response.ok) {
        // Persist across tabs and set 2-hour expiry same as server
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        const expiry = Date.now() + 2 * 60 * 60 * 1000;
        localStorage.setItem('tokenExpiry', String(expiry));

        // Schedule auto-logout for current tab
        setTimeout(() => {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          localStorage.removeItem('tokenExpiry');
          window.location.href = '/login';
        }, 2 * 60 * 60 * 1000);

        navigate("/");
      } else {
        alert(data.message || "Signup failed");
      }
    } catch (error) {
      console.error("Signup error:", error);
      alert("Signup failed. Please try again.");
    }
  };

  return (
    <div className={style.container}>
      <button type="button" onClick={toggleTheme} className={style.themeToggle} aria-label="Toggle theme">
        {darkMode ? '🌙' : '☀️'}
      </button>
      <div className={style.wrapper}>
        <div className={style.formContainer}>
          <div className={style.header}>
            <img src={logo} alt="Logo" className={style.logo} />
            <h1>Create Account</h1>
            <p>Begin your journey with us</p>
          </div>

          <form onSubmit={handleSubmit} className={style.form}>
            <div className={style.inputGroup}>
              <label htmlFor="name">
                <FiUser className={style.icon} />
                Full Name
              </label>
              <input
                type="text"
                id="name"
                placeholder="John & Jane"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className={style.inputGroup}>
              <label htmlFor="email">
                <FiMail className={style.icon} />
                Email
              </label>
              <input
                type="email"
                id="email"
                placeholder="couple@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className={style.inputGroup}>
              <label htmlFor="dob">
                <FiCalendar className={style.icon} />
                Date of Birth
              </label>
              <input
                type="date"
                id="dob"
                value={formData.dob}
                onChange={handleChange}
                required
              />
            </div>

            <div className={style.inputGroup}>
              <label>Gender</label>
              <div className={style.genderOptions}>
                <button
                  type="button"
                  className={`${style.genderButton} ${formData.gender === 'male' ? style.active : ''}`}
                  onClick={() => handleGenderChange('male')}
                >
                  Male
                </button>
                <button
                  type="button"
                  className={`${style.genderButton} ${formData.gender === 'female' ? style.active : ''}`}
                  onClick={() => handleGenderChange('female')}
                >
                  Female
                </button>
              </div>
            </div>

            <div className={style.inputGroup}>
              <label htmlFor="password">
                <FiLock className={style.icon} />
                Password
              </label>
              <input
                type="password"
                id="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className={style.inputGroup}>
              <label htmlFor="confirmPassword">
                <FiLock className={style.icon} />
                Confirm Password
              </label>
              <input
                type="password"
                id="confirmPassword"
                placeholder="••••••••"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>

            <div className={style.terms}>
              <input type="checkbox" id="terms" required />
              <label htmlFor="terms">I agree to terms & conditions</label>
            </div>

            <button type="submit" className={style.submitButton}>
              Create Account
            </button>

            <p className={style.loginLink}>
              Already have an account?{' '}
              <button type="button" onClick={() => navigate('/login')}>
                Login
              </button>
            </p>
          </form>
        </div>

        <div className={style.illustration}>
          <img src={signupSvg} alt="Signup illustration" />
        </div>
      </div>
    </div>
  );
};

export default Signup;