import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaMoon, FaSun } from 'react-icons/fa';
import { FiRefreshCw } from 'react-icons/fi';
import styles from './TopLayout.module.css';

const TopLayout = ({ onRefresh, title, subtitle, onThemeToggle, isDarkMode }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [internalDarkMode, setInternalDarkMode] = useState(false);

  // Use props if available, otherwise manage internally
  const currentDarkMode = typeof isDarkMode === 'boolean' ? isDarkMode : internalDarkMode;

  // Initialize dark mode from localStorage only if no props provided
  useEffect(() => {
    if (typeof isDarkMode !== 'boolean') {
      const saved = localStorage.getItem('vendorDarkMode');
      const darkMode = saved === 'true';
      setInternalDarkMode(darkMode);
      if (darkMode) {
        document.body.classList.add('vendorDarkMode');
      } else {
        document.body.classList.remove('vendorDarkMode');
      }
    }
  }, [isDarkMode]);

  const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
  const vendorName = vendorInfo.firstName || vendorInfo.lastName
    ? `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim()
    : 'Vendor';

  let currentPage = title;
  const path = location.pathname;
  if (!currentPage) {
    if (path.includes('/parlor/services') || path.includes('/parlor/my-services')) {
      currentPage = 'Manage Services';
    } else if (path.includes('/parlor/appointments') || path.includes('/parlor/appointments')) {
      currentPage = 'View Appointments';
    } else if (path.includes('/parlor/appointments?filter=confirmed') || path.includes('/parlor/appointments/confirmed')) {
      currentPage = 'Booking History';
    } else if (path.includes('/parlor/dashboard') || path === '/parlor/dashboard') {
      currentPage = 'Parlor Dashboard';
    }
  }

  const handleThemeToggle = () => {
    if (typeof onThemeToggle === 'function') {
      // Use parent's theme toggle if provided
      onThemeToggle();
    } else {
      // Fallback to internal theme management
      const newDarkMode = !currentDarkMode;
      setInternalDarkMode(newDarkMode);
      localStorage.setItem('vendorDarkMode', newDarkMode.toString());
      
      if (newDarkMode) {
        document.body.classList.add('vendorDarkMode');
      } else {
        document.body.classList.remove('vendorDarkMode');
      }
    }
  };

  const getProfileImage = () => {
    return vendorInfo.profilePicture
      ? `http://localhost:5000/uploads/vendorProfiles/${vendorInfo.profilePicture}`
      : 'https://i.pravatar.cc/40';
  };

  return (
    <div className={`${styles.topLayout} ${currentDarkMode ? styles.darkMode : ''}`}>
      <div className={styles.headerLeft}>
        <h1 className={styles.pageTitle}>{currentPage}</h1>
        <p className={styles.pageSubtitle}>
          {subtitle ? (
            subtitle
          ) : (
            <>
              {currentPage === 'My Products' && 'Manage your product inventory'}
              {currentPage === 'Customize Products' && 'Manage your customizations'}
              {currentPage === 'Add Product' && 'Add a new product to your inventory'}
              {currentPage === 'Edit Product' && 'Edit product details'}
              {currentPage === 'View Product' && 'View product details'}
              {currentPage === 'Update Profile' && 'Edit your vendor profile information'}
              {currentPage === 'Dashboard' && 'Overview of your business'}
              {currentPage === 'Parlor Dashboard' && 'Overview of your parlor business performance'}
              {currentPage === 'Manage Services' && 'Add, edit and manage your services'}
              {currentPage === 'View Appointments' && 'Manage customer appointments and bookings'}
            </>
          )}
        </p>
      </div>
      
      <div className={styles.headerRight}>
        <button
          className={styles.toplayoutRefresh}
          onClick={() => {
            if (typeof onRefresh === 'function') {
              // call parent-provided refresh handler (soft refresh)
              try { onRefresh(); } catch (e) { /* swallow */ }
              return;
            }
            // fallback to full reload if no handler provided
            if (typeof window !== 'undefined') {
              window.location.reload();
            }
          }}
          title="Refresh"
        >
          <FiRefreshCw />
          <span className={styles.refreshLabel}>Refresh</span>
        </button>

        <button 
          className={styles.themeToggle}
             onClick={handleThemeToggle}
             title={currentDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
             {currentDarkMode ? <FaSun /> : <FaMoon />}
        </button>
        
        <div className={styles.userDropdown}>
          <div className={styles.userInfo}>
            <img 
              src={getProfileImage()} 
              alt="Vendor" 
              className={styles.userAvatar} 
            />
            <span className={styles.userName}>{vendorName}</span>
            <span className={styles.dropdownArrow}>▼</span>
          </div>
          
          <div className={styles.dropdownMenu}>
            <button 
              className={styles.dropdownItem}
              onClick={() => {
                const role = (vendorInfo.role || '').toLowerCase();
                if (role.includes('parlor')) {
                  navigate('/parlor/profile');
                } else {
                  navigate('/vendor/profile');
                }
              }}
            >
              My Profile
            </button>
            <button 
              className={styles.dropdownItem}
              onClick={() => {
                localStorage.removeItem('vendorInfo');
                localStorage.removeItem('vendorToken');
                window.location.href = '/vendor/login';
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopLayout;