import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FiCalendar, FiUser, FiPhone, FiMail, FiCreditCard, FiPackage, FiArrowLeft, FiClock, FiUpload, FiDollarSign } from 'react-icons/fi';
import { Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import RentalSidebar from '../rental sidebar/RentalSidebar';
import styles from './RentalBookingDetails.module.css';

const RentalBookingDetails = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentProof, setPaymentProof] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    fetchBookingDetails();
    
    // Refresh booking every 5 minutes (timeout is 5 hours)
    const checkInterval = setInterval(() => {
      fetchBookingDetails();
    }, 300000); // 5 minutes

    return () => clearInterval(checkInterval);
  }, [bookingId]);

  const fetchBookingDetails = async () => {
    try {
      setLoading(true);
      setError('');
  const token = localStorage.getItem('token');
      if (!token) {
        setError('Please login to view booking details');
        setLoading(false);
        return;
      }

      const response = await axios.get(`http://localhost:5000/api/bookings/rental/mine`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const bookings = response.data || [];
      const currentBooking = bookings.find(b => b._id === bookingId);

      if (!currentBooking) {
        setError('Booking not found');
      } else {
        setBooking(currentBooking);
      }
    } catch (err) {
      console.error('Error fetching booking:', err);
      setError('Failed to load booking details');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  // Map backend statuses to display labels and badge colors (backend now stores friendly labels)
  const displayStatus = (status) => {
    if (status === 'Advance Requested') return 'Advance Payment Requested';
    return status || 'Pending';
  };

  const badgeClassFor = (status) => {
    switch (status) {
      case 'Confirmed':
        return `${styles.statusBadge} ${styles.statusConfirmed}`;
      case 'Cancelled':
        return `${styles.statusBadge} ${styles.statusCancelled}`;
      case 'Advance Requested':
      case 'Advance Payment Requested':
        return `${styles.statusBadge} ${styles.statusPending}`;
      default:
        return `${styles.statusBadge} ${styles.statusPending}`;
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Allow any image type; keep size check
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
      }

      setPaymentProof(file);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadProof = async () => {
    if (!paymentProof) {
      alert('Please select a payment proof image');
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('paymentProof', paymentProof);
      formData.append('bookingId', bookingId);

  const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/bookings/rental/upload-payment-proof', formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      setUploadSuccess(true);
      alert('Payment proof uploaded successfully!');
      fetchBookingDetails(); // Refresh booking data
    } catch (err) {
      console.error('Error uploading payment proof:', err);
      alert('Failed to upload payment proof. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className={styles.container}>
          <div className={styles.loading}>
            <div className={styles.spinner}></div>
            <p>Loading booking details...</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !booking) {
    return (
      <>
        <Navbar />
        <div className={styles.container}>
          <div className={styles.error}>
            <h2>Error</h2>
            <p>{error || 'Booking not found'}</p>
            <button onClick={() => navigate(-1)} className={styles.backButton}>
              <FiArrowLeft /> Go Back
            </button>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      {/* global/customer floating sidebars (cart, customize, appointments, rental) */}
      <CartSidebar />
      <CustomizeSidebar />
      <AppointmentsSidebar />
      <RentalSidebar />
      <div className={styles.container}>
        <div className={styles.header}>
          <button onClick={() => navigate(-1)} className={styles.backButton}>
            <FiArrowLeft /> Back to Bookings
          </button>
          <h1>Rental Booking Details</h1>
        </div>

        <div className={styles.detailsCard}>
          <div className={styles.statusHeader}>
            <span className={badgeClassFor(booking.status)}>
              {displayStatus(booking.status)}
            </span>
          </div>

          <div className={styles.section}>
            <h2><FiPackage /> Rental Information</h2>
            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <span className={styles.label}>Rental Name</span>
                <span className={styles.value}>{booking.rentalName || '—'}</span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.label}>Category</span>
                <span className={styles.value}>{booking.rentalCategory || '—'}</span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.label}>Quantity</span>
                <span className={styles.value}>{booking.quantity || 1}</span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.label}>Price</span>
                <span className={styles.value}>Rs. {booking.price || 0}</span>
              </div>
            </div>
          </div>

          <div className={styles.section}>
            <h2><FiCalendar /> Reservation Period</h2>
            <div className={styles.dateRange}>
              <div className={styles.dateBox}>
                <FiCalendar className={styles.dateIcon} />
                <div>
                  <span className={styles.dateLabel}>Start Date</span>
                  <span className={styles.dateValue}>{formatDate(booking.startDate)}</span>
                </div>
              </div>
              <div className={styles.dateArrow}>→</div>
              <div className={styles.dateBox}>
                <FiCalendar className={styles.dateIcon} />
                <div>
                  <span className={styles.dateLabel}>End Date</span>
                  <span className={styles.dateValue}>{formatDate(booking.endDate)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.section}>
            <h2><FiUser /> Customer Information</h2>
            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <FiUser className={styles.icon} />
                <div>
                  <span className={styles.label}>Full Name</span>
                  <span className={styles.value}>{booking.customerName || '—'}</span>
                </div>
              </div>
              <div className={styles.infoItem}>
                <FiMail className={styles.icon} />
                <div>
                  <span className={styles.label}>Email</span>
                  <span className={styles.value}>{booking.customerEmail || '—'}</span>
                </div>
              </div>
              <div className={styles.infoItem}>
                <FiPhone className={styles.icon} />
                <div>
                  <span className={styles.label}>Phone</span>
                  <span className={styles.value}>{booking.customerPhone || '—'}</span>
                </div>
              </div>
              <div className={styles.infoItem}>
                <FiCreditCard className={styles.icon} />
                <div>
                  <span className={styles.label}>CNIC</span>
                  <span className={styles.value}>{booking.cnic || '—'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.section}>
            <h2><FiClock /> Booking Timeline</h2>
            <div className={styles.infoItem}>
              <span className={styles.label}>Booked On</span>
              <span className={styles.value}>{formatDate(booking.createdAt)}</span>
            </div>
          </div>

          {(booking.status === 'Advance Requested' || booking.status === 'Advance Payment Requested' || booking.status === 'Pending') && (
            <div className={styles.section}>
              <h2><FiDollarSign /> Advance Payment</h2>
              
              {!booking.paymentProofImage && (
                <div className={styles.warningBox} style={{
                  backgroundColor: '#fff3cd',
                  border: '1px solid #ffc107',
                  padding: '1rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  color: '#856404'
                }}>
                  <strong>⚠️ Important:</strong> Please upload payment proof within 5 hours, otherwise your booking may be automatically cancelled and released to other customers.
                </div>
              )}
              
              <div className={styles.paymentInfo}>
                <div className={styles.advanceAmount}>
                  <span className={styles.advanceLabel}>Required Advance Payment:</span>
                  <span className={styles.advanceValue}>Rs. 1,000</span>
                </div>
                {!(booking.paymentProofImage || uploadSuccess) && (
                  <p className={styles.paymentInstructions}>
                    Upload any image as payment proof (JPG, PNG, WEBP, HEIC, etc.). Max size 5MB.
                  </p>
                )}

                <div className={styles.uploadSection}>
                  {(booking.paymentProofImage || uploadSuccess) ? (
                    <div className={styles.successMessage}>
                      ✓ Payment proof uploaded successfully! Waiting for vendor confirmation.
                    </div>
                  ) : (
                    <>
                      <div className={styles.fileInputWrapper}>
                        <input
                          type="file"
                          id="paymentProof"
                          accept="image/*"
                          onChange={handleFileChange}
                          className={styles.fileInput}
                        />
                        <label htmlFor="paymentProof" className={styles.fileLabel}>
                          <FiUpload /> Choose Payment Proof Image
                        </label>
                      </div>

                      {previewUrl && (
                        <div className={styles.imagePreview}>
                          <img src={previewUrl} alt="Payment proof preview" />
                          <button 
                            onClick={() => { setPaymentProof(null); setPreviewUrl(null); }}
                            className={styles.removeImageBtn}
                          >
                            Remove
                          </button>
                        </div>
                      )}

                      {paymentProof && (
                        <button
                          onClick={handleUploadProof}
                          disabled={uploading}
                          className={styles.uploadBtn}
                        >
                          {uploading ? 'Uploading...' : 'Submit Payment Proof'}
                        </button>
                      )}
                      {/* Cancel booking button - customer can cancel their advance/pending booking */}
                      <button
                        onClick={async () => {
                          if (!window.confirm('Are you sure you want to cancel this booking?')) return;
                          try {
                            setCanceling(true);
                            const token = localStorage.getItem('token');
                            await axios.put(`http://localhost:5000/api/bookings/rental/${bookingId}/status`, { status: 'Cancelled' }, {
                              headers: { Authorization: `Bearer ${token}` }
                            });
                            alert('Booking cancelled. The next booking (if any) will be promoted for advance payment.');
                            fetchBookingDetails();
                          } catch (err) {
                            console.error('Cancel booking error:', err);
                            alert('Failed to cancel booking. Please try again.');
                          } finally {
                            setCanceling(false);
                          }
                        }}
                        disabled={canceling}
                        className={styles.cancelBtn}
                      >
                        {canceling ? 'Cancelling...' : 'Cancel Booking'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {booking.status === 'Confirmed' && (
            <div className={styles.section}>
              <h2><FiDollarSign /> Payment Status</h2>
              <div className={styles.paymentConfirmed}>
                <span className={styles.confirmedIcon}>✓</span>
                <p>Advance payment confirmed by vendor. Your booking is confirmed!</p>
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
};

export default RentalBookingDetails;
