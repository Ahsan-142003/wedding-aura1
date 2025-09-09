// src/components/AdminSidebar/AdminSidebar.jsx
import React from 'react';
import styles from './AdminSidebar.module.css';
import { FaUserCheck, FaUsers, FaChartLine, FaBars, FaPlus } from 'react-icons/fa';
import { NavLink } from 'react-router-dom';

const AdminSidebar = ({ sidebarOpen, toggleSidebar }) => {
  return (
    <aside className={`${styles.sidebar} ${sidebarOpen ? styles.open : styles.closed}`}>
      <div className={styles.sidebarHeader}>
        <h3 className={styles.logo}>{sidebarOpen ? 'Admin Panel' : 'AP'}</h3>
        <button onClick={toggleSidebar} className={styles.toggleButton}>
          <FaBars />
        </button>
      </div>

      <nav className={styles.navMenu}>
        <NavLink 
          to="dashboard"
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
          end
        >
          <FaChartLine className={styles.navIcon} />
          {sidebarOpen && <span>Dashboard</span>}
        </NavLink>

        <NavLink 
          to="vendors"
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
          end
        >
          <FaUserCheck className={styles.navIcon} />
          {sidebarOpen && <span>Pending Vendors</span>}
        </NavLink>

        <NavLink 
          to="all-vendors"
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
          end
        >
          <FaUsers className={styles.navIcon} />
          {sidebarOpen && <span>All Vendors</span>}
        </NavLink>

        <NavLink 
          to="revenue"
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
          end
        >
          <FaChartLine className={styles.navIcon} />
          {sidebarOpen && <span>Revenue Report</span>}
        </NavLink>

        <NavLink 
          to="add-category"
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
          end
        >
          <FaPlus className={styles.navIcon} />
          {sidebarOpen && <span>Add Category</span>}
        </NavLink>
      </nav>
    </aside>
  );
};

export default AdminSidebar;
