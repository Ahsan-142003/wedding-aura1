import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FaMoon, FaSun } from 'react-icons/fa';
import styles from './TopLayout.module.css';

const TopLayout = ({ onThemeToggle, isDarkMode }) => {
  const [currentPage, setCurrentPage] = useState('');
  const [vendorName, setVendorName] = useState('');
  const location = useLocation();

  useEffect(() => {
    // Get vendor info from localStorage
    const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
    const name = vendorInfo.firstName || vendorInfo.lastName
      ? `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim()
      : 'Wedding Vendor';
    setVendorName(name);

    // Set current page based on route
    const path = location.pathname;
    if (path.includes('/my-products') || path === '/vendor/dashboard') {
      setCurrentPage('Manage Products');
    } else if (path.includes('/add-product')) {
      setCurrentPage('Add Product');
    } else if (path.includes('/edit-product')) {
      setCurrentPage('Edit Product');
    } else if (path.includes('/view-product')) {
      setCurrentPage('View Product');
    } else if (path.includes('/profile')) {
      setCurrentPage('My Profile');
    } else {
      setCurrentPage('Dashboard');
    }
  }, [location]);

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
          {currentPage === 'Manage Products' && 'Manage your product inventory'}
          {currentPage === 'Add Product' && 'Add a new product to your inventory'}
          {currentPage === 'Edit Product' && 'Edit product details'}
          {currentPage === 'View Product' && 'View product details'}
          {currentPage === 'My Profile' && 'Manage your vendor profile'}
          {currentPage === 'Dashboard' && 'Overview of your business'}
        </p>
      </div>
      
      <div className={styles.headerRight}>
        <button 
          className={styles.themeToggle}
          onClick={onThemeToggle}
          title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDarkMode ? <FaSun /> : <FaMoon />}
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
              onClick={() => window.location.href = '/vendor/profile'}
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