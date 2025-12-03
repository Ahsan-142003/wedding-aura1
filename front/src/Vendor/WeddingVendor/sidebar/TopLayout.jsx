import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaMoon, FaSun } from 'react-icons/fa';
import { FiRefreshCw } from 'react-icons/fi';
import styles from './TopLayout.module.css';

const TopLayout = ({ onThemeToggle, isDarkMode, title, subtitle }) => {
  const [currentPage, setCurrentPage] = useState('');
  const [vendorName, setVendorName] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Always get vendor info from localStorage so the name renders
    const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
    const name = (vendorInfo.firstName || vendorInfo.lastName)
      ? `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim()
      : (vendorInfo.name || 'Wedding Vendor');
    setVendorName(name);

    // If an explicit title prop is provided, use it for the page title
    if (title) {
      setCurrentPage(title);
      return;
    }

    // Set current page based on route
    const path = location.pathname;
    // Vendor dashboard / wedding vendor routes
    if (path.includes('/wedding/products') || path.includes('/my-products') || path === '/vendor/dashboard') {
      setCurrentPage('My Products');
    } else if (path.includes('/wedding/customize') || path.includes('/customize') ) {
      setCurrentPage('Customize Products');
    } else if (path.includes('/vendor/update-profile') || path === '/vendor/profile' || path.includes('/update-profile')) {
      setCurrentPage('Update Profile');
    } else if (path.includes('/add-rental')) {
      setCurrentPage('Add Rental Product');
    } else if (path.includes('/edit-rental')) {
      setCurrentPage('Edit Rental Product');
    } else if (path.includes('/add-product')) {
      setCurrentPage('Add Product');
    } else if (path.includes('/edit-product')) {
      setCurrentPage('Edit Product');
    } else if (path.includes('/view-product')) {
      setCurrentPage('View Product');
    } else if (path.includes('/rental/bookings') || path.includes('/rental-bookings') || path.includes('/bookings/rental')) {
      setCurrentPage('Rental Bookings');
    } else if (path.includes('/rental') || path.includes('/rentals')) {
      setCurrentPage('Rental Products');
    } else if (path.includes('/product-orders') || path.includes('/orders/product')) {
      setCurrentPage('Product Orders');
    } else if (path.includes('/customization-orders') || path.includes('/orders/customization')) {
      setCurrentPage('Customization Orders');
    } else if (path.includes('/profile')) {
      // fallback for any other profile routes
      setCurrentPage('Update Profile');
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
          {subtitle !== undefined ? (
            subtitle
          ) : (
            <>
              {currentPage === 'My Products' && 'Manage your product inventory'}
              {currentPage === 'Customize Products' && 'Manage your customizations'}
              {currentPage === 'Add Product' && 'Add a new product to your inventory'}
              {currentPage === 'Add Rental Product' && 'Create a new rental item for your inventory'}
              {currentPage === 'Edit Rental Product' && 'Update your rental item details'}
              {currentPage === 'Edit Product' && 'Edit product details'}
              {currentPage === 'View Product' && 'View product details'}
              {currentPage === 'Product Orders' && 'Manage your product orders and deliveries'}
              {currentPage === 'Customization Orders' && 'Manage your customization requests and orders'}
              {currentPage === 'Update Profile' && 'Edit your vendor profile information'}
              {currentPage === 'Dashboard' && 'Overview of your business'}
            </>
          )}
        </p>
      </div>
      
      <div className={styles.headerRight}>
        <button
          className={styles.toplayoutRefresh}
          onClick={() => {
            if (typeof window !== 'undefined') window.location.reload();
          }}
          title="Refresh"
        >
          <FiRefreshCw />
          <span className={styles.refreshLabel}>Refresh</span>
        </button>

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