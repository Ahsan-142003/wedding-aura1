import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiKey } from 'react-icons/fi';
import styles from './RentalSidebar.module.css';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';

const RentalSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isAppointmentOpen, setIsAppointmentOpen] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const fetchBookings = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setBookings([]);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/api/bookings/rental/mine`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setBookings(Array.isArray(data) ? data : []);
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        setBookings([]);
      } else {
        try {
          const errBody = await response.json();
          console.error('Failed to fetch rental bookings:', response.status, errBody);
        } catch (errJson) {
          console.error('Failed to fetch rental bookings:', response.status);
        }
      }
    } catch (error) {
      console.error('Error fetching rental bookings:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) fetchBookings();
  }, [isOpen, fetchBookings]);

  useEffect(() => {
    fetchBookings();
    const handler = () => fetchBookings();
    window.addEventListener('rentalBookings:updated', handler);
    return () => window.removeEventListener('rentalBookings:updated', handler);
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

  useEffect(() => {
    const openHandler = () => setIsOpen(true);
    window.addEventListener('rentalBookings:open', openHandler);
    return () => window.removeEventListener('rentalBookings:open', openHandler);
  }, []);

  const toggleSidebar = () => {
    setIsOpen((prev) => !prev);
  };

  // Broadcast open/close so other floating tags (e.g., Customize) can hide while rental is open
  useEffect(() => {
    if (isOpen) {
      window.dispatchEvent(new Event('rentalSidebar:open'));
    } else {
      window.dispatchEvent(new Event('rentalSidebar:close'));
    }
  }, [isOpen]);

  // Listen for appointment sidebar open/close (both on left side)
  useEffect(() => {
    const onAppointmentOpen = () => { setIsOpen(false); setIsAppointmentOpen(true); };
    const onAppointmentClose = () => { setIsAppointmentOpen(false); };
    window.addEventListener('appointmentSidebar:open', onAppointmentOpen);
    window.addEventListener('appointmentSidebar:close', onAppointmentClose);
    return () => {
      window.removeEventListener('appointmentSidebar:open', onAppointmentOpen);
      window.removeEventListener('appointmentSidebar:close', onAppointmentClose);
    };
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (err) {
      return dateString;
    }
  };

  const handleViewRental = (booking) => {
    const bookingId = booking?._id;
    if (!bookingId) return;
    navigate(`/rental/booking/${bookingId}`);
  };

  // Map backend status to display label and css modifier (backend now stores friendly labels)
  const displayStatus = (status) => {
    if (status === 'Advance Requested') return 'Advance Payment Requested';
    if (status === 'Completed') return 'Completed';
    return status || 'Pending';
  };

  const badgeClass = (status) => {
    // Backend stores friendly labels; map to CSS classes
    if (status === 'Confirmed') return `${styles.statusBadge} ${styles.confirmed}`; // final confirmed (green)
    if (status === 'Completed') return `${styles.statusBadge} ${styles.completed}`;
    if (status === 'Cancelled') return `${styles.statusBadge} ${styles.cancelled}`;
    if (status === 'Advance Requested' || status === 'Advance Payment Requested') return `${styles.statusBadge} ${styles.pending}`; // advance requested -> pending style
    return `${styles.statusBadge} ${styles.pending}`;
  };

  const activeCount = bookings.length || 0;
  const isAuthenticated = Boolean(localStorage.getItem('token'));

  return (
    <>
      {!isOpen && !isAppointmentOpen && (
        <button
          type="button"
          className={styles.panelTrigger}
          onClick={toggleSidebar}
          aria-label={`Open rental bookings, ${activeCount} booking${activeCount === 1 ? '' : 's'}`}
        >
          <FiKey className={styles.panelIcon} />
          <span className={styles.panelText}>Rentals ({activeCount})</span>
        </button>
      )}

      {isOpen && (
        <div className={`${styles.rentalPanel} ${isOpen ? styles.rentalPanelOpen : ''}`}>
          <button
            className={styles.panelCloseBtn}
            onClick={toggleSidebar}
            aria-label="Close rental bookings panel"
          >
            ×
          </button>

          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>Your Rental Bookings</h3>
            <p className={styles.panelSubtitle}>Track reservation windows and statuses in one place</p>
          </div>

          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}></div>
              <p>Loading your rentals...</p>
            </div>
          ) : !isAuthenticated ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🔐</div>
              <p className={styles.emptyText}>Log in to view your rental bookings</p>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => {
                  setIsOpen(false);
                  navigate('/login');
                }}
              >
                Go to Login
              </button>
            </div>
          ) : bookings.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🎀</div>
              <p className={styles.emptyText}>No rental bookings yet</p>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => {
                  setIsOpen(false);
                  navigate('/rental/home');
                }}
              >
                Explore Rentals
              </button>
            </div>
          ) : (
            <div className={styles.bookingsContainer}>
              <div className={styles.bookingsList}>
                {bookings.map((booking) => (
                  <div key={booking._id || `${booking.rentalId}-${booking.startDate}`} className={styles.bookingCard}>
                    <div className={styles.bookingHeader}>
                      <h4 className={styles.rentalName}>{booking.rentalName || 'Rental Item'}</h4>
                      <span className={badgeClass(booking.status)}>
                        {displayStatus(booking.status)}
                      </span>
                    </div>
                    <div className={styles.bookingDetails}>
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Duration</span>
                        <span className={styles.detailValue}>{formatDate(booking.startDate)} – {formatDate(booking.endDate)}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Quantity</span>
                        <span className={styles.detailValue}>{booking.quantity || 1}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Price</span>
                        <span className={styles.detailValue}>Rs. {booking.price != null ? booking.price : '—'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Booked</span>
                        <span className={styles.detailValue}>{formatDate(booking.createdAt)}</span>
                      </div>
                    </div>
                    {(booking.status === 'Advance Requested' || booking.status === 'Advance Payment Requested') && (
                      <button
                        type="button"
                        className={styles.viewBookingBtn}
                        onClick={() => handleViewRental(booking)}
                      >
                        Proceed to Payment
                      </button>
                    )}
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

export default RentalSidebar;
