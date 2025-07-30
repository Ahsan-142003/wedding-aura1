import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './VendorSignup.module.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import 'intl-tel-input/build/css/intlTelInput.css';
import intlTelInput from 'intl-tel-input';

import logo from './images/logo.png';

const Signup = () => {
  const navigate = useNavigate();
  const [passwordStrength, setPasswordStrength] = useState({ percentage: 0, label: 'Password strength' });
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState('');


  useEffect(() => {
  const input = document.querySelector('#phone');
  if (input) {
    intlTelInput(input, {
      utilsScript: 'https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/17.0.8/js/utils.js',
      initialCountry: 'pk',
      onlyCountries: ['pk'], // ✅ Restrict to Pakistan only
      separateDialCode: true,
      customPlaceholder: () => '',
      dropdownContainer: document.body,
    });
  }
}, []);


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
  const phoneDigitsOnly = phone.replace(/\D/g, ''); // Remove non-digit characters

  if (!/^\d{11}$/.test(phoneDigitsOnly)) {
    alert('❌ Phone number must be exactly 11 digits.');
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
    setLoading(false);

    if (res.status === 201) {
      alert('✅ Account created successfully!');
      navigate('/vendor/VendorAuthentication/Otp');  // redirecting to Otp
    } else {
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
      <div className={styles.authFormContainer}>
        <h1 className={styles.authTitle}>Create Account</h1>
        <p className={styles.authSubtitle}>Join our premium community today</p>

        <form onSubmit={handleSubmit}>
          <div className="row">
            <div className="col-md-6 mb-3">
              <div className="form-floating">
                <input type="text" className="form-control" id="firstName" placeholder="John" required />
                <label htmlFor="firstName"><i className="fas fa-user me-2"></i>First Name</label>
              </div>
            </div>
            <div className="col-md-6 mb-3">
              <div className="form-floating">
                <input type="text" className="form-control" id="lastName" placeholder="Doe" required />
                <label htmlFor="lastName"><i className="fas fa-user me-2"></i>Last Name</label>
              </div>
            </div>
          </div>

          <div className="mb-3">
            <div className="form-floating">
              <input type="email" className="form-control" id="email" placeholder="name@example.com" required />
              <label htmlFor="email"><i className="fas fa-envelope me-2"></i>Email address</label>
            </div>
          </div>

          <div className="mb-3">
            <div className="form-floating">
              <input type="tel" className="form-control" id="phone" placeholder="Phone Number" style={{ paddingLeft: '85px' }} />
              <label htmlFor="phone"></label>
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
              <input type="password" className="form-control" id="password" placeholder="Password" required onChange={handlePasswordChange} />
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
              <input type="password" className="form-control" id="confirmPassword" placeholder="Confirm Password" required />
              <label htmlFor="confirmPassword"><i className="fas fa-lock me-2"></i>Confirm Password</label>
            </div>
          </div>

          <div className="form-check mb-4">
            <input className="form-check-input" type="checkbox" id="terms" required />
            <label className="form-check-label" htmlFor="terms">
              I agree to the <a href="#" className="text-decoration-none">Terms</a> and <a href="#" className="text-decoration-none">Privacy Policy</a>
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
        <div className="text-white text-center px-4">
          <img
  src={logo}
  alt="Wedding Aura Logo"
  className={styles.logo}
/>
          <h2 className="mb-3">Welcome to Our Community</h2>
          <p>Join thousands of happy users enjoying our premium services</p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
