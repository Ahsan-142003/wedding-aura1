import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import styles from './ManageSales.module.css';
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';
import RentalSales from './RentalSales';
import ProductSales from './ProductSales';
import CustomizeSales from './CustomizeSales';

const ManageSales = () => {
  const location = useLocation();
  const [page, setPage] = useState(location.state?.page === 'landing' ? null : (location.state?.page ?? null)); // null | 'product' | 'rental' | 'customize'
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    if (location && location.state && Object.prototype.hasOwnProperty.call(location.state, 'page')) {
      setPage(location.state.page === 'landing' ? null : location.state.page);
    }
  }, [location]);

  // Apply vendor dark mode on mount
  useEffect(() => {
    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') {
      setIsDarkMode(true);
      document.body.classList.add('vendorDarkMode');
    } else {
      setIsDarkMode(false);
      document.body.classList.remove('vendorDarkMode');
    }
  }, []);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.body.classList.add('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'true');
    } else {
      document.body.classList.remove('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'false');
    }
  };

  const topTitle = page === 'product' ? 'Product Sales' : page === 'rental' ? 'Rental Sales' : page === 'customize' ? 'Customization Sales' : 'Manage Sales';

  return (
    <div className={styles.salesDashboard}>
      <Sidebar />
      <div className={styles.salesContent}>
        <TopLayout title={topTitle} subtitle="Boost your revenue with strategic discounts and promotions" onThemeToggle={toggleDarkMode} isDarkMode={isDarkMode} />

        {/* Big navigation buttons to separate pages */}
        {!page && (
          <div className={styles.salesTabs}>
            <button className={`${styles.salesTab}`} onClick={() => setPage('product')}>
              <span className={styles.tabEmoji}>📦</span>
              Product Sales
            </button>
            <button className={`${styles.salesTab}`} onClick={() => setPage('rental')}>
              <span className={styles.tabEmoji}>🏠</span>
              Rental Sales
            </button>
            <button className={`${styles.salesTab}`} onClick={() => setPage('customize')}>
              <span className={styles.tabEmoji}>🎨</span>
              Customization Sales
            </button>
          </div>
        )}

        {/* Render selected page component (each page is in its own file) */}
        {page === 'rental' && <RentalSales onBack={() => setPage(null)} />}
        {page === 'product' && <ProductSales onBack={() => setPage(null)} />}
        {page === 'customize' && <CustomizeSales onBack={() => setPage(null)} />}

      </div>
    </div>
  );
};

export default ManageSales;