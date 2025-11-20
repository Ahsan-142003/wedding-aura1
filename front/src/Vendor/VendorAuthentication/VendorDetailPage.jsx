import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import styles from './VendorDetailPage.module.css';
import ApprovalPage from './ApprovalPage';

const VendorDetailsForm = () => {
  const navigate = useNavigate();
  const [vendor, setVendor] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: '',
    cnicNumber: '',
    cnicIssueDate: '',
    cnicExpiryDate: '',
    dob: '',
    gender: '',
    shopName: '',
    address: '',
    city: '',
    description: '',
    cnicFront: null,
    cnicBack: null,
    profilePicture: null,
    // coverImage: null
  paymentProof: null, // image file
  transactionId: '', // text
  bankName: '',
  accountOwner: '',
  });
  // For showing already uploaded images
  const [savedImages, setSavedImages] = useState({
    cnicFront: '',
    cnicBack: '',
    profilePicture: '',
  paymentProof: ''
    // coverImage: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [progress, setProgress] = useState(0);


  useEffect(() => {
    const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
    if (vendorInfo && vendorInfo.email) {
      axios.get(`http://localhost:5000/api/vendor/details/${vendorInfo.email}`)
        .then(res => {
          const data = res.data;
          setVendor(prev => ({
            ...prev,
            ...data,
            dob: data.dob ? data.dob.substring(0, 10) : '',
            cnicIssueDate: data.cnicIssueDate ? data.cnicIssueDate.substring(0, 10) : '',
            cnicExpiryDate: data.cnicExpiryDate ? data.cnicExpiryDate.substring(0, 10) : '',
            cnicFront: null,
            cnicBack: null,
            profilePicture: null,
            paymentProof: null,
          }));
          // Store full URLs directly (use imageUrls if provided, else build them)
          const base = 'http://localhost:5000/uploads';
          setSavedImages(prev => ({
            ...prev,
            cnicFront: data.imageUrls?.cnicFront || (data.cnicFront ? `${base}/vendorProfiles/${data.cnicFront}` : ''),
            cnicBack: data.imageUrls?.cnicBack || (data.cnicBack ? `${base}/vendorProfiles/${data.cnicBack}` : ''),
            profilePicture: data.imageUrls?.profilePicture || (data.profilePicture ? `${base}/vendorProfiles/${data.profilePicture}` : ''),
            paymentProof: data.imageUrls?.paymentProof || (data.paymentProof ? `${base}/vendorPayments/${data.paymentProof}` : '')
          }));
          setIsSubmitted(!!data.isSubmitted);
        })
        .catch(() => {
          axios.get(`http://localhost:5000/api/vendor/${vendorInfo._id}`)
            .then(res2 => {
              setVendor(prev => ({
                ...prev,
                firstName: res2.data.firstName || '',
                lastName: res2.data.lastName || '',
                email: res2.data.email || '',
                phone: res2.data.phone || '',
                role: res2.data.role || ''
              }));
            });
        });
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
    
    // Show preview for profile picture
    if (name === 'profilePicture' && files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        document.getElementById('profilePreview').src = event.target.result;
      };
      reader.readAsDataURL(files[0]);
    }
    // Show preview for payment proof
    if (name === 'paymentProof' && files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = document.getElementById('paymentProofPreview');
        if (img) img.src = event.target.result;
      };
      reader.readAsDataURL(files[0]);
    }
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

  const calculateAge = (dob) => {
    if (!dob) return '';
    const birthDate = new Date(dob);
    const difference = Date.now() - birthDate.getTime();
    const ageDate = new Date(difference);
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };

  const validateForm = () => {
    const newErrors = {};
    const requiredFields = [
      'firstName', 'lastName', 'email', 'phone', 'role',
      'cnicNumber', 'cnicIssueDate', 'cnicExpiryDate',
      'dob', 'gender', 'shopName', 'address', 'city',
  // paymentProof ko phir se required list me add kiya gaya (user request)
  'transactionId', 'bankName', 'accountOwner', 'paymentProof'
    ];
    
    requiredFields.forEach(field => {
      if (!vendor[field] || (typeof vendor[field] === 'string' && vendor[field].trim() === '')) {
        newErrors[field] = 'This field is required';
      }
    });

    // Agar savedImages me already hai to error remove kar do
    if (savedImages.paymentProof && newErrors.paymentProof) {
      delete newErrors.paymentProof;
    }
  // CNIC images required overall (if not already saved)
  if (!vendor.cnicFront && !savedImages.cnicFront) newErrors.cnicFront = 'This field is required';
  if (!vendor.cnicBack && !savedImages.cnicBack) newErrors.cnicBack = 'This field is required';
  // If savedImages has them, remove any accidental errors
  if (savedImages.cnicFront && newErrors.cnicFront) delete newErrors.cnicFront;
  if (savedImages.cnicBack && newErrors.cnicBack) delete newErrors.cnicBack;

    if (vendor.cnicNumber && vendor.cnicNumber.replace(/\D/g, '').length !== 13) {
      newErrors.cnicNumber = 'CNIC must be 13 digits';
    }

    if (vendor.dob) {
      const dobDate = new Date(vendor.dob);
      const today = new Date();
      const minAgeDate = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
      if (dobDate > today) {
        newErrors.dob = 'Date of birth cannot be in future';
      } else if (dobDate > minAgeDate) {
        newErrors.dob = 'You must be at least 18 years old';
      }
    }

    if (vendor.cnicIssueDate && vendor.cnicExpiryDate && 
        new Date(vendor.cnicIssueDate) > new Date(vendor.cnicExpiryDate)) {
      newErrors.cnicExpiryDate = 'Expiry date must be after issue date';
    }

  setErrors(newErrors);
  return { valid: Object.keys(newErrors).length === 0, newErrors };
  };

  const handleSave = async (e, isDraft = false) => {
  // Gender must be required for both draft and non-draft
  if (!vendor.gender || vendor.gender.trim() === '') {
    setIsSubmitting(false);
    alert('Gender is required.');
    return;
  }
  // Date of birth, CNIC issue date, and expiry date must be required for both draft and non-draft
  if (!vendor.dob || vendor.dob.trim() === '') {
    setIsSubmitting(false);
    alert('Date of birth is required.');
    return;
  }
  if (!vendor.cnicIssueDate || vendor.cnicIssueDate.trim() === '') {
    setIsSubmitting(false);
    alert('CNIC issue date is required.');
    return;
  }
  if (!vendor.cnicExpiryDate || vendor.cnicExpiryDate.trim() === '') {
    setIsSubmitting(false);
    alert('CNIC expiry date is required.');
    return;
  }
  // Shop name, address, and city must be required for both draft and non-draft
  if (!vendor.shopName || vendor.shopName.trim() === '') {
    setIsSubmitting(false);
    alert('Shop name is required.');
    return;
  }
  if (!vendor.address || vendor.address.trim() === '') {
    setIsSubmitting(false);
    alert('Address is required.');
    return;
  }
  if (!vendor.city || vendor.city.trim() === '') {
    setIsSubmitting(false);
    alert('City is required.');
    return;
  }
  // Transaction ID must be required for both draft and non-draft, must be 10-20 chars, only letters and numbers
  const trx = vendor.transactionId ? vendor.transactionId.trim() : '';
  if (!trx) {
    setIsSubmitting(false);
    alert('Transaction ID is required.');
    return;
  }
  if (trx.length < 10 || trx.length > 20) {
    setIsSubmitting(false);
    alert('Transaction ID must be between 10 and 20 characters.');
    return;
  }
  if (!/^[a-zA-Z0-9]+$/.test(trx)) {
    setIsSubmitting(false);
    alert('Transaction ID must contain only letters and numbers.');
    return;
  }
  e.preventDefault();
  setIsSubmitting(true);


  // CNIC must be required for both draft and non-draft
  if (!vendor.cnicNumber || vendor.cnicNumber.replace(/\D/g, '').length !== 13) {
    setIsSubmitting(false);
    alert('CNIC number is required and must be 13 digits.');
    return;
  }

  // CNIC front/back images must be present (either new or already saved)
  const hasFront = vendor.cnicFront || savedImages.cnicFront;
  const hasBack = vendor.cnicBack || savedImages.cnicBack;
  if (!hasFront) {
    setIsSubmitting(false);
    alert('CNIC front image is required.');
    return;
  }
  if (!hasBack) {
    setIsSubmitting(false);
    alert('CNIC back image is required.');
    return;
  }

  if (!isDraft) {
    const { valid } = validateForm();
    if (!valid) {
      setIsSubmitting(false);
      return;
    }
  } else {
    // Draft me bhi paymentProof enforce
    const hasProof = vendor.paymentProof || savedImages.paymentProof;
    if (!hasProof) {
      setIsSubmitting(false);
      alert('Payment proof is required to save a draft.');
      return;
    }
  }

  try {
  const formData = new FormData();
    // Append all text fields
    const textFields = [
      'firstName', 'lastName', 'email', 'phone', 'role',
      'cnicNumber', 'cnicIssueDate', 'cnicExpiryDate',
      'dob', 'gender', 'shopName', 'address', 'city', 'description',
      'transactionId', 'bankName', 'accountOwner'
    ];
    textFields.forEach(field => {
      formData.append(field, vendor[field]);
    });

    // Append files if they exist
    if (vendor.cnicFront) formData.append('cnicFront', vendor.cnicFront);
    if (vendor.cnicBack) formData.append('cnicBack', vendor.cnicBack);
    if (vendor.profilePicture) formData.append('profilePicture', vendor.profilePicture);
    if (vendor.paymentProof) formData.append('paymentProof', vendor.paymentProof);

    const config = {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      onUploadProgress: progressEvent => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        setProgress(percentCompleted);
      }
    };

    if (isDraft) formData.append('draft','true');
    const response = await axios.post(
      'http://localhost:5000/api/vendor/details/upload', 
      formData, 
      config
    );

    if (response.data.success) {
      setIsSaved(true);
      alert(response.data.message || (isDraft ? 'Draft saved!' : 'Details saved successfully!'));
      // Persist newly saved image filenames (including paymentProof) so they show after reload / submission
      const savedVendor = response.data.vendor || {};
      setSavedImages(prev => ({
        ...prev,
        cnicFront: savedVendor.cnicFront ? `http://localhost:5000/uploads/vendorProfiles/${savedVendor.cnicFront}` : prev.cnicFront,
        cnicBack: savedVendor.cnicBack ? `http://localhost:5000/uploads/vendorProfiles/${savedVendor.cnicBack}` : prev.cnicBack,
        profilePicture: savedVendor.profilePicture ? `http://localhost:5000/uploads/vendorProfiles/${savedVendor.profilePicture}` : prev.profilePicture,
        paymentProof: savedVendor.paymentProof ? `http://localhost:5000/uploads/vendorPayments/${savedVendor.paymentProof}` : prev.paymentProof
      }));
      // Clear file objects so UI switches to showing saved (server) images instead of local File names
      setVendor(prev => ({
        ...prev,
        cnicFront: null,
        cnicBack: null,
        profilePicture: null,
        paymentProof: null
      }));
      if (isDraft) {
        window.location.reload();
      }
    } else {
      throw new Error(response.data.error || 'Failed to save details');
    }
  } catch (err) {
    console.error('Error saving vendor details:', err);
    if (err.response) {
      // Duplicate CNIC error from backend or MongoDB unique error
      if (err.response.data.error && (err.response.data.error.toLowerCase().includes('cnic') || err.response.data.error.toLowerCase().includes('duplicate'))) {
        alert('This CNIC number is already registered with another vendor. Please enter a different CNIC number.');
        return;
      }
      // Other backend validation errors
      if (err.response.data.missingFields) {
        alert(`Missing required fields: ${err.response.data.missingFields.join(', ')}`);
        return;
      }
      if (err.response.data.error) {
        alert(err.response.data.error);
        return;
      }
      alert(JSON.stringify(err.response.data));
    } else {
      alert('Failed to save details. Please try again.');
    }
  } finally {
    setIsSubmitting(false);
    setProgress(0);
  }
};

  const handleSubmitRequest = async () => {
    // Apply all required field checks (same as handleSave)
    if (!vendor.cnicNumber || vendor.cnicNumber.replace(/\D/g, '').length !== 13) {
      alert('CNIC number is required and must be 13 digits.');
      return;
    }
    const hasFront = vendor.cnicFront || savedImages.cnicFront;
    const hasBack = vendor.cnicBack || savedImages.cnicBack;
    if (!hasFront) {
      alert('CNIC front image is required.');
      return;
    }
    if (!hasBack) {
      alert('CNIC back image is required.');
      return;
    }
    const trx = vendor.transactionId ? vendor.transactionId.trim() : '';
    if (!trx) {
      alert('Transaction ID is required.');
      return;
    }
    if (trx.length < 10 || trx.length > 20) {
      alert('Transaction ID must be between 10 and 20 characters.');
      return;
    }
    if (!/^[a-zA-Z0-9]+$/.test(trx)) {
      alert('Transaction ID must contain only letters and numbers.');
      return;
    }
    if (!vendor.shopName || vendor.shopName.trim() === '') {
      alert('Shop name is required.');
      return;
    }
    if (!vendor.address || vendor.address.trim() === '') {
      alert('Address is required.');
      return;
    }
    if (!vendor.city || vendor.city.trim() === '') {
      alert('City is required.');
      return;
    }
    // Validate all fields first (front-end)
    const { valid, newErrors } = validateForm();
    if (!valid) {
      // Build a user-friendly message including which fields are flagged
      const missing = Object.keys(newErrors).filter(k => newErrors[k]);
      if (missing.length) {
        alert('Please fill required / upload images: ' + missing.join(', '));
      } else {
        alert('Please fill all required fields before submission.');
      }
      return;
    }
    try {
      const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
      if (!vendorInfo || !vendorInfo.email) {
        alert('Vendor info not found. Please login again.');
        return;
      }
      // Perform a full save (non-draft) to ensure latest data & new files persisted
      const formData = new FormData();
      const textFields = [
        'firstName','lastName','email','phone','role',
        'cnicNumber','cnicIssueDate','cnicExpiryDate','dob','gender',
        'shopName','address','city','description','transactionId','bankName','accountOwner'
      ];
      textFields.forEach(field => formData.append(field, vendor[field] || ''));
      if (vendor.cnicFront) formData.append('cnicFront', vendor.cnicFront);
      if (vendor.cnicBack) formData.append('cnicBack', vendor.cnicBack);
      if (vendor.profilePicture) formData.append('profilePicture', vendor.profilePicture);
      if (vendor.paymentProof) formData.append('paymentProof', vendor.paymentProof);

      await axios.post('http://localhost:5000/api/vendor/details/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

      // Now mark submitted
      const res = await axios.post('http://localhost:5000/api/vendor/details/submit', { email: vendorInfo.email });
      if (res.data.success) {
        setIsSubmitted(true);
        alert('Request submitted for admin approval');
      } else {
        alert(res.data.error || 'Failed to submit for approval');
      }
    } catch (err) {
      if (err.response?.data?.missingFields || err.response?.data?.missingImages) {
        alert('Missing required: ' + [
          ...(err.response.data.missingFields||[]),
          ...(err.response.data.missingImages||[])
        ].join(', '));
      } else if (err.response?.data?.error) {
        alert(err.response.data.error);
      } else {
        alert('Failed to submit for approval. Please try again.');
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('vendorToken');
    localStorage.removeItem('vendorInfo');
    localStorage.removeItem('vendorDarkMode');
    if (typeof document !== 'undefined') {
      document.body.classList.remove('vendorDarkMode');
    }
    navigate('/vendor/login');
  };

  return (
    <div className={styles.container}>
      <div className={styles.sidebar}>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div>
            <div className={styles.profileSection}>
              <div className={styles.profileImageContainer}>
                <img 
                  id="profilePreview"
                  src={vendor.profilePicture
                    ? URL.createObjectURL(vendor.profilePicture)
                    : (savedImages.profilePicture && savedImages.profilePicture.startsWith('http'))
                      ? savedImages.profilePicture
                      : savedImages.profilePicture
                        ? `http://localhost:5000/uploads/vendorProfiles/${savedImages.profilePicture}`
                        : 'http://localhost:5000/uploads/basic%20profile%20image/profile.avif'}
                  alt="Profile" 
                  className={styles.profileImage}
                />
                <label className={styles.profileUploadLabel}>
                  <i className="fas fa-camera"></i>
                  <input
                    type="file"
                    name="profilePicture"
                    onChange={handleFileChange}
                    accept="image/*"
                    className={styles.profileUploadInput}
                  />
                </label>
              </div>
              <h3 className={styles.profileName}>{(vendor.firstName || '') + ' ' + (vendor.lastName || '') || 'Vendor Name'}</h3>
              <p className={styles.profileRole}>{vendor.role || 'Vendor Type'}</p>
              <p className={styles.profileAge}>
                {vendor.dob ? `${calculateAge(vendor.dob)} years` : 'Age not provided'}
              </p>
            </div>
            <div className={styles.infoSection}>
              <h4 className={styles.infoHeading}>Contact Information</h4>
              <div className={styles.infoItem}>
                <i className="fas fa-envelope"></i>
                <span>{vendor.email || 'Not provided'}</span>
              </div>
              <div className={styles.infoItem}>
                <i className="fas fa-phone"></i>
                <span>{vendor.phone || 'Not provided'}</span>
              </div>
              <div className={styles.infoItem}>
                <i className="fas fa-id-card"></i>
                <span>{vendor.cnicNumber || 'Not provided'}</span>
              </div>
            </div>
          </div>
          <div style={{ flex: 1 }} />
          <button 
            className={styles.logoutButton}
            onClick={handleLogout}
          >
            <i className="fas fa-sign-out-alt"></i> Logout
          </button>
        </div>
      </div>

      <div className={styles.mainContent} style={{ marginLeft: 300 }}>
        <div className={styles.header}>
          {!isSubmitted && (
            <>
              <div>
                <h1 className={styles.title}>Vendor Registration</h1>
                <p className={styles.subtitle}>Complete your profile to start your business</p>
              </div>
              <div className={styles.actionButtons}>
                <button 
                  className={styles.saveButton}
                  onClick={(e)=>handleSave(e,true)}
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
                  className={styles.submitButton}
                  onClick={handleSubmitRequest}
                  disabled={isSubmitting}
                >
                  <i className="fas fa-paper-plane me-2"></i>
                  Submit for Approval
                </button>
              </div>
            </>
          )}
        </div>

        {progress > 0 && progress < 100 && (
          <div className={styles.progressBar}>
            <div 
              className={styles.progressFill} 
              style={{ width: `${progress}%` }}
            >
              {progress}%
            </div>
          </div>
        )}

        {!isSubmitted && (
          <form className={styles.form}>
            {/* Personal Information Section */}
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <i className="fas fa-user me-2"></i>
                Personal Information
              </h2>
              <div className={styles.sectionContent}>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>First Name *</label>
                    <input
                      type="text"
                      name="firstName"
                      value={vendor.firstName}
                      onChange={handleChange}
                      className={`${styles.input} ${errors.firstName ? styles.invalid : ''}`}
                      required
                    />
                    {errors.firstName && <div className={styles.error}>{errors.firstName}</div>}
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Last Name *</label>
                    <input
                      type="text"
                      name="lastName"
                      value={vendor.lastName}
                      onChange={handleChange}
                      className={`${styles.input} ${errors.lastName ? styles.invalid : ''}`}
                      required
                    />
                    {errors.lastName && <div className={styles.error}>{errors.lastName}</div>}
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Gender *</label>
                    <select
                      name="gender"
                      value={vendor.gender}
                      onChange={handleChange}
                      className={`${styles.select} ${errors.gender ? styles.invalid : ''}`}
                      required
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                    {errors.gender && <div className={styles.error}>{errors.gender}</div>}
                  </div>
                </div>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Date of Birth *</label>
                    <input
                      type="date"
                      name="dob"
                      value={vendor.dob}
                      onChange={handleChange}
                      className={`${styles.input} ${errors.dob ? styles.invalid : ''}`}
                      max={(function() {
                        const today = new Date();
                        const minAgeDate = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
                        return minAgeDate.toISOString().split('T')[0];
                      })()}
                      required
                    />
                    {errors.dob && <div className={styles.error}>{errors.dob}</div>}
                  </div>
                </div>
              </div>
            </div>

            {/* CNIC Information Section */}
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <i className="fas fa-id-card me-2"></i>
                CNIC Information
              </h2>
              <div className={styles.sectionContent}>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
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
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Issue Date *</label>
                    <input
                      type="date"
                      name="cnicIssueDate"
                      value={vendor.cnicIssueDate}
                      onChange={handleChange}
                      className={`${styles.input} ${errors.cnicIssueDate ? styles.invalid : ''}`}
                      max={new Date().toISOString().split('T')[0]}
                      required
                    />
                    {errors.cnicIssueDate && <div className={styles.error}>{errors.cnicIssueDate}</div>}
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Expiry Date *</label>
                    <input
                      type="date"
                      name="cnicExpiryDate"
                      value={vendor.cnicExpiryDate}
                      onChange={handleChange}
                      className={`${styles.input} ${errors.cnicExpiryDate ? styles.invalid : ''}`}
                      min={vendor.cnicIssueDate}
                      required
                    />
                    {errors.cnicExpiryDate && <div className={styles.error}>{errors.cnicExpiryDate}</div>}
                  </div>
                </div>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>CNIC Front Image *</label>
                    <div className={styles.fileUploadWrapper}>
                      <label className={styles.fileUploadLabel}>
                        <i className="fas fa-upload me-2"></i>
                        {vendor.cnicFront
                          ? vendor.cnicFront.name
                          : savedImages.cnicFront
                            ? <img src={savedImages.cnicFront.startsWith('http') ? savedImages.cnicFront : `http://localhost:5000/uploads/vendorProfiles/${savedImages.cnicFront}`} alt="CNIC Front" style={{maxWidth: '100px'}} />
                            : 'Choose File'}
                        <input
                          type="file"
                          name="cnicFront"
                          onChange={handleFileChange}
                          accept="image/*"
                          className={styles.fileInput}
                          required
                        />
                      </label>
                    </div>
                    {errors.cnicFront && <div className={styles.error}>{errors.cnicFront}</div>}
                    <small className={styles.helpText}>Clear image of CNIC front side</small>
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>CNIC Back Image *</label>
                    <div className={styles.fileUploadWrapper}>
                      <label className={styles.fileUploadLabel}>
                        <i className="fas fa-upload me-2"></i>
                        {vendor.cnicBack
                          ? vendor.cnicBack.name
                          : savedImages.cnicBack
                            ? <img src={savedImages.cnicBack.startsWith('http') ? savedImages.cnicBack : `http://localhost:5000/uploads/vendorProfiles/${savedImages.cnicBack}`} alt="CNIC Back" style={{maxWidth: '100px'}} />
                            : 'Choose File'}
                        <input
                          type="file"
                          name="cnicBack"
                          onChange={handleFileChange}
                          accept="image/*"
                          className={styles.fileInput}
                          required
                        />
                      </label>
                    </div>
                    {errors.cnicBack && <div className={styles.error}>{errors.cnicBack}</div>}
                    <small className={styles.helpText}>Clear image of CNIC back side</small>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Section */}
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <i className="fas fa-money-check-alt me-2"></i>
                Payment (Rs. 1000)
              </h2>
              <div className={styles.sectionContent}>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Payment Proof Image *</label>
                    <div className={styles.fileUploadWrapper}>
                      <label className={styles.fileUploadLabel}>
                        <i className="fas fa-upload me-2"></i>
                        {vendor.paymentProof 
                          ? vendor.paymentProof.name
                          : savedImages.paymentProof
                            ? <img id="paymentProofPreview" src={savedImages.paymentProof.startsWith('http') ? savedImages.paymentProof : `http://localhost:5000/uploads/vendorPayments/${savedImages.paymentProof}`} alt="Payment Proof" style={{maxWidth: '100px'}} />
                            : 'Choose File'}
                        <input
                          type="file"
                          name="paymentProof"
                          onChange={handleFileChange}
                          accept="image/*"
                          className={styles.fileInput}
                          required
                        />
                      </label>
                    </div>
                    <small className={styles.helpText}>Upload screenshot or photo of your payment transfer (Rs. 1000)</small>
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Transaction ID *</label>
                    <input
                      type="text"
                      name="transactionId"
                      value={vendor.transactionId}
                      onChange={handleChange}
                      className={`${styles.input} ${errors.transactionId ? styles.invalid : ''}`}
                      placeholder="Enter transaction/reference ID"
                      required
                    />
                    {errors.transactionId && <div className={styles.error}>{errors.transactionId}</div>}
                    <small className={styles.helpText}>Enter the transaction/reference ID from your payment receipt</small>
                  </div>
                </div>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Bank Name *</label>
                    <input
                      type="text"
                      name="bankName"
                      value={vendor.bankName}
                      onChange={handleChange}
                      className={`${styles.input} ${errors.bankName ? styles.invalid : ''}`}
                      placeholder="Enter bank name"
                      required
                    />
                    {errors.bankName && <div className={styles.error}>{errors.bankName}</div>}
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Account Owner Name *</label>
                    <input
                      type="text"
                      name="accountOwner"
                      value={vendor.accountOwner}
                      onChange={handleChange}
                      className={`${styles.input} ${errors.accountOwner ? styles.invalid : ''}`}
                      placeholder="Enter account owner name"
                      required
                    />
                    {errors.accountOwner && <div className={styles.error}>{errors.accountOwner}</div>}
                  </div>
                </div>
              </div>
            </div>

            {/* Shop Information Section */}
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <i className="fas fa-store me-2"></i>
                Shop Information
              </h2>
              <div className={styles.sectionContent}>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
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
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Business Type *</label>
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
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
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
                  <div className={styles.formGroup}>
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
                <div className={styles.formGroup}>
                  <label className={styles.label}>Shop Description</label>
                  <textarea
                    name="description"
                    value={vendor.description}
                    onChange={handleChange}
                    className={styles.textarea}
                    rows="4"
                    placeholder="Tell us about your shop, services, and specialties..."
                  />
                </div>
              </div>
            </div>
          </form>
        )}
        {isSubmitted && (
          <ApprovalPage vendor={vendor} savedImages={savedImages} />
        )}
      </div>

    </div>
  );
};

export default VendorDetailsForm;