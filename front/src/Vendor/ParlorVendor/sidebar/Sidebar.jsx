import React from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/images/logo.png';
import styles from './Sidebar.module.css';

import { useNavigate } from 'react-router-dom';

const Sidebar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    // Only remove vendor-specific keys to avoid affecting customer session
    localStorage.removeItem('vendorInfo');
    localStorage.removeItem('vendorToken');
    // Reset vendor dark mode so login page uses default theme
    localStorage.removeItem('vendorDarkMode');
    if (typeof document !== 'undefined') {
      document.body.classList.remove('vendorDarkMode');
    }
    navigate('/vendor/login'); 
  };

  return (
    <aside className={styles.sidebar1}>
      <img src={logo} alt="Wedding Aura Logo" className={styles.logo} />

      <nav id="vendorSidebarNav" className={`${styles.navLinks} ${styles.sidebarScrollbar}`}>
         <Link to="/parlor/dashboard" className={styles.link}>Dashboard</Link>
         <Link to="/revenue" className={styles.link}>Revenue</Link>
        
        <Link to="/parlor/services" className={styles.link}>Services</Link>
        <Link to="/parlor/manage-sales" state={{ page: 'service' }} className={styles.link}>Manage Sales</Link>
        <Link to="/parlor/appointments" className={styles.link}>Appointments</Link>
       <Link to="/revenue" className={styles.link}>Revenue</Link>

        <Link to="/parlor/profile" className={styles.link}>Profile</Link>
        <Link to="/vendor/terms-and-policy" className={styles.link}>Terms & Policy</Link>
        {/* <Link to="/clients" className={styles.link}>Clients</Link> */}
        

        <div>
          <button className={styles.logoutBtn} onClick={handleLogout}>Log Out</button>
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;
