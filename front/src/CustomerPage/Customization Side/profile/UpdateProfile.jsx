import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiUpload, FiEdit, FiCalendar, FiUser, FiMapPin, FiMail, FiPhone, FiHash, FiMap } from 'react-icons/fi';
import { Navbar as MainNavbar } from '../../MainPage/Navbar';
import styles from './UpdateProfile.module.css';
import profileImage from '../../ParlorSide/assets/images/profile.avif';

export const UpdateProfile = () => {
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
            </div>

            <form onSubmit={handleSubmit}>
              <div className={styles.formGrid}>
                <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                  <label><FiMail className={styles.inputIcon} /> Email</label>
                  <input
                    type="email"
                    name="email"
                    value={user.email}
                    disabled
                  />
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
          </div>
        </div>
      </div>
    </>
  );
};