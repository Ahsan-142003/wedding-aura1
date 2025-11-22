import React from 'react';
import styles from './OrderPlacedPopup.module.css';
import { FaCheckCircle } from 'react-icons/fa';

export default function OrderPlacedPopup({ onClose }) {
  return (
    <div className={styles.orderPopupOverlay}>
      <div className={styles.orderPopupContainer}>
        <FaCheckCircle className={styles.orderSuccessIcon} />
        <h2 className={styles.orderPopupTitle}>Thank you for your order!</h2>
        <p className={styles.orderPopupMessage}>Your order has been placed successfully. We appreciate your trust in us.</p>
        <button className={styles.orderPopupButton} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}