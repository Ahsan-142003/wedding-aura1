import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './ParlorVendorUpdateProfile.module.css';
import Sidebar from '../../sidebar/Sidebar';
import TopLayout from '../../sidebar/TopLayout';
import profileImage from '../../../../CustomerPage/ParlorSide/assets/images/profile.avif';
import {
  FaSave,
  FaTimes,
  FaUserCircle,
  FaBirthdayCake,
  FaVenusMars,
  FaStore,
  FaCity,
  FaMapMarkerAlt,
  FaPhone,
  FaImage
} from 'react-icons/fa';

const ParlorVendorUpdateProfile = () => {
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('vendorDarkMode') === 'true');
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: '',
    dob: '',
    gender: '',
    shopName: '',
    address: '',
    city: '',
    description: '',
    profilePicture: null
  });

  const [previewImage, setPreviewImage] = useState('');
  const [existingImage, setExistingImage] = useState('');

  useEffect(() => {
    const storedVendor = localStorage.getItem('vendorInfo');
    if (storedVendor) {
      try {
        const parsedVendor = JSON.parse(storedVendor);
        setVendor(parsedVendor);
        fetchVendorDetails(parsedVendor.email);
      } catch (err) {
        console.error('Failed to parse vendor from localStorage', err);
        navigate('/vendor/login');
      }
    } else {
      navigate('/vendor/login');
    }
    // Force-enable vendor dark theme for this page and persist preference
    if (localStorage.getItem('vendorDarkMode') !== 'true') {
      localStorage.setItem('vendorDarkMode', 'true');
    }
    document.body.classList.add('vendorDarkMode');
    setIsDarkMode(true);
  }, [navigate]);

  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'true');
    } else {
      document.body.classList.remove('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'false');
    }
  }, [isDarkMode]);

  const fetchVendorDetails = async (email) => {
    try {
      const response = await fetch(`http://localhost:5000/api/vendor/details/${email}`);
      if (response.ok) {
        const data = await response.json();
        
        // Set form data from fetched details
        setFormData({
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          email: data.email || '',
          phone: data.phone || '',
          role: data.role || '',
          dob: data.dob ? data.dob.split('T')[0] : '',
          gender: data.gender || '',
          shopName: data.shopName || '',
          address: data.address || '',
          city: data.city || '',
          description: data.description || '',
          profilePicture: null
        });

        if (data.profilePicture) {
          setExistingImage(`http://localhost:5000/uploads/vendorProfiles/${data.profilePicture}`);
        }
      }
    } catch (error) {
      console.error('Error fetching vendor details:', error);
      setMessage({ type: 'error', text: 'Failed to load profile data' });
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setMessage({ type: 'error', text: 'Please select an image file' });
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setMessage({ type: 'error', text: 'Image size should be less than 5MB' });
        return;
      }

      setFormData(prev => ({
        ...prev,
        profilePicture: file
      }));

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const submitData = new FormData();
      
      // Append all form fields
      Object.keys(formData).forEach(key => {
        if (key === 'profilePicture' && formData[key]) {
          submitData.append('profilePicture', formData[key]);
        } else if (key !== 'profilePicture') {
          submitData.append(key, formData[key]);
        }
      });

      submitData.append('draft', 'false');

      const response = await fetch('http://localhost:5000/api/vendor/details/upload', {
        method: 'POST',
        body: submitData
      });

      const result = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: 'Profile updated successfully!' });
        
        // Update localStorage
        const updatedVendor = {
          ...vendor,
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          role: formData.role
        };
        localStorage.setItem('vendorInfo', JSON.stringify(updatedVendor));
        
        // Redirect after 2 seconds
        setTimeout(() => {
          navigate('/vendor/profile');
        }, 2000);
      } else {
        setMessage({ type: 'error', text: result.error || 'Failed to update profile' });
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      setMessage({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/vendor/profile');
  };

  if (!vendor) return <div className={styles.loading}>Loading...</div>;

  const toggleDarkMode = () => setIsDarkMode(prev => !prev);

  return (
    <div className={styles.updateProfileContainer}>
      <Sidebar />
      
      <div className={styles.updateProfileContent}>
        <TopLayout onThemeToggle={toggleDarkMode} isDarkMode={isDarkMode} />

        {message.text && (
          <div className={`${styles.message} ${styles[message.type]}`}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Profile Picture Section */}
          <div className={styles.imageSection}>
            <div className={styles.imagePreviewWrapper}>
              <img
                src={previewImage || existingImage || profileImage}
                alt="Profile Preview"
                className={styles.imagePreview}
              />
            </div>
            <div className={styles.imageUploadInfo}>
              <label htmlFor="profilePicture" className={styles.imageUploadBtn}>
                <FaImage /> Choose Profile Picture
              </label>
              <input
                type="file"
                id="profilePicture"
                name="profilePicture"
                accept="image/*"
                onChange={handleImageChange}
                className={styles.fileInput}
              />
              <p className={styles.imageHint}>Max size: 5MB. Formats: JPG, PNG, AVIF</p>
            </div>
          </div>

          {/* Personal Information */}
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <FaUserCircle /> Personal Information
            </h2>
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label htmlFor="firstName">First Name *</label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  required
                  className={styles.input}
                />
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="lastName">Last Name *</label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  required
                  className={styles.input}
                />
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="dob">
                  <FaBirthdayCake /> Date of Birth *
                </label>
                <input
                  type="date"
                  id="dob"
                  name="dob"
                  value={formData.dob}
                  onChange={handleInputChange}
                  required
                  className={styles.input}
                />
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="gender">
                  <FaVenusMars /> Gender *
                </label>
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  required
                  className={styles.input}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="phone">
                  <FaPhone /> Phone Number *
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  required
                  className={styles.input}
                />
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="email">Email *</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  disabled
                  className={`${styles.input} ${styles.disabled}`}
                />
              </div>
            </div>
          </div>

          {/* Shop Information */}
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <FaStore /> Shop Information
            </h2>
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label htmlFor="shopName">
                  <FaStore /> Shop Name *
                </label>
                <input
                  type="text"
                  id="shopName"
                  name="shopName"
                  value={formData.shopName}
                  onChange={handleInputChange}
                  required
                  className={styles.input}
                />
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="city">
                  <FaCity /> City *
                </label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  required
                  className={styles.input}
                />
              </div>
              <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="address">
                  <FaMapMarkerAlt /> Shop Address *
                </label>
                <textarea
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  required
                  rows="3"
                  className={styles.textarea}
                />
              </div>
              <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="description">Shop Description (Optional)</label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="4"
                  placeholder="Tell customers about your shop..."
                  className={styles.textarea}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className={styles.actionButtons}>
            <button
              type="submit"
              disabled={loading}
              className={styles.btnSave}
            >
              <FaSave /> {loading ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className={styles.btnCancel}
            >
              <FaTimes /> Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ParlorVendorUpdateProfile;
