import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Navbar as MainNavbar } from '../../MainPage/Navbar';
import styles from './Confirmation.module.css';
import AppointmentsSidebar from './AppointmentsSidebar';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';

const Confirmation = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { booking, service } = state || {};

  if (!booking || !service) {
    navigate('/parlor/home');
    return null;
  }

  return (
    <>
  <MainNavbar />
      <div className={styles.container}>
        <div className={styles.confirmationCard}>
          <div className={styles.header}>
            <h1>Thank You for Your Appointment!</h1>
            <p>Your booking is pending confirmation from the parlor.</p>
          </div>

          <div className={styles.bookingDetails}>
            <h2>Booking Summary</h2>
            <div className={styles.detailItem}>
              <span>Service:</span>
              <span>{service.name}</span>
            </div>
            <div className={styles.detailItem}>
              <span>Date:</span>
              <span>{new Date(booking.date).toLocaleDateString()}</span>
            </div>
            <div className={styles.detailItem}>
              <span>Time:</span>
              <span>{booking.timeSlot}</span>
            </div>
            <div className={styles.detailItem}>
              <span>Price:</span>
              <span>Rs {service.price}</span>
            </div>
            <div className={styles.detailItem}>
              <span>Status:</span>
              <span className={styles.pendingStatus}>Pending Confirmation</span>
            </div>
          </div>

          <div className={styles.customerDetails}>
            <h2>Your Information</h2>
            <div className={styles.detailItem}>
              <span>Name:</span>
              <span>{booking.customerName}</span>
            </div>
            <div className={styles.detailItem}>
              <span>Phone:</span>
              <span>{booking.customerPhone}</span>
            </div>
            {booking.customerEmail && (
              <div className={styles.detailItem}>
                <span>Email:</span>
                <span>{booking.customerEmail}</span>
              </div>
            )}
          </div>

          <div className={styles.note}>
            <p>
              We'll contact you shortly to confirm your appointment. 
              You can check your booking status in your profile.
            </p>
          </div>

          <button 
            className={styles.homeButton}
            onClick={() => navigate('/parlor/home')}
          >
            Back to Home
          </button>
        </div>
      </div>
      <AppointmentsSidebar />
      <CartSidebar />
      <RentalSidebar />
      <CustomizeSidebar />
    </>
  );
};

export default Confirmation;

// Sidebars mounted so users can open cart/appointments from confirmation page