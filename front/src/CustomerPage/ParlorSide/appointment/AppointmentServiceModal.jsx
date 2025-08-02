import React from 'react';
import styles from './AppointmentsSidebar.module.css';

const AppointmentServiceModal = ({ service, onClose }) => {
  if (!service) return null;
  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalContent}>
        <button className={styles.modalCloseBtn} onClick={onClose}>×</button>
        <h2>{service.name}</h2>
        {service.image && (
          <img src={service.image} alt={service.name} className={styles.modalImage} />
        )}
        <div className={styles.modalDetails}>
          <p><b>Category:</b> {service.category}</p>
          <p><b>Location:</b> {service.location}</p>
          <p><b>Duration:</b> {service.duration || 'Flexible'}</p>
          <p><b>Description:</b> {service.description}</p>
          <p><b>Price:</b> Rs. {service.price}</p>
        </div>
      </div>
    </div>
  );
};

export default AppointmentServiceModal;
