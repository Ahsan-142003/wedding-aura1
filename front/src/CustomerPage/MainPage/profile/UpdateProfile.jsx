import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiUpload, FiEdit, FiCalendar, FiUser, FiMapPin, FiMail, FiPhone, FiHash, FiMap, FiX, FiShield, FiKey } from 'react-icons/fi';
import { Navbar as MainNavbar } from '../Navbar';
import styles from './UpdateProfile.module.css';
import profileImage from '../../ParlorSide/assets/images/profile.avif';

const UpdateProfile = () => {
  
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    dob: '',
    gender: '',
    email: '',
    phone: '',
    alternatePhone: '',
    city: '',
    postalCode: '',
    address: '',
    profileImage: null,
    previewImage: ''
  });

  const navigate = useNavigate();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '', otp: '' });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [otpSending, setOtpSending] = useState(false);

  useEffect(() => {
    const loadUser = () => {
      try {
  const userData = localStorage.getItem('user');
        if (userData) {
          const parsedUser = JSON.parse(userData);
          setUser(parsedUser);
          setForm((prev) => ({
            ...prev,
            ...parsedUser,
            email: parsedUser.email || '',
            previewImage: parsedUser.profileImage || '',
            profileImage: null
          }));
        }
      } catch (error) {
        console.error('Error loading user:', error);
      }
    };
    loadUser();
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setForm({
        ...form,
        profileImage: file,
        previewImage: URL.createObjectURL(file)
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;

    const formData = new FormData();
    formData.append('fullName', form.fullName);
    formData.append('dob', form.dob);
    formData.append('gender', form.gender);
    formData.append('phone', form.phone || '');
    formData.append('alternatePhone', form.alternatePhone || '');
    formData.append('city', form.city || '');
    formData.append('postalCode', form.postalCode || '');
    formData.append('address', form.address);
    formData.append('email', user.email);
    if (form.profileImage) {
      formData.append('profileImage', form.profileImage);
    }

    try {
      const res = await fetch('http://localhost:5000/api/auth/update', {
        method: 'PUT',
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
  localStorage.setItem('user', JSON.stringify(data.updatedUser));
        navigate('/profile');
      } else {
        alert(data.message || 'Error updating profile');
      }
    } catch (err) {
      console.error('Error:', err);
      alert('Failed to update profile');
    }
  };

  const openPasswordModal = () => {
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '', otp: '' });
    setPasswordError('');
    setPasswordSuccess('');
    setShowPasswordModal(true);
  };

  const closePasswordModal = () => {
    if (passwordLoading || otpSending) return;
    setShowPasswordModal(false);
  };

  const handlePasswordFieldChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm(prev => ({ ...prev, [name]: value }));
    if (passwordError) setPasswordError('');
    if (passwordSuccess) setPasswordSuccess('');
  };

  const handleSendPasswordOtp = async () => {
    if (!user?.email) {
      setPasswordError('Email not found, re-login required.');
      return;
    }
    if (!passwordForm.currentPassword) {
      setPasswordError('Enter current password first.');
      return;
    }
    setOtpSending(true);
    try {
      const res = await fetch('http://localhost:5000/api/auth/password/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, currentPassword: passwordForm.currentPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      setPasswordSuccess(data.message || 'OTP sent to your email');
      setPasswordError('');
    } catch (err) {
      setPasswordError(err.message);
      setPasswordSuccess('');
    } finally {
      setOtpSending(false);
    }
  };

  const handlePasswordChangeSubmit = async (e) => {
    e.preventDefault();
    if (!passwordForm.newPassword || passwordForm.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }
    if (!passwordForm.otp) {
      setPasswordError('Enter the OTP.');
      return;
    }
    if (!user?.email) {
      setPasswordError('Email not found, re-login required.');
      return;
    }
    setPasswordLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/auth/password/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, otp: passwordForm.otp, newPassword: passwordForm.newPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update password');
      setPasswordSuccess(data.message || 'Password updated successfully');
      setPasswordError('');
      setTimeout(() => { setShowPasswordModal(false); }, 1200);
    } catch (err) {
      setPasswordError(err.message);
      setPasswordSuccess('');
    } finally {
      setPasswordLoading(false);
    }
  };

  if (!user) return <div className={styles.loading}>Loading...</div>;

  return (
    <>
  <MainNavbar />
      <div className={styles.updateProfileContainer}>
        <div className={styles.updateProfileContent}>
          <button className={styles.backButton} onClick={() => navigate(-1)}>
            <FiArrowLeft /> Back to Profile
          </button>

          <div className={styles.updateProfileCard}>
            <h2>Update Profile Information</h2>
            
            <div className={styles.avatarUploadSection}>
              <div className={styles.avatarPreview}>
                <img 
                  src={
                    form.previewImage || 
                    (user.UserImage ? `http://localhost:5000${user.UserImage}` : profileImage)
                  }
                  alt="Profile Preview"
                />
                <label className={styles.uploadLabel}>
                  <FiUpload />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className={styles.hiddenInput}
                  />
                </label>
              </div>
              <div className={styles.avatarActions}>
                <button
                  type="button"
                  className={styles.changePasswordButton}
                  onClick={openPasswordModal}
                  aria-haspopup="dialog"
                  aria-controls="password-change-modal"
                >
                  <FiKey /> Change Password
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className={styles.formGrid}>
                <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                  <label>
                    <FiMail className={styles.inputIcon} /> Email
                    <span className={styles.lockedBadge}>Account Locked</span>
                  </label>
                  <div className={styles.readOnlyField}>
                    <span>{user.email}</span>
                    <span className={styles.fieldNote}>Used for login & OTP</span>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label><FiUser className={styles.inputIcon} /> Full Name</label>
                  <input
                    type="text"
                    name="fullName"
                    value={form.fullName}
                    onChange={(e) => setForm({...form, fullName: e.target.value})}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label><FiCalendar className={styles.inputIcon} /> Date of Birth</label>
                  <input
                    type="date"
                    name="dob"
                    value={form.dob}
                    onChange={(e) => setForm({...form, dob: e.target.value})}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label><FiUser className={styles.inputIcon} /> Gender</label>
                  <select
                    name="gender"
                    value={form.gender}
                    onChange={(e) => setForm({...form, gender: e.target.value})}
                  >
                    <option value="">Select Gender</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                    <option value="prefer-not-to-say">Prefer not to say</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label><FiPhone className={styles.inputIcon} /> Phone</label>
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone || ''}
                    onChange={(e) => setForm({...form, phone: e.target.value})}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label><FiPhone className={styles.inputIcon} /> Alternate Phone</label>
                  <input
                    type="tel"
                    name="alternatePhone"
                    value={form.alternatePhone || ''}
                    onChange={(e) => setForm({...form, alternatePhone: e.target.value})}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label><FiMap className={styles.inputIcon} /> City</label>
                  <input
                    type="text"
                    name="city"
                    value={form.city || ''}
                    onChange={(e) => setForm({...form, city: e.target.value})}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label><FiHash className={styles.inputIcon} /> Postal Code</label>
                  <input
                    type="text"
                    name="postalCode"
                    value={form.postalCode || ''}
                    onChange={(e) => setForm({...form, postalCode: e.target.value})}
                  />
                </div>

                <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                  <label><FiMapPin className={styles.inputIcon} /> Address</label>
                  <textarea
                    name="address"
                    value={form.address}
                    onChange={(e) => setForm({...form, address: e.target.value})}
                    rows="3"
                  />
                </div>
              </div>

              <div className={styles.formActions}>
                <button type="submit" className={styles.btnPrimary}>
                  <FiEdit /> Save Changes
                </button>
              </div>
            </form>
            {showPasswordModal && (
              <div className={styles.passwordModalOverlay} role="dialog" aria-modal="true" id="password-change-modal">
                <div className={styles.passwordModal}>
                  <div className={styles.modalHeader}>
                    <h3><FiShield /> Secure Password Update</h3>
                    <button
                      type="button"
                      className={styles.closeBtn}
                      onClick={closePasswordModal}
                      aria-label="Close password change modal"
                      disabled={passwordLoading || otpSending}
                    >
                      <FiX />
                    </button>
                  </div>
                  <form onSubmit={handlePasswordChangeSubmit} className={styles.modalBody}>
                    <div className={styles.inputGroup}>
                      <label htmlFor="currentPassword">Current Password</label>
                      <input
                        id="currentPassword"
                        name="currentPassword"
                        type="password"
                        value={passwordForm.currentPassword}
                        onChange={handlePasswordFieldChange}
                        placeholder="Enter current password"
                        required
                      />
                    </div>

                    <div className={styles.inputGroup}>
                      <label htmlFor="newPassword">New Password</label>
                      <input
                        id="newPassword"
                        name="newPassword"
                        type="password"
                        value={passwordForm.newPassword}
                        onChange={handlePasswordFieldChange}
                        placeholder="Minimum 6 characters"
                        required
                      />
                    </div>

                    <div className={styles.inputGroup}>
                      <label htmlFor="confirmPassword">Confirm New Password</label>
                      <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type="password"
                        value={passwordForm.confirmPassword}
                        onChange={handlePasswordFieldChange}
                        placeholder="Re-enter new password"
                        required
                      />
                    </div>

                    <div className={styles.otpRow}>
                      <div className={styles.emailLock}>
                        <label>OTP will be sent to</label>
                        <div className={styles.readOnlyField}>{user.email}</div>
                      </div>
                      <button
                        type="button"
                        className={styles.otpButton}
                        onClick={handleSendPasswordOtp}
                        disabled={otpSending || !passwordForm.currentPassword}
                      >
                        {otpSending ? 'Sending...' : 'Send OTP'}
                      </button>
                    </div>

                    <div className={`${styles.inputGroup} ${styles.otpInputGroup}`}>
                      <label htmlFor="otp">Enter OTP</label>
                      <input
                        id="otp"
                        name="otp"
                        type="text"
                        value={passwordForm.otp}
                        onChange={handlePasswordFieldChange}
                        placeholder="Enter 6-digit OTP"
                        required
                      />
                    </div>

                    {passwordError && <div className={styles.errorMessage}>{passwordError}</div>}
                    {passwordSuccess && <div className={styles.successMessage}>{passwordSuccess}</div>}

                    <button
                      type="submit"
                      className={styles.submitButton}
                      disabled={passwordLoading || otpSending}
                    >
                      {passwordLoading ? 'Updating...' : 'Update Password'}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
export default UpdateProfile;

// Removed placeholder export; modal rendered inline.
