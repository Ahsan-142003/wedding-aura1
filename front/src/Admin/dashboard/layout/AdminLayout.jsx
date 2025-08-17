import React, { useState } from 'react';
import styles from './AdminLayout.module.css';
import { FaBars } from 'react-icons/fa';
import { Outlet } from 'react-router-dom';
import AdminSidebar from '../../sidebar/AdminSidebar';

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className={`${styles.dashboardContainer} ${sidebarOpen ? '' : styles.collapsed}`}>
      <AdminSidebar sidebarOpen={sidebarOpen} toggleSidebar={toggleSidebar} />
      <div className={styles.mainContent}>
        <div className={styles.contentHeader}>
          <button onClick={toggleSidebar} className={styles.mobileToggle}>
            <FaBars />
          </button>
        </div>
        <div className={styles.content}>
          


          <Outlet /> {/* This shows the current page content */}
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;