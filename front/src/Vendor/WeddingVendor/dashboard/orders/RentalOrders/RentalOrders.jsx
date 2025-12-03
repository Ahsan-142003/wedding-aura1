import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { FiRefreshCw, FiSearch, FiAlertCircle, FiCalendar, FiClock } from 'react-icons/fi';
import { FaMoon, FaSun, FaBoxOpen, FaCheck } from 'react-icons/fa';
import Sidebar from '../../../sidebar/Sidebar';
import TopLayout from '../../../sidebar/TopLayout';
import styles from './RentalOrders.module.css';
import ProductOrderStyle from '../ProductOrders/ProductOrders.module.css'; // Import for stats styling

// Map status semantics: backend now stores friendly labels directly
const statusClass = (status) => {
  switch (status) {
    case 'Confirmed': return `${styles.statusBadge} ${styles.statusConfirmed}`; // final confirmed
    case 'Cancelled': return `${styles.statusBadge} ${styles.statusCancelled}`;
    case 'Completed': return `${styles.statusBadge} ${styles.statusCompleted}`;
    case 'Advance Requested':
    case 'Advance Payment Requested': return `${styles.statusBadge} ${styles.statusPending}`; // advance requested
    default: return `${styles.statusBadge} ${styles.statusPending}`; // initial pending
  }
};

const statusLabel = (status) => {
  if (status === 'Advance Requested') return 'Advance Payment Requested';
  if (status === 'Completed') return 'Completed';
  return status || 'Pending';
};

// Date formatter
const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const RentalOrders = () => {
      // Mark all confirmed bookings for the current product as returned
      const handleMarkAsReturned = async () => {
        const bookingsForProduct = groupedByProduct[productNames[visibleProductIdx]];
        const confirmedBookings = bookingsForProduct.filter(b => b.status === 'Confirmed');
        if (confirmedBookings.length === 0) return;
        setActionLoading(true);
        try {
          // Mark each confirmed booking as returned
          for (const booking of confirmedBookings) {
            await axios.put(`http://localhost:5000/api/bookings/rental/${booking._id}/return`);
          }
          await fetchVendorRentalBookings();
          alert('Returned and marked as completed!');
        } catch (err) {
          alert('Failed to mark as returned.');
        } finally {
          setActionLoading(false);
        }
      };
    // Track which product section is currently visible
    const [visibleProductIdx, setVisibleProductIdx] = useState(0);
  const [bookings, setBookings] = useState([]); // rental bookings for vendor's rentals
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [confirmDialog, setConfirmDialog] = useState(null); // {id, action}
  const [actionLoading, setActionLoading] = useState(false);
  const [detailsModal, setDetailsModal] = useState(null); // booking object to show in modal
  const [imageModal, setImageModal] = useState(null); // full-size image URL
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return localStorage.getItem('vendorDarkMode') === 'true';
    } catch (e) {
      return false;
    }
  });

  // Statistics calculation
  const getOrderStatistics = () => {
    return bookings.reduce((stats, booking) => {
      stats.total++;
      if (booking.status === 'Pending') stats.pending++;
      if (booking.status === 'Advance Payment Requested' || booking.status === 'Advance Requested') stats.accepted++;
      if (booking.status === 'Confirmed') stats.delivered++;
      if (booking.status === 'Completed') stats.completed++;
      if (booking.status === 'Cancelled') stats.cancelled++;
      return stats;
    }, { total: 0, pending: 0, accepted: 0, delivered: 0, completed: 0, cancelled: 0 });
  };

  const calculateTotalRevenue = () => {
    return bookings.reduce((total, booking) => {
      if (booking.status === 'Completed') {
        return total + (booking.price * (booking.duration || 1));
      }
      return total;
    }, 0);
  };

  // We need vendor rentals first to map vendorId
  const fetchVendorRentalBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
      if (!vendorInfo?._id) {
        setError('Vendor not logged in');
        setLoading(false);
        return;
      }
         // Directly fetch rental bookings for this vendor (backend filters by vendorId)
         const allRes = await axios.get(`http://localhost:5000/api/bookings/rental/all?vendorId=${vendorInfo._id}`);
         const rentalBookings = Array.isArray(allRes.data) ? allRes.data : [];
         setBookings(rentalBookings.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (err) {
      console.error('Failed loading bookings', err);
      setError('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Apply vendor dark mode
    try {
      const saved = localStorage.getItem('vendorDarkMode') === 'true';
      if (saved) {
        document.body.classList.add('vendorDarkMode');
      } else {
        document.body.classList.remove('vendorDarkMode');
      }
    } catch (error) {
      console.error('Failed to apply theme:', error);
    }

    fetchVendorRentalBookings();
    
  // Auto-cancel check (server also runs scheduler); refresh list every 5 minutes (5h timeout)
    const autoCancelInterval = setInterval(async () => {
      try {
        await axios.post('http://localhost:5000/api/bookings/rental/auto-cancel-expired');
        // Refresh the list after auto-cancellation
        fetchVendorRentalBookings();
      } catch (err) {
        console.error('Auto-cancel check failed:', err);
      }
  }, 300000); // Check every 5 minutes

    return () => clearInterval(autoCancelInterval);
  }, [fetchVendorRentalBookings]);

  const toggleDarkMode = () => {
    setIsDarkMode(prevMode => {
      const newMode = !prevMode;
      try {
        localStorage.setItem('vendorDarkMode', newMode.toString());
        if (newMode) {
          document.body.classList.add('vendorDarkMode');
        } else {
          document.body.classList.remove('vendorDarkMode');
        }
      } catch (error) {
        console.error('Failed to toggle theme:', error);
      }
      return newMode;
    });
  };

  // Filter bookings as before
  const filtered = bookings.filter(b => {
    const matchesSearch = !search || (
      b.customerName?.toLowerCase().includes(search.toLowerCase()) ||
      b.customerEmail?.toLowerCase().includes(search.toLowerCase()) ||
      b.rentalName?.toLowerCase().includes(search.toLowerCase())
    );
    const matchesStatus =
      statusFilter === 'All' ||
      b.status === statusFilter ||
      (statusFilter === 'Advance Payment Requested' && b.status === 'Advance Requested');
    return matchesSearch && matchesStatus;
  });

  // Group filtered bookings by rentalName
  const groupedByProduct = filtered.reduce((acc, booking) => {
    const key = booking.rentalName || 'Other';
    if (!acc[key]) acc[key] = [];
    acc[key].push(booking);
    return acc;
  }, {});

  // Pagination: apply per product section (optional, here we show all per product)
  const productNamesUnsorted = Object.keys(groupedByProduct);
  // Order product sections by earliest booking creation date (oldest product first)
  const productNames = productNamesUnsorted.slice().sort((a, b) => {
    const aDates = (groupedByProduct[a] || []).map(x => new Date(x.createdAt).getTime()).filter(Boolean);
    const bDates = (groupedByProduct[b] || []).map(x => new Date(x.createdAt).getTime()).filter(Boolean);
    const aMin = aDates.length ? Math.min(...aDates) : Infinity;
    const bMin = bDates.length ? Math.min(...bDates) : Infinity;
    return aMin - bMin;
  });
  const totalProductSections = productNames.length;

  // Keep visible index within bounds if product list changes
  useEffect(() => {
    if (visibleProductIdx >= totalProductSections && totalProductSections > 0) {
      setVisibleProductIdx(0);
    }
  }, [totalProductSections]);

  // NOTE: vendor should not initiate advance-payment requests. First customer should upload payment proof from booking details.
  // The UI therefore does not provide an "Advance Payment Request" action to vendors.

  const openDialog = (id, action) => setConfirmDialog({ id, action });
  const closeDialog = () => setConfirmDialog(null);
  const openDetailsModal = (booking) => setDetailsModal(booking);
  const closeDetailsModal = () => setDetailsModal(null);
  const openImageModal = (imageUrl) => setImageModal(imageUrl);
  const closeImageModal = () => setImageModal(null);

  const performAction = async () => {
    if (!confirmDialog) return;
    const { id, action } = confirmDialog;
    setActionLoading(true);
    try {
      // Map actions to friendly status labels stored in DB
      let newStatus;
  if (action === 'confirm') newStatus = 'Advance Payment Requested';
      else if (action === 'complete') newStatus = 'Confirmed';
      else if (action === 'cancel') newStatus = 'Cancelled';
      else newStatus = 'Pending';

      const res = await axios.put(`http://localhost:5000/api/bookings/rental/${id}/status`, { status: newStatus });
      const updated = res.data?.booking;
      setBookings(prev => prev.map(b => b._id === id ? { ...b, ...updated } : b));
      closeDialog();
      
      // Refresh the list to ensure we have the latest data
      await fetchVendorRentalBookings();
      
      if (action === 'complete') {
        alert('Booking confirmed successfully!');
      } else if (action === 'confirm') {
        alert('Advance payment request sent successfully!');
      }
    } catch (err) {
      console.error('Status update error', err);
      const errorMsg = err?.response?.data?.error || 'Action failed';
      
      if (err?.response?.status === 409 && action === 'complete') {
        // Confirm booking conflict
        alert(`Cannot Confirm Booking\n\n${errorMsg}\n\nThis rental is already confirmed for another customer during these dates. Please cancel one of the conflicting bookings first.`);
      } else {
        alert(`Action failed: ${errorMsg}`);
      }
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className={`${ProductOrderStyle.productDashboardContainer} ${isDarkMode ? ProductOrderStyle.darkTheme : ''}`}>
      <div className={ProductOrderStyle.productSidebarSection}><Sidebar /></div>
      <main className={ProductOrderStyle.productMainSection}>
        {/* Back Button */}
        <button
          style={{
            marginBottom: '1.2rem',
            background: '#6f42c1',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: '0.5rem 1.2rem',
            fontWeight: 600,
            fontSize: '1rem',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(111,66,193,0.08)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
          onClick={() => window.history.back()}
        >
          <span style={{fontSize: '1.2rem', lineHeight: 1, display: 'inline-block', transform: 'translateY(1px)'}}>&larr;</span>
          Back to Orders
        </button>

        <TopLayout onThemeToggle={toggleDarkMode} isDarkMode={isDarkMode} />

        {/* Statistics Section */}
        <div className={ProductOrderStyle.productStatsGrid}>
          <div className={ProductOrderStyle.productStatCard}>
            <div className={ProductOrderStyle.productStatIconTotal}><FaBoxOpen /></div>
            <div className={ProductOrderStyle.productStatContent}>
              <span className={ProductOrderStyle.productStatNumber}>{getOrderStatistics().total}</span>
              <span className={ProductOrderStyle.productStatLabel}>Total Orders</span>
            </div>
          </div>
          <div className={ProductOrderStyle.productStatCard}>
            <div className={ProductOrderStyle.productStatIconPending}><div className={ProductOrderStyle.productPendingDot}></div></div>
            <div className={ProductOrderStyle.productStatContent}>
              <span className={ProductOrderStyle.productStatNumber}>{getOrderStatistics().pending}</span>
              <span className={ProductOrderStyle.productStatLabel}>Pending</span>
            </div>
          </div>
          
          <div className={ProductOrderStyle.productStatCard}>
            <div className={ProductOrderStyle.productStatIconAccepted}><FaCheck /></div>
            <div className={ProductOrderStyle.productStatContent}>
              <span className={ProductOrderStyle.productStatNumber}>{getOrderStatistics().accepted}</span>
              <span className={ProductOrderStyle.productStatLabel}>Adbance Payment Request</span>
            </div>
          </div>
          <div className={ProductOrderStyle.productStatCard}>
            <div className={ProductOrderStyle.productStatIconAccepted}><FaCheck /></div>
            <div className={ProductOrderStyle.productStatContent}>
              <span className={ProductOrderStyle.productStatNumber}>{getOrderStatistics().delivered}</span>
              <span className={ProductOrderStyle.productStatLabel}>Confirmed</span>
            </div>
          </div>
          <div className={ProductOrderStyle.productStatCard}>
            <div className={ProductOrderStyle.productStatIconAccepted}><FaCheck /></div>
            <div className={ProductOrderStyle.productStatContent}>
              <span className={ProductOrderStyle.productStatNumber}>{getOrderStatistics().completed}</span>
              <span className={ProductOrderStyle.productStatLabel}>Completed</span>
            </div>
          </div>
          <div className={ProductOrderStyle.productStatCard}>
            <div className={ProductOrderStyle.productStatIconRevenue}><span className={ProductOrderStyle.productRsIcon}>Rs</span></div>
            <div className={ProductOrderStyle.productStatContent}>
              <span className={ProductOrderStyle.productStatNumber}>Rs {calculateTotalRevenue()}</span>
              <span className={ProductOrderStyle.productStatLabel}>Total Revenue</span>
            </div>
          </div>
        </div>

        <div className={styles.filtersContainer}>
          <div className={styles.searchBox}>
            <FiSearch className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search customer, email, rental..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <div className={styles.filterGroup}>
            <span className={styles.filterLabel}>Status</span>
            <select value={statusFilter} onChange={(e)=>{ setStatusFilter(e.target.value); setPage(1); }}>
              {['All','Pending','Advance Payment Requested','Cancelled','Confirmed','Completed'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          {/* Rows selector removed as requested */}
          <button
            type="button"
            onClick={() => { setSearch(''); setStatusFilter('All'); setPage(1); }}
            className={styles.resetBtn}
          >
            Reset Filters
          </button>
        </div>

        {loading && (
          <div className={styles.loadingContainer}>
            <div className={styles.spinnerIcon}><FiRefreshCw /></div>
            <p>Loading bookings...</p>
          </div>
        )}

        {!loading && error && (
          <div className={styles.noBookings}>
            <FiAlertCircle style={{fontSize:'2rem', marginBottom:'0.5rem', color:'#dc3545'}} />
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className={styles.noBookings}>
            <p>No bookings found.</p>
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div>
            {totalProductSections > 0 && (
              <div key={productNames[visibleProductIdx]} className={styles.tableContainer} style={{marginBottom:'2rem'}}>
                {/* Move navigation above product name */}
                <div className={styles.productNavRow}>
                  <div className={styles.productNav}>
                    <button
                      className={styles.resetBtn}
                      onClick={() => setVisibleProductIdx(idx => Math.max(0, idx - 1))}
                      disabled={visibleProductIdx === 0}
                      aria-label="Previous product"
                    >
                      Previous
                    </button>
                    <span className={styles.productIndicator} aria-live="polite">
                      Product {Math.min(productNames.length, Math.max(1, visibleProductIdx + 1))} of {totalProductSections || productNames.length}
                    </span>
                    <button
                      className={styles.resetBtn}
                      onClick={() => setVisibleProductIdx(idx => Math.min(totalProductSections - 1, idx + 1))}
                      disabled={visibleProductIdx === totalProductSections - 1}
                      aria-label="Next product"
                    >
                      Next
                    </button>
                  </div>
                </div>
                <div className={styles.productHeaderRow}>
                  <h2 className={styles.productTitle}>{productNames[visibleProductIdx]}</h2>
                  {(() => {
                    const bookingsForProduct = groupedByProduct[productNames[visibleProductIdx]];
                    const hasConfirmed = bookingsForProduct.some(b => b.status === 'Confirmed');
                    return (
                      <button
                        className={hasConfirmed ? styles.confirmBtnActive : styles.confirmBtnDisabled}
                        disabled={!hasConfirmed || actionLoading}
                        title={hasConfirmed ? 'Mark all confirmed orders as returned' : 'No confirmed orders to return'}
                        onClick={handleMarkAsReturned}
                      >{actionLoading ? 'Processing...' : 'Mark as Returned'}</button>
                    );
                  })()}
                </div>
                <table className={styles.bookingTable}>
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Dates</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupedByProduct[productNames[visibleProductIdx]].map(b => (
                      <tr key={b._id}>
                        <td className={styles.customerCell}>
                          <span className={styles.customerName}>{b.customerName || '—'}</span>
                          <span className={styles.customerContact}>{b.customerEmail || '—'} • {b.customerPhone || '—'}</span>
                        </td>
                        <td className={styles.datesCell}>
                          <div className={styles.dateBlock}>
                            <FiCalendar className={styles.calendarIcon} />
                            <span className={styles.dateLabel}>Dates:</span>
                            <span className={styles.dateValue}>{formatDate(b.startDate)} → {formatDate(b.endDate)}</span>
                          </div>
                          <div className={styles.createdBlock}>
                            <span className={styles.createdLabel}>Created:</span>
                            <span className={styles.createdValue}>{formatDate(b.createdAt)}</span>
                          </div>
                        </td>
                        <td className={styles.priceCell}>
                          <span className={styles.priceLabel}>Price:</span>
                          <span className={styles.priceValue}>Rs {b.price * (b.duration || 1)}</span>
                        </td>
                        <td className={styles.statusCell}>
                          <span className={statusClass(b.status)}>{statusLabel(b.status)}</span>
                        </td>
                        <td className={styles.actionCell}>
                          <div className={styles.actionButtons}>
                            <button className={styles.viewBtn} onClick={()=>openDetailsModal(b)} disabled={actionLoading}>View Details</button>
                            {b.status === 'Pending' && (
                              <>
                                <button className={styles.cancelBtn} onClick={()=>openDialog(b._id,'cancel')} disabled={actionLoading}>Cancel</button>
                              </>
                            )}
                            {(b.status === 'Advance Requested' || b.status === 'Advance Payment Requested') && (
                              <>
                                {b.paymentProofImage ? (
                                  <>
                                    <button className={styles.confirmBtn} onClick={()=>openDialog(b._id,'complete')} disabled={actionLoading}>Mark Confirmed</button>
                                    <button className={styles.cancelBtn} onClick={()=>openDialog(b._id,'cancel')} disabled={actionLoading} style={{marginLeft:'8px'}}>Cancel</button>
                                  </>
                                ) : (
                                  <button className={styles.pendingBtn} disabled>Waiting Proof</button>
                                )}
                              </>
                            )}
                            {b.status === 'Cancelled' && (
                              <button className={styles.pendingBtn} disabled>Cancelled</button>
                            )}
                            {b.status === 'Confirmed' && (
                              <button className={styles.pendingBtn} disabled>Confirmed</button>
                            )}
                            {b.status === 'Completed' && (
                              <button className={styles.pendingBtn} disabled>Completed</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {/* Remove duplicate navigation below table */}
              </div>
            )}
          </div>
        )}

        {confirmDialog && (
          <div className={styles.confirmationDialog}>
            <div className={styles.dialogContent}>
              <h3>
                {confirmDialog.action === 'confirm' && 'Advance Payment Request'}
                {confirmDialog.action === 'complete' && 'Mark Booking Confirmed'}
                {confirmDialog.action === 'cancel' && 'Cancel Booking'}
              </h3>
              <p>
                {confirmDialog.action === 'confirm' && 'Send an advance payment request to this customer?'}
                {confirmDialog.action === 'complete' && 'Mark booking fully confirmed (advance verified)?'}
                {confirmDialog.action === 'cancel' && 'Are you sure you want to cancel this booking?'}
              </p>
              <div className={styles.dialogButtons}>
                <button className={styles.dialogCancel} onClick={closeDialog} disabled={actionLoading}>Close</button>
                <button className={styles.dialogConfirm} onClick={performAction} disabled={actionLoading}>
                  {actionLoading ? 'Processing...' : 'Yes'}
                </button>
              </div>
            </div>
          </div>
        )}

        {detailsModal && (
          <div className={styles.confirmationDialog}>
            <div className={styles.dialogContent} style={{maxWidth:'650px', position:'relative'}}>
              <button className={styles.modalCloseBtn} onClick={closeDetailsModal}>×</button>
              <h3 style={{color:'#ec4899', marginBottom:'1.5rem'}}>Booking Details</h3>
              
              <div className={styles.detailsSection}>
                <h4>Customer Information</h4>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Name:</span>
                  <span className={styles.detailValue}>{detailsModal.customerName || '—'}</span>
                </div>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Email:</span>
                  <span className={styles.detailValue}>{detailsModal.customerEmail || '—'}</span>
                </div>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Phone:</span>
                  <span className={styles.detailValue}>{detailsModal.customerPhone || '—'}</span>
                </div>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>CNIC:</span>
                  <span className={styles.detailValue}>{detailsModal.cnic || '—'}</span>
                </div>
              </div>

              <div className={styles.detailsSection}>
                <h4>Rental Information</h4>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Rental:</span>
                  <span className={styles.detailValue}>{detailsModal.rentalName || '—'}</span>
                </div>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Category:</span>
                  <span className={styles.detailValue}>{detailsModal.rentalCategory || '—'}</span>
                </div>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Quantity:</span>
                  <span className={styles.detailValue}>{detailsModal.quantity || 1}</span>
                </div>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Price:</span>
                  <span className={styles.detailValue}>Rs. {detailsModal.price * (detailsModal.duration || 1)}</span>
                </div>
                {detailsModal.color && (
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Color:</span>
                    <span className={styles.detailValue} style={{ display: 'flex', alignItems: 'center' }}>
                      <div
                        style={{
                          width: '16px',
                          height: '16px',
                          backgroundColor: detailsModal.color.code,
                          borderRadius: '50%',
                          marginRight: '8px',
                          border: '1px solid #ccc'
                        }}
                      ></div>
                      {detailsModal.color.name}
                    </span>
                  </div>
                )}
              </div>

              <div className={styles.detailsSection}>
                <h4>Booking Period</h4>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Start Date:</span>
                  <span className={styles.detailValue}>{formatDate(detailsModal.startDate)}</span>
                </div>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>End Date:</span>
                  <span className={styles.detailValue}>{formatDate(detailsModal.endDate)}</span>
                </div>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Booked On:</span>
                  <span className={styles.detailValue}>{formatDate(detailsModal.createdAt)}</span>
                </div>
              </div>

              <div className={styles.detailsSection}>
                <h4>Status & Payment</h4>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Status:</span>
                  <span className={statusClass(detailsModal.status)}>{statusLabel(detailsModal.status)}</span>
                </div>
                {detailsModal.paymentProofImage && (
                  <div style={{marginTop:'1rem'}}>
                    <span className={styles.detailLabel} style={{display:'block', marginBottom:'0.5rem'}}>Payment Proof:</span>
                    <img 
                      src={`http://localhost:5000/uploads/${detailsModal.paymentProofImage}`} 
                      alt="Payment proof" 
                      style={{
                        maxWidth:'100%', 
                        maxHeight:'200px', 
                        borderRadius:'8px', 
                        border:'2px solid #ec4899',
                        cursor:'pointer',
                        objectFit:'contain'
                      }}
                      onClick={() => openImageModal(`http://localhost:5000/uploads/${detailsModal.paymentProofImage}`)}
                    />
                  </div>
                )}
              </div>

              <button className={styles.dialogCancel} onClick={closeDetailsModal} style={{width:'100%', marginTop:'1rem'}}>
                Close
              </button>
            </div>
          </div>
        )}

        {imageModal && (
          <div className={styles.imageModalOverlay} onClick={closeImageModal}>
            <button className={styles.imageModalClose} onClick={closeImageModal}>×</button>
            <img 
              src={imageModal} 
              alt="Payment proof full size" 
              className={styles.imageModalContent}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
      </main>
    </div>
  );
};

export default RentalOrders;