import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { FiRefreshCw, FiSearch, FiAlertCircle, FiCalendar, FiClock } from 'react-icons/fi';
import { FaMoon, FaSun } from 'react-icons/fa';
import Sidebar from '../../../sidebar/Sidebar';
import styles from './RentalOrders.module.css';

// Map status semantics: backend now stores friendly labels directly
const statusClass = (status) => {
  switch (status) {
    case 'Confirmed': return `${styles.statusBadge} ${styles.statusConfirmed}`; // final confirmed
    case 'Cancelled': return `${styles.statusBadge} ${styles.statusCancelled}`;
  case 'Advance Requested':
  case 'Advance Payment Requested': return `${styles.statusBadge} ${styles.statusPending}`; // advance requested
    default: return `${styles.statusBadge} ${styles.statusPending}`; // initial pending
  }
};

const statusLabel = (status) => {
  if (status === 'Advance Requested') return 'Advance Payment Requested';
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
  const [isDarkMode, setIsDarkMode] = useState(false);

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
    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') {
      setIsDarkMode(true);
      document.body.classList.add('vendorDarkMode');
    } else {
      setIsDarkMode(false);
      document.body.classList.remove('vendorDarkMode');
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
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.body.classList.add('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'true');
    } else {
      document.body.classList.remove('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'false');
    }
  };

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

  const totalPages = Math.ceil(filtered.length / rowsPerPage) || 1;
  const pageData = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  // Check if a booking can request advance payment (no overlapping dates with advance/confirmed bookings)
  const canRequestAdvance = (booking) => {
    if (booking.status !== 'Pending') return false;
    
    // Check if there's any other booking with same rental and overlapping dates that has advance requested or confirmed
    const hasConflict = bookings.some(b => {
      if (b._id === booking._id) return false; // skip same booking
      if (b.rentalId !== booking.rentalId) return false; // different rental
      
      // Check if status is advance-related or confirmed
      const isAdvanceOrConfirmed = b.status === 'Advance Payment Requested' || 
                                    b.status === 'Advance Requested' || 
                                    b.status === 'Confirmed';
      if (!isAdvanceOrConfirmed) return false;
      
      // Check date overlap: start1 <= end2 AND end1 >= start2
      const overlap = b.startDate <= booking.endDate && b.endDate >= booking.startDate;
      return overlap;
    });
    
    return !hasConflict;
  };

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
        alert('✅ Advance payment request sent successfully!');
      }
    } catch (err) {
      console.error('Status update error', err);
      const errorMsg = err?.response?.data?.error || 'Action failed';
      
      if (err?.response?.status === 409 && action === 'complete') {
        // Confirm booking conflict
        alert(`❌ Cannot Confirm Booking\n\n${errorMsg}\n\nThis rental is already confirmed for another customer during these dates. Please cancel one of the conflicting bookings first.`);
      } else {
        alert(`Action failed: ${errorMsg}`);
      }
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className={styles.containerGrid}>
      <div className={styles.sidebarWrapper}><Sidebar /></div>
      <main className={styles.mainContent}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h2>Rental Bookings</h2>
            <div style={{display:'flex', gap:'0.75rem'}}>
              <button className={styles.refreshButton} onClick={fetchVendorRentalBookings} disabled={loading}>
                <FiRefreshCw /> {loading ? 'Loading...' : 'Refresh'}
              </button>
            </div>
          </div>
          <div className={styles.headerRight}>
            <div className={styles.userInfo}>
              <button 
                className={styles.themeToggle}
                onClick={toggleDarkMode}
                title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDarkMode ? <FaSun /> : <FaMoon />}
              </button>
              {(() => {
                const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
                const profileUrl = vendorInfo.profilePicture
                  ? `http://localhost:5000/uploads/vendorProfiles/${vendorInfo.profilePicture}`
                  : 'https://i.pravatar.cc/40';
                const name = vendorInfo.firstName || vendorInfo.lastName
                  ? `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim()
                  : 'Vendor';
                return (<>
                  <img src={profileUrl} alt="Vendor" className={styles.userAvatar} />
                  <span className={styles.userName}>{name}</span>
                </>);
              })()}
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
              {['All','Pending','Advance Payment Requested','Cancelled','Confirmed'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className={styles.filterGroup}>
            <span className={styles.filterLabel}>Rows</span>
            <select value={rowsPerPage} onChange={(e)=>{ setRowsPerPage(Number(e.target.value)); setPage(1); }}>
              {[5,10,20,50].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <button
            type="button"
            onClick={() => { setSearch(''); setStatusFilter('All'); setRowsPerPage(10); setPage(1); }}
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
          <div className={styles.tableContainer}>
            <table className={styles.bookingTable}>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Rental</th>
                  <th>Dates</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageData.map(b => (
                  <tr key={b._id}>
                    <td className={styles.customerCell}>
                      <span className={styles.customerName}>{b.customerName || '—'}</span>
                      <span className={styles.customerContact}>{b.customerEmail || '—'} • {b.customerPhone || '—'}</span>
                    </td>
                    <td>
                      <button className={styles.serviceLink} title={b.rentalCategory}>{b.rentalName || '—'}</button>
                      <div style={{fontSize:'0.75rem', color:'#6c757d'}}>{b.rentalCategory}</div>
                    </td>
                    <td className={styles.datetimeCell}>
                      <FiCalendar className={styles.calendarIcon} />
                      <div style={{display:'flex', flexDirection:'column'}}>
                        <span>{formatDate(b.startDate)} → {formatDate(b.endDate)}</span>
                        <span style={{fontSize:'0.75rem', color:'#6c757d'}}>Created {formatDate(b.createdAt)}</span>
                      </div>
                    </td>
                    <td>{b.quantity || 1}</td>
                    <td>Rs {b.price * (b.duration || 1)}</td>
                    <td><span className={statusClass(b.status)}>{statusLabel(b.status)}</span></td>
                    <td>
                      <div className={styles.actionButtons}>
                        <button className={styles.viewBtn} onClick={()=>openDetailsModal(b)} disabled={actionLoading}>View Details</button>
                        {b.status === 'Pending' && (
                          <>
                            {canRequestAdvance(b) ? (
                              <button className={styles.confirmBtn} onClick={()=>openDialog(b._id,'confirm')} disabled={actionLoading}>
                                Advance Payment Request
                              </button>
                            ) : (
                              <button className={styles.pendingBtn} disabled title="Another customer's advance request is pending for these dates">
                                Wait - Other Customer First
                              </button>
                            )}
                            <button className={styles.cancelBtn} onClick={()=>openDialog(b._id,'cancel')} disabled={actionLoading}>Cancel</button>
                          </>
                        )}
                        {(b.status === 'Advance Requested' || b.status === 'Advance Payment Requested') && (
                          <>
                            {b.paymentProofImage ? (
                              <button className={styles.confirmBtn} onClick={()=>openDialog(b._id,'complete')} disabled={actionLoading}>Mark Confirmed</button>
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
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className={styles.pagination}>
              <div className={styles.pageInfo}>Page {page} of {totalPages}</div>
              <div className={styles.pageControls}>
                <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1}>Prev</button>
                <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages}>Next</button>
              </div>
            </div>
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
