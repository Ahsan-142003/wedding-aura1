import React, { useState, useEffect } from 'react';
import styles from './ParlorManageSales.module.css';
import Sidebar from '../sidebar/Sidebar';
import ParlorServiceSales from './ParlorServiceSales';
import { useLocation } from 'react-router-dom';

const ParlorManageSales = () => {
  const location = useLocation();
  const [page, setPage] = useState(null); // null or 'service'

  useEffect(() => {
    if (location && location.state && Object.prototype.hasOwnProperty.call(location.state, 'page')) {
      setPage(location.state.page === 'landing' ? null : location.state.page);
    }
  }, [location]);

  return (
    <div className={styles.salesDashboard}>
      <Sidebar />
      <div className={styles.salesContent}>
        <div className={styles.salesHeader}>
          <h1 className={styles.salesTitle}>{page === 'service' ? 'Service Sales' : 'Manage Sales'}</h1>
          <p className={styles.salesSubtitle}>Create and manage discounts for your parlor services</p>
        </div>

        {!page && (
          <div className={styles.salesTabs}>
            <button className={styles.salesTab} onClick={() => setPage('service')}>
              <span className={styles.tabEmoji}>🎨</span>
              Service Sales
            </button>
          </div>
        )}

        {page === 'service' && <ParlorServiceSales onBack={() => setPage(null)} />}
      </div>
    </div>
  );
};

export default ParlorManageSales;
