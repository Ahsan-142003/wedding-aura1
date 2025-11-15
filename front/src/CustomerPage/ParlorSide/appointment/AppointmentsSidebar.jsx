import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiCalendar } from 'react-icons/fi';
// import AppointmentServiceModal from './AppointmentServiceModal';
import styles from './AppointmentsSidebar.module.css';

const AppointmentsSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isRentalOpen, setIsRentalOpen] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  // const [modalService, setModalService] = useState(null);
  // const [modalError, setModalError] = useState('');

  // Fetch bookings (used to show count even when panel is closed)
  const fetchBookings = useCallback(async () => {
  const userData = localStorage.getItem('user');
    if (!userData) {
      setBookings([]);
      return;
    }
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
  }, []);

  // Fetch when panel opens
  useEffect(() => {
    if (isOpen) fetchBookings();
  }, [isOpen, fetchBookings]);

  // Initial fetch to populate the count and listen for updates
  useEffect(() => {
    fetchBookings();
    const handler = () => fetchBookings();
    window.addEventListener('bookings:updated', handler);
    return () => window.removeEventListener('bookings:updated', handler);
  }, [fetchBookings]);

  // Listen for cross-tab logout
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'token' || e.key === 'user') {
        const hasAuth = Boolean(localStorage.getItem('token') || localStorage.getItem('user'));
        if (!hasAuth) {
          // Logged out - clear bookings
          setBookings([]);
        } else {
          // Logged in - refetch bookings
          fetchBookings();
        }
      }
    };
    
    // Listen for same-tab logout event
    const onLogout = () => {
      setBookings([]);
    };
    
    window.addEventListener('storage', onStorage);
    window.addEventListener('auth:logout', onLogout);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('auth:logout', onLogout);
    };
  }, [fetchBookings]);

  // Poll auth state every 1s as a safety net
  useEffect(() => {
    const id = setInterval(() => {
      const hasAuth = Boolean(localStorage.getItem('token') || localStorage.getItem('user'));
      if (!hasAuth) {
        setBookings([]);
      }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  // Broadcast open/close events
  useEffect(() => {
    if (isOpen) {
      window.dispatchEvent(new Event('appointmentSidebar:open'));
    } else {
      window.dispatchEvent(new Event('appointmentSidebar:close'));
    }
  }, [isOpen]);

  // Listen for rental sidebar open/close (both on left side)
  useEffect(() => {
    const onRentalOpen = () => { setIsOpen(false); setIsRentalOpen(true); };
    const onRentalClose = () => { setIsRentalOpen(false); };
    window.addEventListener('rentalSidebar:open', onRentalOpen);
    window.addEventListener('rentalSidebar:close', onRentalClose);
    return () => {
      window.removeEventListener('rentalSidebar:open', onRentalOpen);
      window.removeEventListener('rentalSidebar:close', onRentalClose);
    };
  }, []);

  const formatDate = (dateString) => {
    const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  return (
    <>
      {/* Vertical tab when closed */}
      {!isOpen && !isRentalOpen && (
        <button
          type="button"
          className={styles.panelTrigger}
          onClick={toggleSidebar}
          aria-label={`Open appointments, ${bookings.length} appointment${bookings.length === 1 ? '' : 's'}`}
        >
          <FiCalendar className={styles.panelIcon} />
          <span className={styles.panelText}>Appointments ({bookings.length})</span>
        </button>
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
                onClick={() => {
                  setIsOpen(false);
                  navigate('/parlor/home');
                }}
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
                      View Service 
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default AppointmentsSidebar;