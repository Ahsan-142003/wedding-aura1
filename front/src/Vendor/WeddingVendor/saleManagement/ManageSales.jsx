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

  useEffect(() => {
    if (location && location.state && Object.prototype.hasOwnProperty.call(location.state, 'page')) {
      setPage(location.state.page === 'landing' ? null : location.state.page);
    }
  }, [location]);
  return (
    <div className={styles.salesDashboard}>
      <Sidebar />
      <div className={styles.salesContent}>
        <TopLayout onThemeToggle={() => {}} isDarkMode={false} />
        <div className={styles.salesHeader}>
          <h1 className={styles.salesTitle}>
            {page === 'product' ? 'Product Sales' : page === 'rental' ? 'Rental Sales' : page === 'customize' ? 'Customization Sales' : 'Manage Sales'}
          </h1>
          <p className={styles.salesSubtitle}>Boost your revenue with strategic discounts and promotions</p>
        </div>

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