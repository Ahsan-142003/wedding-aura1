// src/Vendor/VendorAuthentication/Otp.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Otp = () => {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleOtpSubmit = (e) => {
    e.preventDefault();

    if (otp === '123456') {
      alert('OTP verified successfully!');
      // Redirect to vendor dashboard or login success page
      navigate('/vendor/details');
    } else {
      setError('Invalid OTP. Please enter 123456 to continue.');
    }
  };

  return (
    <div style={{
      maxWidth: '400px',
      margin: '80px auto',
      padding: '30px',
      borderRadius: '10px',
      backgroundColor: '#fff',
      boxShadow: '0 0 15px rgba(0,0,0,0.1)'
    }}>
      <h2 className="text-center mb-4">Enter OTP</h2>
      <form onSubmit={handleOtpSubmit}>
        <input
          type="text"
          placeholder="Enter 6-digit OTP"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          maxLength="6"
          className="form-control mb-3"
          required
        />
        {error && <div className="alert alert-danger">{error}</div>}
        <button type="submit" className="btn btn-success w-100">Verify OTP</button>
      </form>
    </div>
  );
};

export default Otp;
