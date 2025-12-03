import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import vendorProfileStyle from './VendorProfile.module.css';
import Sidebar from '../../sidebar/Sidebar';
import TopLayout from '../../sidebar/TopLayout';
import profileImage from '../../../../CustomerPage/ParlorSide/assets/images/profile.avif';
import {
  FaEdit,
  FaMapMarkerAlt,
  FaUserCircle,
  FaStore,
  FaCity,
  FaIdCard,
  FaPhone,
  FaEnvelope,
  FaStar,
  FaCalendar,
  FaCheckCircle,
  FaBuilding,
  FaInfoCircle,
  FaAward,
  FaShieldAlt,
  FaKey,
  FaMoon,
  FaSun
} from 'react-icons/fa';
import { MdVerified, MdBusiness } from 'react-icons/md';

const VendorProfile = () => {
  const [vendor, setVendor] = useState(null);
  const [vendorDetails, setVendorDetails] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return localStorage.getItem('vendorDarkMode') === 'true';
    } catch (e) {
      return false;
    }
  });
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    otp: ''
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const storedVendor = localStorage.getItem('vendorInfo');
    if (storedVendor) {
      try {
        const parsedVendor = JSON.parse(storedVendor);
        setVendor(parsedVendor);
        
        // Fetch vendor details
        fetchVendorDetails(parsedVendor.email);
      } catch (err) {
        console.error('Failed to parse vendor from localStorage', err);
        navigate('/vendor/login');
      }
    } else {
      navigate('/vendor/login');
    }

    // Load dark mode preference from localStorage
    try {
      const savedTheme = localStorage.getItem('vendorDarkMode') === 'true';
      if (savedTheme) {
        document.body.classList.add('vendorDarkMode');
      } else {
        document.body.classList.remove('vendorDarkMode');
      }
    } catch (error) {
      console.error('Failed to apply theme:', error);
    }
  }, [navigate]);

  const fetchVendorDetails = async (email) => {
    try {
      const response = await fetch(`http://localhost:5000/api/vendor/details/${email}`);
      if (response.ok) {
        const data = await response.json();
        setVendorDetails(data);
      }
    } catch (error) {
      console.error('Error fetching vendor details:', error);
    }
  };

  const toggleDarkMode = () => {
    setIsDarkMode(prevMode => {
      const newMode = !prevMode;
      try {
        localStorage.setItem('vendorDarkMode', newMode.toString());
        if (newMode) {
          document.body.classList.add('vendorDarkMode');
        } else {
          document.body.classList.remove('vendorDarkMode');
        }
      } catch (error) {
        console.error('Failed to toggle theme:', error);
      }
      return newMode;
    });
  };

  const handleUpdateClick = () => navigate('/vendor/update-profile');

  const getVendorEmail = () => {
    if (vendorDetails?.email) return vendorDetails.email;
    if (vendor?.email) return vendor.email;
    try {
      const stored = JSON.parse(localStorage.getItem('vendorInfo'));
      return stored?.email || '';
    } catch (error) {
      return '';
    }
  };

  const resetPasswordModalState = () => {
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '', otp: '' });
    setPasswordError('');
    setPasswordSuccess('');
  };

  const openPasswordModal = () => {
    resetPasswordModalState();
    setShowPasswordModal(true);
  };

  const closePasswordModal = () => {
    if (passwordLoading || otpSending) return;
    setShowPasswordModal(false);
  };

  const handlePasswordFieldChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
    if (passwordError) setPasswordError('');
    if (passwordSuccess) setPasswordSuccess('');
  };

  const handleSendPasswordOtp = async () => {
    const email = getVendorEmail();
    if (!email) {
      setPasswordError('Vendor email not found. Please re-login.');
      return;
    }
    if (!passwordForm.currentPassword) {
      setPasswordError('Enter your current password first.');
      return;
    }

    setOtpSending(true);
    try {
      const response = await fetch('http://localhost:5000/api/vendor/password/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          currentPassword: passwordForm.currentPassword
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'Failed to send OTP.');
      setPasswordSuccess(data?.message || 'OTP sent to your email.');
      setPasswordError('');
    } catch (err) {
      setPasswordError(err.message || 'Failed to send OTP. Please try again.');
      setPasswordSuccess('');
    } finally {
      setOtpSending(false);
    }
  };

  const handlePasswordChangeSubmit = async (e) => {
    e.preventDefault();
    if (!passwordForm.newPassword || passwordForm.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New password and confirm password do not match.');
      return;
    }
    if (!passwordForm.otp) {
      setPasswordError('Enter the OTP sent to your email.');
      return;
    }

    const email = getVendorEmail();
    if (!email) {
      setPasswordError('Vendor email not found. Please re-login.');
      return;
    }

    setPasswordLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/vendor/password/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          otp: passwordForm.otp,
          newPassword: passwordForm.newPassword
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'Failed to update password.');
      setPasswordSuccess(data?.message || 'Password updated successfully.');
      setPasswordError('');
      setTimeout(() => {
        setShowPasswordModal(false);
        resetPasswordModalState();
      }, 1200);
    } catch (err) {
      setPasswordError(err.message || 'Failed to update password. Please try again.');
      setPasswordSuccess('');
    } finally {
      setPasswordLoading(false);
    }
  };

  if (!vendor || !vendorDetails) return (
    <div className={vendorProfileStyle.loadingContainer}>
      <div className={vendorProfileStyle.loadingSpinner}></div>
      <p>Loading Your Premium Profile...</p>
    </div>
  );

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    return new Date(dateString).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  return (
    <>
    
   
    <div className={`${vendorProfileStyle.vendorProfileContainer} ${isDarkMode ? vendorProfileStyle.darkMode : ''}`}>
      <Sidebar />
      
      <div className={vendorProfileStyle.mainContent}>
        <TopLayout onThemeToggle={toggleDarkMode} isDarkMode={isDarkMode} />
        {/* Premium Header Section */}
        <div className={vendorProfileStyle.premiumHeader}>

          <div className={vendorProfileStyle.headerContent}>
            <div className={vendorProfileStyle.profileImageSection}>
              <div className={vendorProfileStyle.imageContainer}>
                <img
                  src={vendorDetails.profilePicture 
                    ? `http://localhost:5000/uploads/vendorProfiles/${vendorDetails.profilePicture}` 
                    : profileImage}
                  alt="Vendor Profile"
                  className={vendorProfileStyle.profileImage}
                />
              </div>
            </div>
            
            <div className={vendorProfileStyle.businessInfo}>
              <div className={vendorProfileStyle.businessHeader}>
                <h1 className={vendorProfileStyle.businessName}>
                  {vendorDetails.shopName || 'Business Name'}
                </h1>
                <div className={vendorProfileStyle.businessTags}>
                  <span className={vendorProfileStyle.roleBadge}>
                    <MdBusiness /> {vendorDetails.role}
                  </span>
                  <span className={vendorProfileStyle.ratingBadge}>
                    <FaStar /> 4.8
                  </span>
                  
                </div>
              </div>
              
              <p className={vendorProfileStyle.ownerName}>
                <FaUserCircle /> Owner: {vendorDetails.firstName} {vendorDetails.lastName}
              </p>
              
              <div className={vendorProfileStyle.contactInfo}>
                <span><FaEnvelope /> {vendorDetails.email}</span>
                <span><FaPhone /> {vendorDetails.phone}</span>
                <span><FaMapMarkerAlt /> {vendorDetails.city}</span>
              </div>
              
              <div className={vendorProfileStyle.actionButtons}>
                <button className={vendorProfileStyle.editBtn} onClick={handleUpdateClick}>
                  <FaEdit /> Edit Profile
                </button>
                <button className={vendorProfileStyle.changePasswordBtn} onClick={openPasswordModal}>
                  <FaKey /> Change Password
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Premium Information Grid */}
        <div className={vendorProfileStyle.premiumInfoGrid}>
          {/* Business Details Card */}
          <div className={vendorProfileStyle.infoCard}>
            <div className={vendorProfileStyle.cardHeader}>
              <div className={vendorProfileStyle.cardIconContainer}>
                <FaBuilding />
              </div>
              <h3>Business Information</h3>
            </div>
            <div className={vendorProfileStyle.cardBody}>
              <div className={vendorProfileStyle.infoRow}>
                <span className={vendorProfileStyle.label}><FaStore /> Business Name:</span>
                <span className={vendorProfileStyle.value}>{vendorDetails.shopName || 'N/A'}</span>
              </div>
              <div className={vendorProfileStyle.infoRow}>
                <span className={vendorProfileStyle.label}><MdBusiness /> Business Type:</span>
                <span className={vendorProfileStyle.value}>{vendorDetails.role || 'N/A'}</span>
              </div>
              <div className={vendorProfileStyle.infoRow}>
                <span className={vendorProfileStyle.label}><FaCity /> City:</span>
                <span className={vendorProfileStyle.value}>{vendorDetails.city || 'N/A'}</span>
              </div>
              <div className={vendorProfileStyle.infoRow}>
                <span className={vendorProfileStyle.label}><FaMapMarkerAlt /> Address:</span>
                <span className={vendorProfileStyle.value}>{vendorDetails.address || 'N/A'}</span>
              </div>
              <div className={vendorProfileStyle.infoRow}>
                <span className={vendorProfileStyle.label}><FaCalendar /> Joined:</span>
                <span className={vendorProfileStyle.value}>{formatDate(vendorDetails.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Owner Details Card */}
          <div className={vendorProfileStyle.infoCard}>
            <div className={vendorProfileStyle.cardHeader}>
              <div className={vendorProfileStyle.cardIconContainer}>
                <FaUserCircle />
              </div>
              <h3>Owner Details</h3>
            </div>
            <div className={vendorProfileStyle.cardBody}>
              <div className={vendorProfileStyle.infoRow}>
                <span className={vendorProfileStyle.label}><FaUserCircle /> Full Name:</span>
                <span className={vendorProfileStyle.value}>
                  {vendorDetails.firstName} {vendorDetails.lastName}
                </span>
              </div>
              <div className={vendorProfileStyle.infoRow}>
                <span className={vendorProfileStyle.label}><FaEnvelope /> Email:</span>
                <span className={vendorProfileStyle.value}>{vendorDetails.email}</span>
              </div>
              <div className={vendorProfileStyle.infoRow}>
                <span className={vendorProfileStyle.label}><FaPhone /> Phone:</span>
                <span className={vendorProfileStyle.value}>{vendorDetails.phone}</span>
              </div>
              <div className={vendorProfileStyle.infoRow}>
                <span className={vendorProfileStyle.label}><FaIdCard /> CNIC:</span>
                <span className={vendorProfileStyle.value}>{vendorDetails.cnicNumber || 'N/A'}</span>
              </div>
              <div className={vendorProfileStyle.infoRow}>
                <span className={vendorProfileStyle.label}><FaCalendar /> Date of Birth:</span>
                <span className={vendorProfileStyle.value}>{formatDate(vendorDetails.dob)}</span>
              </div>
            </div>
          </div>

          {/* Verification Status Card */}
          <div className={vendorProfileStyle.infoCard}>
            <div className={vendorProfileStyle.cardHeader}>
              <div className={vendorProfileStyle.cardIconContainer}>
                <FaShieldAlt />
              </div>
              <h3>Verification Status</h3>
            </div>
            <div className={vendorProfileStyle.cardBody}>
              <div className={vendorProfileStyle.statusItem}>
                <div className={vendorProfileStyle.statusIcon}>
                  <FaCheckCircle />
                </div>
                <div className={vendorProfileStyle.statusContent}>
                  <p className={vendorProfileStyle.statusTitle}>Account Verified</p>
                  <p className={vendorProfileStyle.statusDesc}>Your vendor account is fully approved and active</p>
                </div>
              </div>
              <div className={vendorProfileStyle.statusItem}>
                <div className={vendorProfileStyle.statusIcon}>
                  <FaCheckCircle />
                </div>
                <div className={vendorProfileStyle.statusContent}>
                  <p className={vendorProfileStyle.statusTitle}>Documents Verified</p>
                  <p className={vendorProfileStyle.statusDesc}>All business documents have been approved</p>
                </div>
              </div>
              <div className={vendorProfileStyle.statusItem}>
                <div className={vendorProfileStyle.statusIcon}>
                  <FaCheckCircle />
                </div>
                <div className={vendorProfileStyle.statusContent}>
                  <p className={vendorProfileStyle.statusTitle}>Payment Verified</p>
                  <p className={vendorProfileStyle.statusDesc}>Payment verification completed successfully</p>
                </div>
              </div>
            </div>
          </div>

          {/* Business Description Card */}
          <div className={`${vendorProfileStyle.infoCard} ${vendorProfileStyle.fullWidth}`}>
            <div className={vendorProfileStyle.cardHeader}>
              <div className={vendorProfileStyle.cardIconContainer}>
                <FaInfoCircle />
              </div>
              <h3>Business Description</h3>
            </div>
            <div className={vendorProfileStyle.cardBody}>
              <p className={vendorProfileStyle.description}>
                {vendorDetails.description || 'No description provided yet. Update your profile to add a compelling business description that showcases your unique offerings and attracts more customers.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {showPasswordModal && (
        <div className={vendorProfileStyle.modalOverlay}>
          <div className={vendorProfileStyle.modalContent}>
            <div className={vendorProfileStyle.modalHeader}>
              <h3>Change Password</h3>
              <button type="button" className={vendorProfileStyle.modalClose} onClick={closePasswordModal}>
                &times;
              </button>
            </div>
            <p className={vendorProfileStyle.modalDescription}>
              Enter your current password, request an OTP, then confirm the new password to keep your account secure.
            </p>
            <form onSubmit={handlePasswordChangeSubmit}>
              <div className={vendorProfileStyle.modalField}>
                <label>Current Password</label>
                <input
                  type="password"
                  name="currentPassword"
                  className={vendorProfileStyle.modalInput}
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordFieldChange}
                  required
                />
              </div>
              <div className={vendorProfileStyle.modalFieldInline}>
                <button
                  type="button"
                  className={vendorProfileStyle.otpButton}
                  onClick={handleSendPasswordOtp}
                  disabled={otpSending}
                >
                  {otpSending ? 'Sending OTP...' : 'Send OTP'}
                </button>
              </div>
              <div className={vendorProfileStyle.modalField}>
                <label>New Password</label>
                <input
                  type="password"
                  name="newPassword"
                  className={vendorProfileStyle.modalInput}
                  value={passwordForm.newPassword}
                  onChange={handlePasswordFieldChange}
                  required
                />
              </div>
              <div className={vendorProfileStyle.modalField}>
                <label>Confirm New Password</label>
                <input
                  type="password"
                  name="confirmPassword"
                  className={vendorProfileStyle.modalInput}
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordFieldChange}
                  required
                />
              </div>
              <div className={vendorProfileStyle.modalField}>
                <label>OTP</label>
                <input
                  type="text"
                  name="otp"
                  className={vendorProfileStyle.modalInput}
                  value={passwordForm.otp}
                  onChange={handlePasswordFieldChange}
                  placeholder="Enter 6-digit OTP"
                  maxLength={6}
                  required
                />
              </div>
              {passwordError && <div className={vendorProfileStyle.modalError}>{passwordError}</div>}
              {passwordSuccess && <div className={vendorProfileStyle.modalSuccess}>{passwordSuccess}</div>}
              <div className={vendorProfileStyle.modalActions}>
                <button
                  type="button"
                  className={vendorProfileStyle.modalCancel}
                  onClick={closePasswordModal}
                  disabled={passwordLoading || otpSending}
                >
                  Cancel
                </button>
                <button type="submit" className={vendorProfileStyle.modalSubmit} disabled={passwordLoading}>
                  {passwordLoading ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
     </>
  );
};

export default VendorProfile;