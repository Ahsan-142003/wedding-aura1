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
  FaEnvelope,
  FaBirthdayCake,
  FaVenusMars,
  FaCrown
} from 'react-icons/fa';
import { GiLipstick } from 'react-icons/gi';

const Profile = () => {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        setNewAddress(parsedUser.address || '');
      } catch (err) {
        console.error('Failed to parse user from localStorage', err);
      }
    }
  }, []);

  const handleUpdateClick = () => navigate('/update-profile');

  const updateAddress = async () => {
    if (!newAddress.trim()) {
      alert('Address cannot be empty');
      return;
    }
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/auth/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ address: newAddress, email: user.email }),
      });

      const data = await response.json();

      if (response.ok) {
        const updatedUser = { ...user, address: newAddress };
        setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
        setIsEditingAddress(false);
        alert('Address updated successfully!');
      } else {
        alert(data.message || 'Failed to update address');
      }
    } catch (error) {
      console.error('Error updating address:', error);
      alert('Something went wrong while updating address');
    }
  };

  const deleteAddress = async () => {
    if (!window.confirm('Are you sure you want to delete your address?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/auth/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ address: '', email: user.email }),
      });

      const data = await response.json();

      if (response.ok) {
        const updatedUser = { ...user, address: '' };
        setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
        setNewAddress('');
        alert('Address deleted successfully!');
      } else {
        alert(data.message || 'Failed to delete address');
      }
    } catch (error) {
      console.error('Error deleting address:', error);
      alert('Something went wrong while deleting address');
    }
  };

  if (!user) return <div className={styles.loading}>Loading Profile...</div>;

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
              <div className={styles.avatarRing}>
                <img
                  src={user.UserImage ? `http://localhost:5000${user.UserImage}` : profileImage}
                  alt="Profile"
                  className={styles.avatarImage}
                />
                <div className={styles.avatarBadge}>
                  <FaCrown />
                </div>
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
            {/* Personal Information */}
            <div className={styles.profileCard}>
              <div className={styles.cardHeader}>
                <FaUserCircle className={styles.cardHeaderIcon} />
                <h3>Personal Information</h3>
              </div>
              <div className={styles.infoList}>
                <div className={styles.infoItem}>
                  <div className={styles.infoIcon}>
                    <FaEnvelope />
                  </div>
                  <div className={styles.infoDetails}>
                    <span className={styles.infoLabel}>Email</span>
                    <p className={styles.infoValue}>{user.email || 'Not specified'}</p>
                  </div>
                </div>
                <div className={styles.infoItem}>
                  <div className={styles.infoIcon}>
                    <FaBirthdayCake />
                  </div>
                  <div className={styles.infoDetails}>
                    <span className={styles.infoLabel}>Date of Birth</span>
                    <p className={styles.infoValue}>{user.dob || 'Not specified'}</p>
                  </div>
                </div>
                <div className={styles.infoItem}>
                  <div className={styles.infoIcon}>
                    <FaVenusMars />
                  </div>
                  <div className={styles.infoDetails}>
                    <span className={styles.infoLabel}>Gender</span>
                    <p className={styles.infoValue}>{user.gender || 'Not specified'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Address Card */}
            <div className={styles.profileCard}>
              <div className={styles.cardHeader}>
                <FaMapMarkerAlt className={styles.cardHeaderIcon} />
                <h3>Delivery Address</h3>
              </div>

              {isEditingAddress ? (
                <div className={styles.addressEditSection}>
                  <textarea
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="Enter your complete delivery address..."
                    className={styles.addressInput}
                    rows="4"
                  />
                  <div className={styles.btnGroup}>
                    <button className={styles.btnPrimary} onClick={updateAddress}>
                      Save Address
                    </button>
                    <button
                      className={styles.btnSecondary}
                      onClick={() => setIsEditingAddress(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className={styles.addressViewSection}>
                  <p className={styles.addressContent}>
                    {user.address || 'No delivery address added yet. Add one for faster checkout!'}
                  </p>
                  <div className={styles.btnGroup}>
                    <button
                      className={styles.btnPrimary}
                      onClick={() => setIsEditingAddress(true)}
                    >
                      <FaEdit /> {user.address ? 'Update' : 'Add Address'}
                    </button>
                    {user.address && (
                      <button className={styles.btnDanger} onClick={deleteAddress}>
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              )}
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
      <AppointmentsSidebar />
      <CartSidebar />
      <RentalSidebar />
      <CustomizeSidebar />
    </>
  );
};

export default Profile;

