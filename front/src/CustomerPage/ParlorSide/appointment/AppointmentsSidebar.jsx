import React, { useState } from 'react';
import styles from './AppointmentsSidebar.module.css';

const AppointmentsSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  return (
    <>
      {/* Vertical tab when closed */}
      {!isOpen && (
        <div className={styles.panelTrigger} onClick={toggleSidebar}>
          Appointments
        </div>
      )}

      {/* Sidebar when open */}
      {isOpen && (
        <div className={`${styles.appointmentsPanel} ${isOpen ? styles.appointmentsPanelOpen : ''}`}>
          <button 
            className={styles.panelCloseBtn} 
            onClick={toggleSidebar}
            aria-label="Close appointments panel"
          >
            ×
          </button>

          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>Your Appointments</h3>
          </div>

          <div className={styles.emptyState}>
            <p className={styles.emptyText}>No appointments scheduled</p>
            <button
              className={styles.bookNowBtn}
              onClick={() => window.location.href = '/parlor/home'}
            >
              Book Now
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AppointmentsSidebar;