import React from 'react';
import AppointmentsSidebar from '../appointment/AppointmentsSidebar';
import styles from './ParlorHome.module.css';
import ParlorServices from './ParlorServices';
import Gigs from './Gigs';
import { Navbar as MainNavbar } from '../../MainPage/Navbar';
import ParlorFooter from './ParlorFooter';

export const ParlorHome = () => {
  return (
    <>
      <div className={styles.content}>
  <MainNavbar />

        {/* Hero Section */}
        <section className={`${styles.hero} ${styles['hero-main']}`}>
          <h1>Transform Your Beauty</h1>
          <p>Discover premium beauty services for your special day</p>
          <button type="button" className={styles['cta-button']}>
            Book Appointment
          </button>
        </section>

        {/* Parlor Services */}
        <ParlorServices />

        {/* Gigs Section */}
        <Gigs />
      </div>

      <ParlorFooter />
    <AppointmentsSidebar />
    </>
  );
};