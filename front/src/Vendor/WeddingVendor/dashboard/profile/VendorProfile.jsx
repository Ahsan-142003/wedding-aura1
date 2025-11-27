import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './VendorProfile.module.css';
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
  const [isDarkMode, setIsDarkMode] = useState(false);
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
    const savedTheme = localStorage.getItem('vendorDarkMode');
    if (savedTheme === 'true') {
      setIsDarkMode(true);
      document.body.classList.add('vendorDarkMode');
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
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.body.classList.add('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'true');
    } else {
      document.body.classList.remove('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'false');
    }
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
    <div className={styles.loadingContainer}>
      <div className={styles.loadingSpinner}></div>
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
    <div className={`${styles.vendorProfileContainer} ${isDarkMode ? styles.darkMode : ''}`}>
      <Sidebar />
      
      <div className={styles.mainContent}>
        <TopLayout onThemeToggle={toggleDarkMode} isDarkMode={isDarkMode} />
        {/* Premium Header Section */}
        <div className={styles.premiumHeader}>

          <div className={styles.headerContent}>
            <div className={styles.profileImageSection}>
              <div className={styles.imageContainer}>
                <img
                  src={vendorDetails.profilePicture 
                    ? `http://localhost:5000/uploads/vendorProfiles/${vendorDetails.profilePicture}` 
                    : profileImage}
                  alt="Vendor Profile"
                  className={styles.profileImage}
                />
              </div>
            </div>
            
            <div className={styles.businessInfo}>
              <div className={styles.businessHeader}>
                <h1 className={styles.businessName}>
                  {vendorDetails.shopName || 'Business Name'}
                </h1>
                <div className={styles.businessTags}>
                  <span className={styles.roleBadge}>
                    <MdBusiness /> {vendorDetails.role}
                  </span>
                  <span className={styles.ratingBadge}>
                    <FaStar /> 4.8
                  </span>
                  <button
                    className={styles.themeToggle}
                    onClick={toggleDarkMode}
                    title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                  >
                    {isDarkMode ? <FaSun /> : <FaMoon />}
                  </button>
                </div>
              </div>
              
              <p className={styles.ownerName}>
                <FaUserCircle /> Owner: {vendorDetails.firstName} {vendorDetails.lastName}
              </p>
              
              <div className={styles.contactInfo}>
                <span><FaEnvelope /> {vendorDetails.email}</span>
                <span><FaPhone /> {vendorDetails.phone}</span>
                <span><FaMapMarkerAlt /> {vendorDetails.city}</span>
              </div>
              
              <div className={styles.actionButtons}>
                <button className={styles.editBtn} onClick={handleUpdateClick}>
                  <FaEdit /> Edit Profile
                </button>
                <button className={styles.changePasswordBtn} onClick={openPasswordModal}>
                  <FaKey /> Change Password
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Premium Information Grid */}
        <div className={styles.premiumInfoGrid}>
          {/* Business Details Card */}
          <div className={styles.infoCard}>
            <div className={styles.cardHeader}>
              <div className={styles.cardIconContainer}>
                <FaBuilding />
              </div>
              <h3>Business Information</h3>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.infoRow}>
                <span className={styles.label}><FaStore /> Business Name:</span>
                <span className={styles.value}>{vendorDetails.shopName || 'N/A'}</span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.label}><MdBusiness /> Business Type:</span>
                <span className={styles.value}>{vendorDetails.role || 'N/A'}</span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.label}><FaCity /> City:</span>
                <span className={styles.value}>{vendorDetails.city || 'N/A'}</span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.label}><FaMapMarkerAlt /> Address:</span>
                <span className={styles.value}>{vendorDetails.address || 'N/A'}</span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.label}><FaCalendar /> Joined:</span>
                <span className={styles.value}>{formatDate(vendorDetails.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Owner Details Card */}
          <div className={styles.infoCard}>
            <div className={styles.cardHeader}>
              <div className={styles.cardIconContainer}>
                <FaUserCircle />
              </div>
              <h3>Owner Details</h3>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.infoRow}>
                <span className={styles.label}><FaUserCircle /> Full Name:</span>
                <span className={styles.value}>
                  {vendorDetails.firstName} {vendorDetails.lastName}
                </span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.label}><FaEnvelope /> Email:</span>
                <span className={styles.value}>{vendorDetails.email}</span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.label}><FaPhone /> Phone:</span>
                <span className={styles.value}>{vendorDetails.phone}</span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.label}><FaIdCard /> CNIC:</span>
                <span className={styles.value}>{vendorDetails.cnicNumber || 'N/A'}</span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.label}><FaCalendar /> Date of Birth:</span>
                <span className={styles.value}>{formatDate(vendorDetails.dob)}</span>
              </div>
            </div>
          </div>

          {/* Verification Status Card */}
          <div className={styles.infoCard}>
            <div className={styles.cardHeader}>
              <div className={styles.cardIconContainer}>
                <FaShieldAlt />
              </div>
              <h3>Verification Status</h3>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.statusItem}>
                <div className={styles.statusIcon}>
                  <FaCheckCircle />
                </div>
                <div className={styles.statusContent}>
                  <p className={styles.statusTitle}>Account Verified</p>
                  <p className={styles.statusDesc}>Your vendor account is fully approved and active</p>
                </div>
              </div>
              <div className={styles.statusItem}>
                <div className={styles.statusIcon}>
                  <FaCheckCircle />
                </div>
                <div className={styles.statusContent}>
                  <p className={styles.statusTitle}>Documents Verified</p>
                  <p className={styles.statusDesc}>All business documents have been approved</p>
                </div>
              </div>
              <div className={styles.statusItem}>
                <div className={styles.statusIcon}>
                  <FaCheckCircle />
                </div>
                <div className={styles.statusContent}>
                  <p className={styles.statusTitle}>Payment Verified</p>
                  <p className={styles.statusDesc}>Payment verification completed successfully</p>
                </div>
              </div>
            </div>
          </div>

          {/* Business Description Card */}
          <div className={`${styles.infoCard} ${styles.fullWidth}`}>
            <div className={styles.cardHeader}>
              <div className={styles.cardIconContainer}>
                <FaInfoCircle />
              </div>
              <h3>Business Description</h3>
            </div>
            <div className={styles.cardBody}>
              <p className={styles.description}>
                {vendorDetails.description || 'No description provided yet. Update your profile to add a compelling business description that showcases your unique offerings and attracts more customers.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {showPasswordModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3>Change Password</h3>
              <button type="button" className={styles.modalClose} onClick={closePasswordModal}>
                &times;
              </button>
            </div>
            <p className={styles.modalDescription}>
              Enter your current password, request an OTP, then confirm the new password to keep your account secure.
            </p>
            <form onSubmit={handlePasswordChangeSubmit}>
              <div className={styles.modalField}>
                <label>Current Password</label>
                <input
                  type="password"
                  name="currentPassword"
                  className={styles.modalInput}
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordFieldChange}
                  required
                />
              </div>
              <div className={styles.modalFieldInline}>
                <button
                  type="button"
                  className={styles.otpButton}
                  onClick={handleSendPasswordOtp}
                  disabled={otpSending}
                >
                  {otpSending ? 'Sending OTP...' : 'Send OTP'}
                </button>
              </div>
              <div className={styles.modalField}>
                <label>New Password</label>
                <input
                  type="password"
                  name="newPassword"
                  className={styles.modalInput}
                  value={passwordForm.newPassword}
                  onChange={handlePasswordFieldChange}
                  required
                />
              </div>
              <div className={styles.modalField}>
                <label>Confirm New Password</label>
                <input
                  type="password"
                  name="confirmPassword"
                  className={styles.modalInput}
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordFieldChange}
                  required
                />
              </div>
              <div className={styles.modalField}>
                <label>OTP</label>
                <input
                  type="text"
                  name="otp"
                  className={styles.modalInput}
                  value={passwordForm.otp}
                  onChange={handlePasswordFieldChange}
                  placeholder="Enter 6-digit OTP"
                  maxLength={6}
                  required
                />
              </div>
              {passwordError && <div className={styles.modalError}>{passwordError}</div>}
              {passwordSuccess && <div className={styles.modalSuccess}>{passwordSuccess}</div>}
              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.modalCancel}
                  onClick={closePasswordModal}
                  disabled={passwordLoading || otpSending}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.modalSubmit} disabled={passwordLoading}>
                  {passwordLoading ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorProfile;