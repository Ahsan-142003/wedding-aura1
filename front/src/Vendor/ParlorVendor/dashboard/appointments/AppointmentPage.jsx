
import React from 'react';
import styles from './AppointmentPage.module.css';
import Sidebar from '../../sidebar/Sidebar';

const AppointmentPage = () => {
  return (
    <div className={styles.containerGrid}>
      <div className={styles.sidebarWrapper}>
        <Sidebar />
      </div>
      <main className={styles.mainContent}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h2>Appointments</h2>
          </div>
          <div className={styles.userInfo}>
            <img src="https://i.pravatar.cc/40" alt="Vendor" className={styles.userAvatar} />
            <span className={styles.userName}>Vendor</span>
          </div>
        </div>

        {/* Filters, actions, etc. can be added here if needed */}
        <div className={styles.placeholder}>
          Main content goes here. You can add appointment details, tables, etc.
        </div>
      </main>
    </div>
  );
};

export default AppointmentPage;
