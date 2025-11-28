import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './VendorSignup.module.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';

import logo from './images/logo.png';

const Signup = () => {
  const navigate = useNavigate();
  const [passwordStrength, setPasswordStrength] = useState({ percentage: 0, label: 'Password strength' });
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState('');
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      // Prefer the vendor-specific key but fall back to legacy 'theme'
      const vendor = localStorage.getItem('vendorDarkMode');
      if (vendor !== null) return vendor === 'true';
      return localStorage.getItem('theme') === 'dark';
    }
    return false;
  });

  useEffect(() => {
    const body = document.body;
    if (darkMode) {
      body.classList.add('darkMode');
      body.classList.add('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'true');
      localStorage.setItem('theme', 'dark');
    } else {
      body.classList.remove('darkMode');
      body.classList.remove('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'false');
      localStorage.setItem('theme', 'light');
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('vendorThemeChange'));
    }
  }, [darkMode]);

  const toggleTheme = () => setDarkMode(prev => !prev);


  // No flag or intl-tel-input needed


  const evaluatePassword = (value) => {
    let strength = 0;
    if (value.length > 7) strength += 1;
    if (value.length > 10) strength += 1;
    if (/[A-Z]/.test(value)) strength += 1;
    if (/[0-9]/.test(value)) strength += 1;
    if (/[^A-Za-z0-9]/.test(value)) strength += 1;

    const percentage = Math.min(100, (strength / 5) * 100);
    const label = percentage < 30 ? 'Weak' : percentage < 70 ? 'Moderate' : 'Strong';
    return { percentage, label };
  };

  const handlePasswordChange = (e) => {
    setPasswordStrength(evaluatePassword(e.target.value));
  };

  const handleSubmit = async (e) => {
  e.preventDefault();

  const firstName = document.querySelector('#firstName').value.trim();
  const lastName = document.querySelector('#lastName').value.trim();
  const email = document.querySelector('#email').value.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email)) {
    alert('❌ Please enter a valid email address (e.g., example@example.com).');
    return;
  }
  const phone = document.querySelector('#phone').value.trim();
  if (!/^0\d{10}$/.test(phone)) {
    alert('❌ Phone number must start with 0 and be exactly 11 digits.');
    return;
  }

  const password = document.querySelector('#password').value;
  const confirmPassword = document.querySelector('#confirmPassword').value;

  if (password !== confirmPassword) {
    alert('Passwords do not match!');
    return;
  }

  setLoading(true);

  try {
    const res = await fetch('http://localhost:5000/api/vendor/signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        firstName,
        lastName,
        email,
        phone,
        password,
        role,
      }),
    });

    const data = await res.json();

    if (res.status === 201) {
      // Account created successfully, now send OTP
      try {
        const otpRes = await fetch('http://localhost:5000/api/vendor/send-otp', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email }),
        });

        const otpData = await otpRes.json();
        setLoading(false);

        if (otpRes.ok) {
          alert('✅ Account created successfully! OTP has been sent to your email.');
          // Store email in localStorage for OTP verification
          localStorage.setItem('pendingVendorEmail', email);
          navigate('/vendor/VendorAuthentication/Otp');  // redirecting to Otp
        } else {
          alert(`✅ Account created but failed to send OTP: ${otpData.error || 'Unknown error'}`);
          navigate('/vendor/login');
        }
      } catch (otpErr) {
        setLoading(false);
        console.error('OTP Error:', otpErr);
        alert('✅ Account created but failed to send OTP. Please login to continue.');
        navigate('/vendor/login');
      }
    } else {
      setLoading(false);
      alert(`❌ ${data.message}`);
    }
  } catch (err) {
    console.error(err);
    setLoading(false);
    alert('❌ Server error. Please try again later.');
  }
};


  return (
    <div className={styles.authCard}>
      <button type="button" onClick={toggleTheme} className={styles.themeToggle} aria-label="Toggle theme">
        {darkMode ? '🌙' : '☀️'}
      </button>
      <div className={styles.authFormContainer}>
        <h1 className={styles.authTitle}>Create Account</h1>
        <p className={styles.authSubtitle}>Join our premium community today</p>

        <form onSubmit={handleSubmit}>
          <div className="row">
            <div className="col-md-6 mb-3">
              <div className="form-floating">
                <input type="text" className="form-control" id="firstName" placeholder=" " required />
                <label htmlFor="firstName"><i className="fas fa-user me-2"></i>First Name</label>
              </div>
            </div>
            <div className="col-md-6 mb-3">
              <div className="form-floating">
                <input type="text" className="form-control" id="lastName" placeholder=" " required />
                <label htmlFor="lastName"><i className="fas fa-user me-2"></i>Last Name</label>
              </div>
            </div>
          </div>

          <div className="mb-3">
            <div className="form-floating">
              <input type="email" className="form-control" id="email" placeholder=" " required />
              <label htmlFor="email"><i className="fas fa-envelope me-2"></i>Email address</label>
            </div>
          </div>

          <div className="mb-3">
            <div className="form-floating">
              <input type="text" className="form-control" id="phone" placeholder=" " required maxLength={11} pattern="0[0-9]{10}" />
              <label htmlFor="phone"><i className="fas fa-phone me-2"></i>Phone Number</label>
            </div>
          </div>

          <div className="mb-3">
  <label htmlFor="role" className="form-label">
    <i className="fas fa-briefcase me-2"></i>Register As
  </label>
  <select
    id="role"
    className="form-select"
    required
    value={role}
    onChange={(e) => setRole(e.target.value)}
  >
    <option value="" disabled>Select your role</option>
    <option value="Parlor">Parlor</option>
    <option value="Wedding Shop">Wedding Shop</option>
  </select>
</div>


          <div className="mb-3">
            <div className="form-floating">
              <input type="password" className="form-control" id="password" placeholder=" " required onChange={handlePasswordChange} />
              <label htmlFor="password"><i className="fas fa-lock me-2"></i>Password</label>
            </div>
            <div className="password-strength mt-2">
              <div className="progress">
                <div
                  className={`progress-bar ${passwordStrength.percentage < 30 ? 'bg-danger' : passwordStrength.percentage < 70 ? 'bg-warning' : 'bg-success'}`}
                  role="progressbar"
                  style={{ width: `${passwordStrength.percentage}%` }}
                ></div>
              </div>
              <small className="text-muted">{passwordStrength.label}</small>
            </div>
          </div>

          <div className="mb-4">
            <div className="form-floating">
              <input type="password" className="form-control" id="confirmPassword" placeholder=" " required />
              <label htmlFor="confirmPassword"><i className="fas fa-lock me-2"></i>Confirm Password</label>
            </div>
          </div>

          <div className="form-check mb-4">
            <input className="form-check-input" type="checkbox" id="terms" required />
            <label className="form-check-label" htmlFor="terms">
              I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-decoration-none">Terms and Privacy Policy</a>
            </label>
          </div>

          <button type="submit" className="btn btn-primary w-100 mb-3" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" />
                Creating...
              </>
            ) : (
              <>
                <i className="fas fa-user-plus me-2"></i> Create Account
              </>
            )}
          </button>

          <div className="text-center">
            <p>Already have an account? <a href="/vendor/login" className="text-decoration-none">Login</a></p>
          </div>
        </form>
      </div>

      <div className={styles.authIllustration}>
        <div className={`${styles.bubble} ${styles.bubble1}`}></div>
        <div className={`${styles.bubble} ${styles.bubble2}`}></div>
        <div className={`${styles.bubble} ${styles.bubble3}`}></div>
        <div className="text-white text-center px-4" style={{position: 'relative'}}>
          <div className={styles.logoBubble}></div>
          <img
            src={logo}
            alt="Wedding Aura Logo"
            className={styles.logo}
            style={{position: 'relative', zIndex: 2}}
          />
          <h2 className="mb-3">Welcome to Our Community</h2>
          <p>Join thousands of happy users enjoying our premium services</p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
