import React, { useState, useEffect } from 'react';
import styles from './AdminLayout.module.css';
import { FaBars, FaMoon, FaSun } from 'react-icons/fa';
import { Outlet } from 'react-router-dom';
import AdminSidebar from '../../sidebar/AdminSidebar';
import '../../admin-dark-theme.css'; // Import global admin dark theme styles

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('adminTheme') === 'dark';
    }
    return false;
  });

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  useEffect(() => {
    const body = document.body;
    if (darkMode) {
      body.classList.add('darkMode');
      localStorage.setItem('adminTheme', 'dark');
    } else {
      body.classList.remove('darkMode');
      localStorage.setItem('adminTheme', 'light');
    }
  }, [darkMode]);

  const toggleTheme = () => setDarkMode(prev => !prev);

  return (
    <div className={`${styles.dashboardContainer} ${sidebarOpen ? '' : styles.collapsed}`}>
      <AdminSidebar sidebarOpen={sidebarOpen} toggleSidebar={toggleSidebar} />
      <div className={styles.mainContent}>
        <div className={styles.contentHeader}>
          <button onClick={toggleSidebar} className={styles.mobileToggle}>
            <FaBars />
          </button>
          <div className={styles.headerActions}>
            <button onClick={toggleTheme} className={styles.themeToggle} title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
              {darkMode ? <FaSun /> : <FaMoon />}
            </button>
          </div>
        </div>
        <div className={styles.content}>
          <Outlet /> {/* This shows the current page content */}
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;