import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import styles from './VendorDetailPage.module.css';

const VendorDetailsForm = () => {
  const navigate = useNavigate();
  const [vendor, setVendor] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: '',
    cnicNumber: '',
    shopName: '',
    address: '',
    city: '',
    description: '',
    cnicFront: null,
    cnicBack: null,
    profilePicture: null,
    coverImage: null
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
    if (vendorInfo) {
      setVendor(prev => ({
        ...prev,
        fullName: vendorInfo.firstName + ' ' + vendorInfo.lastName,
        email: vendorInfo.email,
        phone: vendorInfo.phone,
        role: vendorInfo.role
      }));
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setVendor(prev => ({ ...prev, [name]: value }));
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    setVendor(prev => ({ ...prev, [name]: files[0] }));
  };

  const formatCNIC = (value) => {
    const cleaned = value.replace(/\D/g, '');
    let formatted = cleaned;
    
    if (cleaned.length > 5) {
      formatted = `${cleaned.slice(0, 5)}-${cleaned.slice(5, 12)}`;
    }
    if (cleaned.length > 12) {
      formatted = `${formatted}-${cleaned.slice(12, 13)}`;
    }
    
    return formatted;
  };

  const handleCNICChange = (e) => {
    const formattedValue = formatCNIC(e.target.value);
    setVendor(prev => ({ ...prev, cnicNumber: formattedValue }));
  };

  const validateForm = () => {
    const newErrors = {};
    const requiredFields = [
      'fullName', 'email', 'phone', 'role', 
      'cnicNumber', 'shopName', 'address', 'city'
    ];
    
    requiredFields.forEach(field => {
      if (!vendor[field]) {
        newErrors[field] = 'This field is required';
      }
    });

    if (vendor.cnicNumber && vendor.cnicNumber.replace(/\D/g, '').length !== 13) {
      newErrors.cnicNumber = 'CNIC must be 13 digits';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    if (!validateForm()) {
      setIsSubmitting(false);
      return;
    }

    try {
      const formData = new FormData();
      Object.keys(vendor).forEach(key => {
        if (vendor[key] !== null && vendor[key] !== '') {
          formData.append(key, vendor[key]);
        }
      });

      const config = {
        onUploadProgress: progressEvent => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setProgress(percentCompleted);
        }
      };

      await axios.post('/api/vendor/details/upload', formData, config);
      setIsSaved(true);
      alert('Details saved successfully!');
    } catch (err) {
      console.error('Error saving vendor details:', err);
      alert('Failed to save details. Please try again.');
    } finally {
      setIsSubmitting(false);
      setProgress(0);
    }
  };

  const handleSubmitRequest = () => {
    alert('Request submitted for admin approval');
    navigate('/vendor/dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('vendorToken');
    localStorage.removeItem('vendorInfo');
    navigate('/vendor/login');
  };

  return (
    <div className={`container-fluid ${styles.container}`}>
      <div className="row">
        {/* Sidebar with basic info */}
        <div className={`col-md-3 p-4 ${styles.sidebar}`}>
          <div className={`text-center mb-4 ${styles.profileSection}`}>
            {vendor.profilePicture ? (
              <img 
                src={URL.createObjectURL(vendor.profilePicture)} 
                alt="Profile" 
                className={styles.profileImage}
              />
            ) : (
              <div className={styles.profilePlaceholder}>
                <i className="fas fa-user"></i>
              </div>
            )}
            <h4 className={styles.profileName}>{vendor.fullName || 'Vendor Name'}</h4>
            <p className={styles.profileRole}>{vendor.role || 'Vendor Type'}</p>
          </div>

          <div className={`mb-4 ${styles.infoSection}`}>
            <h5 className={styles.infoHeading}>Basic Information</h5>
            <div className={styles.infoItem}>
              <small className={styles.infoLabel}>Email:</small>
              <p className={styles.infoValue}>{vendor.email || 'Not provided'}</p>
            </div>
            <div className={styles.infoItem}>
              <small className={styles.infoLabel}>Phone:</small>
              <p className={styles.infoValue}>{vendor.phone || 'Not provided'}</p>
            </div>
            <div className={styles.infoItem}>
              <small className={styles.infoLabel}>CNIC:</small>
              <p className={styles.infoValue}>{vendor.cnicNumber || 'Not provided'}</p>
            </div>
          </div>

          <button 
            className={`btn w-100 mb-3 ${styles.logoutButton}`}
            onClick={handleLogout}
          >
            <i className="fas fa-sign-out-alt me-2"></i> Logout
          </button>
        </div>

        {/* Main form area */}
        <div className={`col-md-9 p-4 ${styles.mainContent}`}>
          <div className={`d-flex justify-content-between align-items-center mb-4 ${styles.header}`}>
            <h2 className={styles.title}>Vendor Registration</h2>
            <div>
              <button 
                className={`btn me-2 ${styles.saveButton}`}
                onClick={handleSave}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    Saving...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save me-2"></i>
                    Save Draft
                  </>
                )}
              </button>
              <button 
                className={`btn ${styles.submitButton}`}
                onClick={handleSubmitRequest}
                disabled={!isSaved}
              >
                <i className="fas fa-paper-plane me-2"></i>
                Submit for Approval
              </button>
            </div>
          </div>

          {progress > 0 && progress < 100 && (
            <div className={`progress mb-4 ${styles.progressBar}`}>
              <div 
                className={`progress-bar progress-bar-striped progress-bar-animated ${styles.progressFill}`} 
                role="progressbar" 
                style={{ width: `${progress}%` }}
              >
                {progress}%
              </div>
            </div>
          )}

          <form className={styles.form}>
            <fieldset className={styles.fieldset}>
              <legend className={styles.legend}>Shop Information</legend>
              
              <div className="row">
                <div className="col-md-6">
                  <label className={styles.label}>Shop Name *</label>
                  <input
                    type="text"
                    name="shopName"
                    value={vendor.shopName}
                    onChange={handleChange}
                    className={`${styles.input} ${errors.shopName ? styles.invalid : ''}`}
                    required
                  />
                  {errors.shopName && <div className={styles.error}>{errors.shopName}</div>}
                </div>
                <div className="col-md-6">
                  <label className={styles.label}>Vendor Type *</label>
                  <select
                    name="role"
                    value={vendor.role}
                    onChange={handleChange}
                    className={`${styles.select} ${errors.role ? styles.invalid : ''}`}
                    required
                  >
                    <option value="">Select Type</option>
                    <option value="Parlor">Parlor</option>
                    <option value="Wedding Shop">Wedding Shop</option>
                  </select>
                  {errors.role && <div className={styles.error}>{errors.role}</div>}
                </div>
              </div>

              <div className="row mt-3">
                <div className="col-md-6">
                  <label className={styles.label}>Address *</label>
                  <input
                    type="text"
                    name="address"
                    value={vendor.address}
                    onChange={handleChange}
                    className={`${styles.input} ${errors.address ? styles.invalid : ''}`}
                    required
                  />
                  {errors.address && <div className={styles.error}>{errors.address}</div>}
                </div>
                <div className="col-md-6">
                  <label className={styles.label}>City *</label>
                  <input
                    type="text"
                    name="city"
                    value={vendor.city}
                    onChange={handleChange}
                    className={`${styles.input} ${errors.city ? styles.invalid : ''}`}
                    required
                  />
                  {errors.city && <div className={styles.error}>{errors.city}</div>}
                </div>
              </div>

              <div className="mt-3">
                <label className={styles.label}>Shop Description</label>
                <textarea
                  name="description"
                  value={vendor.description}
                  onChange={handleChange}
                  className={styles.textarea}
                  rows="3"
                />
              </div>
            </fieldset>

            <fieldset className={`${styles.fieldset} ${styles.fieldsetMargin}`}>
              <legend className={styles.legend}>Personal Information</legend>
              
              <div className="row">
                <div className="col-md-6">
                  <label className={styles.label}>Full Name *</label>
                  <input
                    type="text"
                    name="fullName"
                    value={vendor.fullName}
                    onChange={handleChange}
                    className={`${styles.input} ${errors.fullName ? styles.invalid : ''}`}
                    required
                  />
                  {errors.fullName && <div className={styles.error}>{errors.fullName}</div>}
                </div>
                <div className="col-md-6">
                  <label className={styles.label}>CNIC Number *</label>
                  <input
                    type="text"
                    name="cnicNumber"
                    value={vendor.cnicNumber}
                    onChange={handleCNICChange}
                    className={`${styles.input} ${errors.cnicNumber ? styles.invalid : ''}`}
                    placeholder="XXXXX-XXXXXXX-X"
                    required
                  />
                  {errors.cnicNumber && <div className={styles.error}>{errors.cnicNumber}</div>}
                </div>
              </div>
            </fieldset>

            <fieldset className={`${styles.fieldset} ${styles.fieldsetMargin}`}>
              <legend className={styles.legend}>Document Uploads</legend>
              
              <div className="row">
                <div className="col-md-6">
                  <label className={styles.label}>Profile Picture</label>
                  <input
                    type="file"
                    name="profilePicture"
                    onChange={handleFileChange}
                    className={styles.fileInput}
                    accept="image/*"
                  />
                </div>
                <div className="col-md-6">
                  <label className={styles.label}>Cover Image</label>
                  <input
                    type="file"
                    name="coverImage"
                    onChange={handleFileChange}
                    className={styles.fileInput}
                    accept="image/*"
                  />
                </div>
              </div>

              <div className="row mt-3">
                <div className="col-md-6">
                  <label className={styles.label}>CNIC Front *</label>
                  <input
                    type="file"
                    name="cnicFront"
                    onChange={handleFileChange}
                    className={`${styles.fileInput} ${errors.cnicFront ? styles.invalid : ''}`}
                    accept="image/*"
                    required
                  />
                  {errors.cnicFront && <div className={styles.error}>{errors.cnicFront}</div>}
                </div>
                <div className="col-md-6">
                  <label className={styles.label}>CNIC Back *</label>
                  <input
                    type="file"
                    name="cnicBack"
                    onChange={handleFileChange}
                    className={`${styles.fileInput} ${errors.cnicBack ? styles.invalid : ''}`}
                    accept="image/*"
                    required
                  />
                  {errors.cnicBack && <div className={styles.error}>{errors.cnicBack}</div>}
                </div>
              </div>
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  );
};

export default VendorDetailsForm;