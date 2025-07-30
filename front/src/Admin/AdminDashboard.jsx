import React, { useState } from 'react';
import styles from './AdminDashboard.module.css';
import { FaUserCheck, FaUsers, FaChartLine, FaBars } from 'react-icons/fa';
import { NavLink, Outlet } from 'react-router-dom';

const AdminDashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className={styles.dashboardContainer}>
      {/* Left Sidebar - Always visible */}
      <div className={`${styles.sidebar} ${sidebarOpen ? styles.open : styles.closed}`}>
        <div className={styles.sidebarHeader}>
          <h3>Admin Panel</h3>
          <button onClick={toggleSidebar} className={styles.toggleButton}>
            <FaBars />
          </button>
        </div>
        
        <nav className={styles.navMenu}>
          <NavLink 
            to="/admin/vendors" 
            className={({isActive}) => 
              `${styles.navItem} ${isActive ? styles.active : ''}`
            }
          >
            <FaUserCheck className={styles.navIcon} />
            {sidebarOpen && <span>Pending Vendors</span>}
          </NavLink>
          


          
          <NavLink 
            to="/admin/all-vendors" 
            className={({isActive}) => 
              `${styles.navItem} ${isActive ? styles.active : ''}`
            }
          >
            <FaUsers className={styles.navIcon} />
            {sidebarOpen && <span>All Vendors</span>}
          </NavLink>
          
          <NavLink 
            to="/admin/revenue" 
            className={({isActive}) => 
              `${styles.navItem} ${isActive ? styles.active : ''}`
            }
          >
            <FaChartLine className={styles.navIcon} />
            {sidebarOpen && <span>Revenue Report</span>}
          </NavLink>
        </nav>
      </div>

      {/* Right Content Area - Shows the current page */}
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

export default AdminDashboard;