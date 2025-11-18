import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './ParlorVendorProfile.module.css';
import Sidebar from '../../sidebar/Sidebar';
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
  FaCheckCircle,
  FaBuilding,
  FaInfoCircle,
  FaAward,
  FaShieldAlt,
  FaStar,
  FaCalendar
} from 'react-icons/fa';
import { MdVerified, MdBusiness } from 'react-icons/md';

const ParlorVendorProfile = () => {
  const [vendor, setVendor] = useState(null);
  const [vendorDetails, setVendorDetails] = useState(null);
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

  const handleUpdateClick = () => navigate('/parlor/update-profile');

  if (!vendor || !vendorDetails) return (
    <div className={styles.loadingContainer}>
      <div className={styles.loadingSpinner}></div>
      <p>Loading Your Parlor Profile...</p>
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
    <div className={styles.vendorProfileContainer}>
      <Sidebar />
      
      <div className={styles.mainContent}>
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
              
              <div className={styles.headerActions}>
                <button className={styles.editBtn} onClick={handleUpdateClick}>
                  <FaEdit /> Edit Profile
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
              <div className={styles.cardActions}>
                <button className={styles.cardActionBtn}>
                  <FaEdit />
                </button>
              </div>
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
              <div className={styles.cardActions}>
                <button className={styles.cardActionBtn}>
                  <FaEdit />
                </button>
              </div>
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
              <div className={styles.cardActions}>
                <button className={styles.cardActionBtn}>
                  <FaEdit />
                </button>
              </div>
            </div>
            <div className={styles.cardBody}>
              <p className={styles.description}>
                {vendorDetails.description || 'No description provided yet. Update your profile to add a compelling business description that showcases your unique offerings and attracts more customers.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParlorVendorProfile;