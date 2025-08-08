import React from 'react';
// import AppointmentsSidebar from '../appointment/AppointmentsSidebar';
import styles from './WeddingHome.module.css';


import { WeddingNavbar } from './WeddingNavbar';
import WeddingFooter from './WeddingFooter';

export const WeddingHome = () => {
  return (
    <>
      <div className={styles.content}>
        <WeddingNavbar />

        {/* Hero Section */}
        <section className={`${styles.hero} ${styles['hero-main']}`}>
          <h1>Transform Your Beauty</h1>
          <p>Discover premium beauty services for your special day</p>
          <button type="button" className={styles['cta-button']}>
            Book Appointment
          </button>
        </section>

        

      </div>

      <WeddingFooter />
      {/* <AppointmentsSidebar /> */}
    </>
  );
};