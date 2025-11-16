import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './Profile.module.css';
import { Navbar as MainNavbar } from '../../MainPage/Navbar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';
import profileImage from '../../ParlorSide/assets/images/profile.avif';

import {
  FaPersonDress,
  FaRing,
  FaShirt
} from 'react-icons/fa6';
import {
  FaCalendarAlt,
  FaEdit,
  FaMapMarkerAlt,
  FaShoppingBag,
  FaHeart,
  FaTshirt,
  FaPalette,
  FaHistory,
  FaUserCircle,
  FaBirthdayCake,
  FaVenusMars
} from 'react-icons/fa';
import { GiLipstick } from 'react-icons/gi';
import { FaTimes } from 'react-icons/fa';

const Profile = () => {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  // Removed inline editing states (revert to view-only profile)
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
      } catch (err) {
        console.error('Failed to parse user from localStorage', err);
      }
    }
  }, []);


  // Close image viewer on ESC
  useEffect(() => {
    if (!isImageViewerOpen) return;
    const onKeyDown = (e) => { if (e.key === 'Escape') setIsImageViewerOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isImageViewerOpen]);

  // View-only mode: navigate to separate update page
  const handleUpdateClick = () => navigate('/update-profile');

  if (!user) return <div className={styles.loading}>Loading Profile...</div>;

  // Configurable personal info fields (show only essential ones)
  const personalInfoFields = [
    { label: 'Full Name', value: user.fullName || 'Not specified', icon: FaUserCircle },
    { label: 'Date of Birth', value: user.dob || 'Not specified', icon: FaBirthdayCake },
    { label: 'Gender', value: user.gender || 'Not specified', icon: FaVenusMars }
    // Additional fields can be added here if needed
  ];

  return (
    <>
      <MainNavbar />
      <div className={styles.profilePageContainer}>
          {/* Decorative Background */}
        <div className={styles.profileCover}>
          <div className={styles.coverGradient}></div>
          <div className={styles.decorativeIcons}>
            <GiLipstick className={`${styles.beautyIcon} ${styles.iconLipstick}`} />
            <FaRing className={`${styles.beautyIcon} ${styles.iconRing}`} />
            <FaShirt className={`${styles.beautyIcon} ${styles.iconShirt}`} />
            <FaPersonDress className={`${styles.beautyIcon} ${styles.iconDress}`} />
          </div>
        </div>

        <div className={styles.profileMainContent}>
                    {/* Profile Header with Avatar */}
          <div className={styles.profileHeader}>
            <div className={styles.profileAvatarWrapper}>
              <div className={styles.avatarRing} onClick={() => setIsImageViewerOpen(true)} role="button" aria-label="View profile image" tabIndex={0}
                   onKeyDown={(e)=>{ if(e.key==='Enter' || e.key===' ') { e.preventDefault(); setIsImageViewerOpen(true);} }}>
                <img
                  src={user.UserImage ? `http://localhost:5000${user.UserImage}` : profileImage}
                  alt="Profile"
                  className={styles.avatarImage}
                />
              </div>
              <div className={styles.profileHeaderInfo}>
                <h1 className={styles.userName}>{user.fullName || 'User'}</h1>
                <p className={styles.userEmail}>{user.email}</p>
                <button className={styles.btnUpdateProfile} onClick={handleUpdateClick}>
                  <FaEdit /> Edit Profile
                </button>
              </div>
            </div>
          </div>

          {/* Stats Overview */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statIconWrapper}>
                <FaShoppingBag className={styles.statIcon} />
              </div>
              <div className={styles.statContent}>
                <p className={styles.statLabel}>Orders</p>
                <h3 className={styles.statValue}>0</h3>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIconWrapper}>
                <FaHeart className={styles.statIcon} />
              </div>
              <div className={styles.statContent}>
                <p className={styles.statLabel}>Wishlist</p>
                <h3 className={styles.statValue}>0</h3>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIconWrapper}>
                <FaCalendarAlt className={styles.statIcon} />
              </div>
              <div className={styles.statContent}>
                <p className={styles.statLabel}>Appointments</p>
                <h3 className={styles.statValue}>0</h3>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIconWrapper}>
                <FaTshirt className={styles.statIcon} />
              </div>
              <div className={styles.statContent}>
                <p className={styles.statLabel}>Rentals</p>
                <h3 className={styles.statValue}>0</h3>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className={styles.quickActions}>
            <h2 className={styles.sectionTitle}>Quick Actions</h2>
            <div className={styles.actionsGrid}>
              <button className={styles.actionCard} onClick={() => navigate('/orders')}>
                <div className={styles.actionIcon}>
                  <FaHistory />
                </div>
                <h3>Order History</h3>
                <p>View all orders</p>
              </button>
              <button className={styles.actionCard} onClick={() => navigate('/wishlist')}>
                <div className={styles.actionIcon}>
                  <FaHeart />
                </div>
                <h3>Wishlist</h3>
                <p>Your favorites</p>
              </button>
              <button className={styles.actionCard} onClick={() => navigate('/parlor/home')}>
                <div className={styles.actionIcon}>
                  <FaCalendarAlt />
                </div>
                <h3>Book Service</h3>
                <p>Schedule appointment</p>
              </button>
              <button className={styles.actionCard} onClick={() => navigate('/rental/home')}>
                <div className={styles.actionIcon}>
                  <FaTshirt />
                </div>
                <h3>Browse Rentals</h3>
                <p>Explore rentals</p>
              </button>
            </div>
          </div>

          {/* Information Cards */}
          <div className={styles.profileGrid}>
            {/* Personal Information (full display) */}
            <div className={styles.profileCard}>
              <div className={styles.cardHeader}>
                <FaUserCircle className={styles.cardHeaderIcon} />
                <h3>Personal Information</h3>
              </div>
              <div className={styles.infoList}>
                {personalInfoFields.map(field => (
                  <div className={styles.infoItem} key={field.label}>
                    <div className={styles.infoIcon}>{React.createElement(field.icon)}</div>
                    <div className={styles.infoDetails}>
                      <span className={styles.infoLabel}>{field.label}</span>
                      <p className={styles.infoValue}>{field.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Address Card (display only) */}
            <div className={styles.profileCard}>
              <div className={styles.cardHeader}>
                <FaMapMarkerAlt className={styles.cardHeaderIcon} />
                <h3>Delivery Address</h3>
              </div>
              <div className={styles.addressViewSection}>
                <p className={styles.addressContent}>
                  {user.address || 'No delivery address added yet.'}
                </p>
              </div>
            </div>

            {/* Activity Summary */}
            <div className={styles.profileCard}>
              <div className={styles.cardHeader}>
                <FaPalette className={styles.cardHeaderIcon} />
                <h3>Recent Activity</h3>
              </div>
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  <FaHistory />
                </div>
                <p className={styles.emptyText}>No recent activities</p>
                <p className={styles.emptySubtext}>Start shopping to see your activities here</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      {isImageViewerOpen && (
        <div className={styles.imageViewerOverlay} role="dialog" aria-modal="true" aria-label="Profile image viewer" onClick={() => setIsImageViewerOpen(false)}>
          <div className={styles.imageViewerContent} onClick={(e)=> e.stopPropagation()}>
            <button className={styles.imageViewerClose} aria-label="Close image viewer" onClick={() => setIsImageViewerOpen(false)}>
              <FaTimes />
            </button>
            <img
              src={user.UserImage ? `http://localhost:5000${user.UserImage}` : profileImage}
              alt={user.fullName ? `${user.fullName} profile` : 'Profile image'}
              className={styles.imageViewerImg}
            />
          </div>
        </div>
      )}
      <AppointmentsSidebar />
      <CartSidebar />
      <RentalSidebar />
      <CustomizeSidebar />
    </>
  );
};

export default Profile;

