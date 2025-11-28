import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import OtpStyle from './Otp.module.css';

const Otp = () => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [activeInput, setActiveInput] = useState(0);
  const [timer, setTimer] = useState(120);
  const navigate = useNavigate();
  const inputRefs = useRef([]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prevTimer) => {
        if (prevTimer === 1) {
          clearInterval(interval);
          return 0;
        }
        return prevTimer - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [resendLoading]);

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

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

    if (enteredOtp.length !== 6) {
      setError('Please enter complete 6-digit OTP');
      return;
    }

    setLoading(true);
    setError('');

    const email = localStorage.getItem('pendingVendorEmail');
    if (!email) {
      setError('Email not found. Please signup again.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/vendor/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, otp: enteredOtp }),
      });

      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        alert('✅ OTP verified successfully!');

        if (data.token) {
          localStorage.setItem('vendorToken', data.token);
        }

        const vendorPayload = data.vendor || null;
        if (vendorPayload) {
          localStorage.setItem('vendorInfo', JSON.stringify(vendorPayload));
        }

        localStorage.removeItem('pendingVendorEmail');

        const role = vendorPayload?.role;
        const isApproved = vendorPayload?.isApproved;

        if (!isApproved) {
          alert('Your account is still pending approval. Complete your profile or wait for admin review.');
          navigate('/vendor/details');
        } else if (role === 'Wedding Shop') {
          window.location.href = '/wedding/dashboard';
        } else if (role === 'Parlor') {
          window.location.href = '/parlor/dashboard';
        } else {
          navigate('/vendor/details');
        }
      } else {
        setError(data.error || 'Invalid OTP. Please try again.');
        setOtp(['', '', '', '', '', '']);
        setActiveInput(0);
      }
    } catch (err) {
      setLoading(false);
      console.error('OTP Verification Error:', err);
      setError('Server error. Please try again later.');
      setOtp(['', '', '', '', '', '']);
      setActiveInput(0);
    }
  };

  const handleResendOTP = async () => {
    const email = localStorage.getItem('pendingVendorEmail');
    if (!email) {
      alert('Email not found. Please signup again.');
      navigate('/vendor/signup');
      return;
    }

    setResendLoading(true);
    setError('');

    try {
      const res = await fetch('http://localhost:5000/api/vendor/send-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      setResendLoading(false);

      if (res.ok) {
        alert('✅ OTP resent successfully to your email!');
        setOtp(['', '', '', '', '', '']);
        setActiveInput(0);
        setTimer(120);
      } else {
        alert(`❌ Failed to resend OTP: ${data.error || 'Unknown error'}`);
      }
    } catch (err) {
      setResendLoading(false);
      console.error('Resend OTP Error:', err);
      alert('❌ Server error. Please try again later.');
    }
  };

  return (
    <div className={OtpStyle.otpWrapper}>
      <div className={OtpStyle.otpCard}>
        <div className={OtpStyle.otpHeader}>
          <h3 className={OtpStyle.otpTitle}>OTP Verification</h3>
          <p className={OtpStyle.otpSubtitle}>We've sent a 6-digit code to your email</p>
        </div>

        <form onSubmit={handleSubmit} className={OtpStyle.otpForm}>
          <div className={OtpStyle.otpInputWrapper}>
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
                className={`${OtpStyle.otpField} ${error ? OtpStyle.otpFieldError : ''}`}
                autoFocus={index === activeInput}
              />
            ))}
          </div>

          {error && (
            <div className={OtpStyle.otpErrorMessage}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className={OtpStyle.otpSubmitButton}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className={OtpStyle.otpSpinner} />
                Verifying...
              </>
            ) : (
              'Verify OTP'
            )}
          </button>
        </form>
        <div className={OtpStyle.otpTimerSection}>
          <p className={OtpStyle.otpTimerDisplay}>Time remaining: {formatTime(timer)}</p>
        </div>
        <div className={OtpStyle.otpResendSection}>
          <p className={OtpStyle.otpResendPrompt}>Didn't receive code?</p>
          <button 
            className={OtpStyle.otpResendButton} 
            onClick={handleResendOTP}
            disabled={resendLoading || timer > 0}
          >
            {resendLoading ? (
              <>
                <span className={OtpStyle.otpSpinner} />
                Resending...
              </>
            ) : (
              'Resend OTP'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Otp;
