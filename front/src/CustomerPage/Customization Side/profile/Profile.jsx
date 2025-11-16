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
          <div className={styles.profileHeader}>
            <div className={styles.profileAvatar}>
              <img
                src={user.UserImage ? `http://localhost:5000${user.UserImage}` : profileImage}
                alt="Profile"
              />
              <h2>{user.fullName || 'User'}</h2>
              <button className={styles.btnUpdateProfile} onClick={handleUpdateClick}>
                <FaEdit /> Update Profile
              </button>
            </div>
          </div>

          <div className={styles.profileStats}>
            <div className={styles.statCard}>
              <FaShoppingBag className={styles.statIcon} />
              <div className={styles.statContent}>
                <h3>Total Bookings</h3>
                <p className={styles.count}>12</p>
              </div>
            </div>
          </div>

          <div className={styles.profileGrid}>
            <div className={styles.profileCard}>
              <div className={styles.cardHeader}>
                <FaPersonDress className={styles.cardIcon} />
                <h3>Personal Information</h3>
              </div>
              <div className={styles.infoItem}>
                <span>Email</span>
                <p>{user.email || 'Not specified'}</p>
              </div>
              <div className={styles.infoItem}>
                <span>Date of Birth</span>
                <p>{user.dob || 'Not specified'}</p>
              </div>
              <div className={styles.infoItem}>
                <span>Gender</span>
                <p>{user.gender || 'Not specified'}</p>
              </div>
            </div>

            <div className={styles.profileCard}>
              <div className={styles.cardHeader}>
                <FaMapMarkerAlt className={styles.cardIcon} />
                <h3>Address</h3>
              </div>

              {isEditingAddress ? (
                <>
                  <input
                    type="text"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="Enter new address"
                    className={styles.addressInput}
                  />
                  <div className={styles.btnGroup}>
                    <button className={styles.btnPrimary} onClick={updateAddress}>
                      Save
                    </button>
                    <button
                      className={styles.btnGhost}
                      onClick={() => setIsEditingAddress(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className={styles.addressContent}>{user.address || 'No address provided'}</p>
                  <div className={styles.btnGroup}>
                    <button
                      className={styles.btnGhost}
                      onClick={() => setIsEditingAddress(true)}
                    >
                      <FaEdit /> Update
                    </button>
                    {user.address && (
                      <button className={styles.btnDanger} onClick={deleteAddress}>
                        🗑️ Delete
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className={styles.profileCard}>
              <div className={styles.cardHeader}>
                <FaCalendarAlt className={styles.cardIcon} />
                <h3>Recent Appointments</h3>
              </div>
              <div className={styles.emptyState}>
                <p>No upcoming appointments</p>
                <button 
                  className={styles.btnPrimary} 
                  onClick={() => navigate('/parlor/home')}
                >
                  Book New Service
                </button>
              </div>
            </div>

            <div className={styles.profileCard}>
              <div className={styles.cardHeader}>
                <FaShoppingBag className={styles.cardIcon} />
                <h3>Your Orders</h3>
              </div>
              <div className={styles.emptyState}>
                <p>View all your past orders.</p>
                <button
                  className={styles.btnPrimary}
                  onClick={() => navigate('/orders')}
                >
                  Go to Order History
                </button>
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

