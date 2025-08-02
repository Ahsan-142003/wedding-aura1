import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentServiceModal from './AppointmentServiceModal';
import styles from './AppointmentsSidebar.module.css';

const AppointmentsSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [modalService, setModalService] = useState(null);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    const fetchBookings = async () => {
      const userData = localStorage.getItem('user');
      if (!userData) return;
      
      try {
        setLoading(true);
        const user = JSON.parse(userData);
        const response = await fetch(`http://localhost:5000/api/bookings/user/${user.email}`);
        const data = await response.json();
        setBookings(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error fetching bookings:', error);
      } finally {
        setLoading(false);
      }
    };

    if (isOpen) {
      fetchBookings();
    }
  }, [isOpen]);

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  const formatDate = (dateString) => {
    const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  const handleViewService = async (serviceId) => {
    try {
      setModalError('');
      setModalService(null);
      const res = await fetch(`http://localhost:5000/api/services/${serviceId}`);
      if (!res.ok) throw new Error('Service not found');
      const data = await res.json();
      setModalService(data);
    } catch (err) {
      setModalError('Service not found or deleted by admin.');
      setModalService(null);
    }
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

          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}></div>
              <p>Loading your appointments...</p>
            </div>
          ) : bookings.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.calendarIcon}>📅</div>
              <p className={styles.emptyText}>No appointments scheduled</p>
              <button
                className={styles.bookNowBtn}
                onClick={() => navigate('/parlor/home')}
              >
                Book Now
              </button>
            </div>
          ) : (
            <div className={styles.bookingsContainer}>
              <div className={styles.bookingsList}>
                {bookings.map((booking) => (
                  <div key={booking._id} className={styles.bookingCard}>
                    <div className={styles.bookingHeader}>
                      <h4 className={styles.serviceName}>{booking.serviceName}</h4>
                      <span className={`${styles.statusBadge} ${styles[booking.status.toLowerCase()]}`}>
                        {booking.status}
                      </span>
                    </div>
                    <div className={styles.bookingDetails}>
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Date:</span>
                        <span>{formatDate(booking.date)}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Time:</span>
                        <span>{booking.timeSlot}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Price:</span>
                        <span>Rs. {booking.price}</span>
                      </div>
                    </div>
                    <button
                      className={styles.viewServiceBtn}
                      onClick={() => navigate(`/appointment/${booking.serviceId}`)}
                    >
                      View Service Details
                    </button>
                  </div>
                ))}
              </div>
              {/* Modal for service details or error */}
              {modalService && (
                <AppointmentServiceModal service={modalService} onClose={() => setModalService(null)} />
              )}
              {modalError && (
                <div className={styles.modalError}>
                  <div className={styles.errorBox}>{modalError}</div>
                  <button className={styles.closeErrorBtn} onClick={() => setModalError('')}>Close</button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default AppointmentsSidebar;