import React from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/images/logo.png';
import styles from './Sidebar.module.css';

const Sidebar = () => {
  return (
    <aside className={styles.sidebar1}>
      <img src={logo} alt="Wedding Aura Logo" className={styles.logo} />

      <nav className={styles.navLinks}>
        <Link to="/wedding/dashboard" className={styles.link}>Dashboard</Link>
        <Link to="/wedding/services" className={styles.link}>Our Services</Link>
        <Link to="/wedding/orders" className={styles.link}>Orders</Link>
        <Link to="/clients" className={styles.link}>Clients</Link>
        <Link to="/revenue" className={styles.link}>Revenue</Link>
        <Link to="/settings" className={styles.link}>Settings</Link>

        <div>
          <button className={styles.logoutBtn}>Log Out</button>
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;
