import React, { useState, useEffect } from 'react';
import AppointmentsSidebar from '../appointment/AppointmentsSidebar';
import styles from './ParlorHome.module.css';
import ParlorServices from './ParlorServices';
import Gigs from './Gigs';
import { Navbar as MainNavbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
// Correct RentalSidebar import path (previously pointed to customization sidebar)
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';

export const ParlorHome = () => {
  const [darkMode, setDarkMode] = useState(false);

  // Sync dark mode with Navbar (no index.css changes)
  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') setDarkMode(true);
    const handler = (e) => {
      if (e && e.detail && typeof e.detail.dark === 'boolean') {
        setDarkMode(e.detail.dark);
      }
    };
    window.addEventListener('themeChange', handler);
    return () => window.removeEventListener('themeChange', handler);
  }, []);

  return (
    <>
      <div className={`${styles.content} ${darkMode ? 'darkMode' : ''}`}>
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

  <Footer />
  <AppointmentsSidebar />
  <CartSidebar />
  <RentalSidebar />
  <CustomizeSidebar />
    </>
  );
};