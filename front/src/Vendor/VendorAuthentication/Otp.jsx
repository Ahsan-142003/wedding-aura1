import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';

const Otp = () => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [activeInput, setActiveInput] = useState(0);
  const navigate = useNavigate();
  const inputRefs = useRef([]);

  const handleChange = (e, index) => {
    const value = e.target.value;
    
    if (/^[0-9]$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);
      
      // Move to next input
      if (index < 5) {
        setActiveInput(index + 1);
      }
    } else if (value === '') {
      // Handle backspace
      const newOtp = [...otp];
      newOtp[index] = '';
      setOtp(newOtp);
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      setActiveInput(index - 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text/plain').slice(0, 6);
    if (/^[0-9]{6}$/.test(pasteData)) {
      const newOtp = pasteData.split('');
      setOtp(newOtp);
      setActiveInput(5); // Focus last input
    }
  };

  useEffect(() => {
    if (inputRefs.current[activeInput]) {
      inputRefs.current[activeInput].focus();
    }
  }, [activeInput]);


  const handleSubmit = async (e) => {
    e.preventDefault();
    const enteredOtp = otp.join('');

    if (enteredOtp === '123456') {
      alert('OTP verified successfully!');
      // Get email from localStorage
      const email = localStorage.getItem('pendingVendorEmail');
      if (email) {
        try {
          const res = await fetch(`http://localhost:5000/api/vendor/details/${email}`);
          const data = await res.json();
          if (res.ok && data.vendorDetails) {
            localStorage.setItem('vendorInfo', JSON.stringify(data.vendorDetails));
          } else {
            // fallback: fetch basic vendor info by email if details not present
            const res2 = await fetch(`http://localhost:5000/api/vendor/email/${email}`);
            const data2 = await res2.json();
            if (res2.ok && data2.vendor) {
              localStorage.setItem('vendorInfo', JSON.stringify(data2.vendor));
            }
          }
        } catch (err) {
          // ignore fetch error, let page handle missing info
        }
      }
      // Remove pending email from localStorage
      localStorage.removeItem('pendingVendorEmail');
      navigate('/vendor/details');
    } else {
      setError('Invalid OTP. Please enter 123456 to continue.');
      setOtp(['', '', '', '', '', '']);
      setActiveInput(0);
    }
  };

  return (
    <div className="container">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-5">
          <div className="card shadow-lg border-0" style={{ borderRadius: '15px', marginTop: '100px' }}>
            <div className="card-body p-5">
              <div className="text-center mb-4">
                <h3 className="fw-bold">OTP Verification</h3>
                <p className="text-muted">We've sent a 6-digit code to your phone</p>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="d-flex justify-content-between mb-4">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength="1"
                      value={digit}
                      onChange={(e) => handleChange(e, index)}
                      onKeyDown={(e) => handleKeyDown(e, index)}
                      onPaste={handlePaste}
                      ref={(el) => (inputRefs.current[index] = el)}
                      className="form-control text-center mx-1"
                      style={{
                        width: '50px',
                        height: '60px',
                        fontSize: '24px',
                        fontWeight: 'bold',
                        borderRadius: '10px',
                        border: error ? '1px solid #dc3545' : '1px solid #ced4da'
                      }}
                      autoFocus={index === activeInput}
                    />
                  ))}
                </div>

                {error && (
                  <div className="alert alert-danger text-center py-2">
                    <i className="fas fa-exclamation-circle me-2"></i>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-primary w-100 py-3 fw-bold"
                  style={{ borderRadius: '10px' }}
                >
                  Verify OTP
                </button>
              </form>

              <div className="text-center mt-4">
                <p className="text-muted mb-2">Didn't receive code?</p>
                <button className="btn btn-link text-decoration-none">
                  Resend OTP
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Otp;