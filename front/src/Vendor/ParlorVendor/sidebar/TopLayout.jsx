import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaMoon, FaSun } from 'react-icons/fa';
import styles from './TopLayout.module.css';

const TopLayout = ({ onThemeToggle, isDarkMode, title, subtitle }) => {
  const [currentPage, setCurrentPage] = useState('');
  const [vendorName, setVendorName] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Get vendor info from localStorage (always set vendor name)
    const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
    const name = vendorInfo.firstName || vendorInfo.lastName
      ? `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim()
      : 'Vendor';
    setVendorName(name);

    // If an explicit title prop is provided, use it but still allow subtitle/vendor name to render
    if (title) {
      setCurrentPage(title);
      // continue to allow subtitle fallback below
    }

    // Set current page based on route (include Parlor-specific routes)
    const path = location.pathname;
    // Parlor vendor routes
    if (path.includes('/parlor/services') || path.includes('/parlor/my-services')) {
      setCurrentPage('Manage Services');
    } else if (path.includes('/parlor/appointments') || path.includes('/parlor/appointments')) {
      setCurrentPage('View Appointments');
    } else if (path.includes('/parlor/appointments?filter=confirmed') || path.includes('/parlor/appointments/confirmed')) {
      setCurrentPage('Booking History');
    } else if (path.includes('/parlor/dashboard') || path === '/parlor/dashboard') {
      setCurrentPage('Parlor Dashboard');
    }
    // Rental routes
    else if (path.includes('/rental/bookings') || path.includes('/rental-bookings') || path.includes('/bookings/rental')) {
      setCurrentPage('Rental Bookings');
    } else if (path.includes('/rental') || path.includes('/rentals')) {
      setCurrentPage('Rental Products');
    }
    // Wedding/vendor product and profile routes (fallbacks)
    else if (path.includes('/wedding/products') || path.includes('/my-products') || path === '/vendor/dashboard') {
      setCurrentPage('My Products');
    } else if (path.includes('/wedding/customize') || path.includes('/customize') ) {
      setCurrentPage('Customize Products');
    } else if (path.includes('/vendor/update-profile') || path === '/vendor/profile' || path.includes('/update-profile') || path.includes('/profile')) {
      setCurrentPage('Update Profile');
    } else if (path.includes('/add-product')) {
      setCurrentPage('Add Product');
    } else if (path.includes('/edit-product')) {
      setCurrentPage('Edit Product');
    } else if (path.includes('/view-product')) {
      setCurrentPage('View Product');
    } else {
      setCurrentPage('Dashboard');
    }
  }, [location]);

  // determine theme state locally when parent doesn't provide props
     const themeActive = typeof isDarkMode === 'boolean' ? isDarkMode : document.body.classList.contains('vendorDarkMode');

  const handleThemeToggle = () => {
    if (typeof onThemeToggle === 'function') {
      onThemeToggle();
      return;
    }
    // fallback: toggle body class and localStorage
    const currently = document.body.classList.contains('vendorDarkMode');
    if (currently) {
      document.body.classList.remove('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'false');
    } else {
      document.body.classList.add('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'true');
    }
  };

  const getProfileImage = () => {
    const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
    return vendorInfo.profilePicture
      ? `http://localhost:5000/uploads/vendorProfiles/${vendorInfo.profilePicture}`
      : 'https://i.pravatar.cc/40';
  };

  return (
    <div className={styles.topLayout}>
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
            </>
          )}
        </p>
      </div>
      
      <div className={styles.headerRight}>
        <button 
          className={styles.themeToggle}
             onClick={handleThemeToggle}
             title={themeActive ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
             {themeActive ? <FaSun /> : <FaMoon />}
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
                const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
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