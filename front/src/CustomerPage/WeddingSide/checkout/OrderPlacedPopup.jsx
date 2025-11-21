import React from 'react';
import styles from './OrderPlacedPopup.module.css';
import { FaCheckCircle } from 'react-icons/fa';

export default function OrderPlacedPopup({ onClose }) {
  return (
    <div className={styles.overlay}>
      <div className={styles.popup}>
        <FaCheckCircle className={styles.icon} />
        <h2>Thank you for your order!</h2>
        <p>Your order has been placed successfully. We appreciate your trust in us.</p>
        <button className={styles.closeBtn} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
