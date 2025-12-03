// src/components/AdminSidebar/AdminSidebar.jsx
import React from 'react';
import styles from './AdminSidebar.module.css';
import { FaUserCheck, FaUsers, FaChartLine, FaBars, FaPlus, FaSignOutAlt, FaDollarSign } from 'react-icons/fa';
import { NavLink, useNavigate } from 'react-router-dom';

const AdminSidebar = ({ sidebarOpen, toggleSidebar }) => {
  const navigate = useNavigate();
  const logout = () => {
    try {
      localStorage.removeItem('adminToken');
      localStorage.removeItem('adminTokenExpiry');
    } catch (_) {}
    navigate('/admin/login', { replace: true });
  };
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

        {/* <NavLink 
          to="vendor-revenue"
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
          end
        >
          <FaDollarSign className={styles.navIcon} />
          {sidebarOpen && <span>Vendor Revenue</span>}
        </NavLink> */}

        <NavLink 
          to="add-category"
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
          end
        >
          <FaPlus className={styles.navIcon} />
          {sidebarOpen && <span>Add Category</span>}
        </NavLink>

        {/* Logout styled exactly like other nav items */}
        <button className={styles.navItem} onClick={logout}>
          <FaSignOutAlt className={styles.navIcon} />
          {sidebarOpen && <span>Logout</span>}
        </button>
      </nav>
    </aside>
  );
};

export default AdminSidebar;
