import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import styles from './Confirmation.module.css';
import { FaCheckCircle, FaCalendarAlt, FaClock, FaMapMarkerAlt, FaTag } from 'react-icons/fa';

const Confirmation = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { booking, service } = state || {};

  if (!booking || !service) {
    navigate('/');
    return null;
  }

  return (
    <div className={styles.confirmationContainer}>
      <div className={styles.confirmationCard}>
        <div className={styles.header}>
          <FaCheckCircle className={styles.checkIcon} />
          <h1>Appointment Confirmed!</h1>
          <p>Your booking has been successfully scheduled</p>
        </div>

        <div className={styles.bookingDetails}>
          <h2>Booking Details</h2>
          
          <div className={styles.detailItem}>
            <FaCalendarAlt className={styles.icon} />
            <div>
              <h3>Date</h3>
              <p>{new Date(booking.date).toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}</p>
            </div>
          </div>

          <div className={styles.detailItem}>
            <FaClock className={styles.icon} />
            <div>
              <h3>Time</h3>
              <p>{booking.time}</p>
            </div>
          </div>

          <div className={styles.detailItem}>
            <FaTag className={styles.icon} />
            <div>
              <h3>Service</h3>
              <p>{booking.serviceName}</p>
            </div>
          </div>

          <div className={styles.detailItem}>
            <FaMapMarkerAlt className={styles.icon} />
            <div>
              <h3>Location</h3>
              <p>{service.location}</p>
            </div>
          </div>
        </div>

        <div className={styles.customerInfo}>
          <h2>Your Information</h2>
          <div className={styles.infoGrid}>
            <div>
              <h3>Name</h3>
              <p>{booking.customerName}</p>
            </div>
            <div>
              <h3>Email</h3>
              <p>{booking.customerEmail}</p>
            </div>
            <div>
              <h3>Phone</h3>
              <p>{booking.customerPhone}</p>
            </div>
            <div>
              <h3>Total Amount</h3>
              <p>Rs {booking.price}</p>
            </div>
          </div>
        </div>

        <button 
          className={styles.homeButton}
          onClick={() => navigate('/')}
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default Confirmation;