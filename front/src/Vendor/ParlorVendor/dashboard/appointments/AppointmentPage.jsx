import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import styles from './AppointmentPage.module.css';
import Sidebar from '../../sidebar/Sidebar';
import TopLayout from '../../sidebar/TopLayout';
import { 
  FaCheck, 
  FaTimes, 
  FaCalendarCheck, 
  FaSpinner, 
  FaSync,
  FaSearch,
  FaFilter
} from 'react-icons/fa';

const AppointmentPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [currentAction, setCurrentAction] = useState(null);
  const [currentBookingId, setCurrentBookingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  // Controlled filter inputs
  const [searchTermInput, setSearchTermInput] = useState('');
  const [dateFilterInput, setDateFilterInput] = useState('');
  const [categoryFilterInput, setCategoryFilterInput] = useState('all');
  // Actual applied filters
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const categories = [
    'Henna', 'Hair Treatment', 'Facial', 'Bridal Makeup',
    'Groom Makeup', 'Pedicure', 'Manicure', 'Skin Treatment', 'Nail Art'
  ];
  const navigate = useNavigate();
  const location = useLocation();

  // Check URL parameter for initial filter
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const filterParam = params.get('filter');
    if (filterParam) {
      setFilter(filterParam);
    }
  }, [location]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Get vendor info
        const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
        const vendorId = vendorInfo?._id;
        // Get all services for this vendor
        const servicesRes = await fetch(`http://localhost:5000/api/services?vendorId=${vendorId}`);
        const services = await servicesRes.json();
        const serviceIds = Array.isArray(services) ? services.map(s => s._id) : [];
        // Get all bookings
        const bookingsRes = await fetch('http://localhost:5000/api/bookings');
        const bookingsData = await bookingsRes.json();
        // Only show bookings for this vendor's services
        const vendorBookings = bookingsData.filter(b => serviceIds.includes(b.serviceId));
        setBookings(vendorBookings);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching data:', error);
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const refreshData = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/bookings');
      const data = await response.json();
      setBookings(data);
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (bookingId, newStatus) => {
    setUpdatingId(bookingId);
    try {
      const response = await fetch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error('Failed to update status:', errorData.message);
        alert(`Failed to update status: ${errorData.message}`);
        return;
      }

      const updatedData = await response.json();
      setBookings(bookings.map(booking => 
        booking._id === bookingId ? updatedData.booking : booking
      ));
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Network error while updating status');
    } finally {
      setUpdatingId(null);
      setShowConfirmDialog(false);
    }
  };

  const initiateStatusChange = (bookingId, action) => {
    setCurrentBookingId(bookingId);
    setCurrentAction(action);
    setShowConfirmDialog(true);
  };

  const confirmAction = () => {
    if (currentAction && currentBookingId) {
      let newStatus;
      if (currentAction === 'confirm') newStatus = 'Confirmed';
      else if (currentAction === 'cancel') newStatus = 'Cancelled';
      else if (currentAction === 'pending') newStatus = 'Pending';
      
      if (newStatus) {
        handleStatusUpdate(currentBookingId, newStatus);
      }
    }
  };

  const filteredBookings = bookings.filter(booking => {
    // Status filter
    if (filter !== 'all' && booking.status.toLowerCase() !== filter.toLowerCase()) {
      return false;
    }
    
    // Search term filter
    if (searchTerm && !(
      booking.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.customerPhone.includes(searchTerm) ||
      booking.customerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.serviceName.toLowerCase().includes(searchTerm.toLowerCase())
    )) {
      return false;
    }
    
    // Date filter
    if (dateFilter && booking.date !== dateFilter) {
      return false;
    }
    
    
    // Category filter
    if (categoryFilter !== 'all' && booking.serviceCategory !== categoryFilter) {
      return false;
    }
    
    return true;
  });

  // Pagination logic
  const indexOfLastRow = currentPage * rowsPerPage;
  const indexOfFirstRow = indexOfLastRow - rowsPerPage;
  const currentRows = filteredBookings.slice(indexOfFirstRow, indexOfLastRow);
  const totalPages = Math.ceil(filteredBookings.length / rowsPerPage);

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  const getStatusBadgeClass = (status) => {
    switch (status.toLowerCase()) {
      case 'confirmed': return styles.statusConfirmed;
      case 'pending': return styles.statusPending;
      case 'cancelled': return styles.statusCancelled;
      case 'completed': return styles.statusCompleted;
      default: return '';
    }
  };

  return (
    <div className={styles.containerGrid}>
      <div className={styles.sidebarWrapper}>
        <Sidebar />
      </div>
      <main className={styles.mainContent}>
        <TopLayout title="Appointments" onRefresh={refreshData} />
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.filterTabs}>
              <button 
                className={`${styles.filterTab} ${filter === 'all' ? styles.active : ''}`}
                onClick={() => setFilter('all')}
              >
                All
              </button>
              <button 
                className={`${styles.filterTab} ${filter === 'pending' ? styles.active : ''}`}
                onClick={() => setFilter('pending')}
              >
                Pending
              </button>
              <button 
                className={`${styles.filterTab} ${filter === 'confirmed' ? styles.active : ''}`}
                onClick={() => setFilter('confirmed')}
              >
                Confirmed
              </button>
              <button 
                className={`${styles.filterTab} ${filter === 'cancelled' ? styles.active : ''}`}
                onClick={() => setFilter('cancelled')}
              >
                Cancelled
              </button>
            </div>
          </div>
          <div className={styles.headerRight}>
            <button className={styles.refreshButton} onClick={refreshData}>
              <FaSync /> Refresh
            </button>
            {/* Vendor profile info */}
            <div className={styles.userInfo}>
              {(() => {
                const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
                const profilePic = vendorInfo.profilePicture ? `http://localhost:5000/uploads/vendorProfiles/${vendorInfo.profilePicture}` : 'https://i.pravatar.cc/40';
                const displayName = (vendorInfo.firstName || vendorInfo.lastName) ? `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim() : 'Vendor';
                return <>
                  <img src={profilePic} alt={displayName} className={styles.userAvatar} />
                  <span className={styles.userName}>{displayName}</span>
                </>;
              })()}
            </div>
          </div>
        </div>

        {/* Filters Section */}
        <div className={styles.filtersContainer}>
          <div className={styles.searchBox}>
            <FaSearch className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search appointments..."
              value={searchTermInput}
              onChange={(e) => setSearchTermInput(e.target.value)}
            />
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="categoryFilter" className={styles.filterLabel}>Category:</label>
            <FaFilter className={styles.filterIcon} />
            <select 
              id="categoryFilter"
              value={categoryFilterInput}
              onChange={(e) => setCategoryFilterInput(e.target.value)}
            >
              <option value="all">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className={styles.filterGroup}>
            <input
              type="date"
              value={dateFilterInput}
              onChange={(e) => setDateFilterInput(e.target.value)}
              placeholder="Filter by date"
            />
          </div>



          <div className={styles.filterActions}>
            <button className={styles.applyBtn} onClick={() => {
              setSearchTerm(searchTermInput);
              setCategoryFilter(categoryFilterInput);
              setDateFilter(dateFilterInput);
              setCurrentPage(1);
            }}>
              Apply Filter
            </button>
            <button className={styles.resetBtn} onClick={() => {
              setSearchTermInput('');
              setCategoryFilterInput('all');
              setDateFilterInput('');
              setSearchTerm('');
              setCategoryFilter('all');
              setDateFilter('');
              setCurrentPage(1);
            }}>
              Reset Filter
            </button>
          </div>
        </div>

        {loading ? (
          <div className={styles.loadingContainer}>
            <FaSpinner className={styles.spinnerIcon} />
            <p>Loading appointments...</p>
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.bookingTable}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>Category</th>
                  <th>Date & Time</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentRows.length > 0 ? (
                  currentRows.map((booking, index) => (
                    <tr key={booking._id}>
                      <td>{indexOfFirstRow + index + 1}</td>
                      <td>
                        <div className={styles.customerCell}>
                          <span className={styles.customerName}>{booking.customerName}</span>
                          <span className={styles.customerContact}>
                            {booking.customerPhone} • {booking.customerEmail}
                          </span>
                        </div>
                      </td>
                      <td>
                        <button 
                          className={styles.serviceLink}
                          onClick={() => navigate(`/service/${booking.serviceId}`)}
                        >
                          {booking.serviceName}
                        </button>
                      </td>
                      <td>
                        {booking.serviceCategory || 'Uncategorized'}
                      </td>
                      <td>
                        <div className={styles.datetimeCell}>
                          <FaCalendarCheck className={styles.calendarIcon} />
                          <div>
                            <div>{formatDate(booking.date)}</div>
                            <div className={styles.timeSlot}>{booking.timeSlot}</div>
                          </div>
                        </div>
                      </td>
                      <td>Rs. {booking.price}</td>
                      <td>
                        <span className={`${styles.statusBadge} ${getStatusBadgeClass(booking.status)}`}>
                          {booking.status}
                        </span>
                      </td>
                      <td>
                        <div className={styles.actionButtons}>
                          {booking.status === 'Pending' && (
                            <>
                              <button 
                                className={styles.confirmBtn}
                                onClick={() => initiateStatusChange(booking._id, 'confirm')}
                                disabled={updatingId === booking._id}
                              >
                                {updatingId === booking._id ? (
                                  <FaSpinner className={styles.spinnerIcon} />
                                ) : (
                                  <FaCheck />
                                )} Confirm
                              </button>
                              <button 
                                className={styles.cancelBtn}
                                onClick={() => initiateStatusChange(booking._id, 'cancel')}
                                disabled={updatingId === booking._id}
                              >
                                {updatingId === booking._id ? (
                                  <FaSpinner className={styles.spinnerIcon} />
                                ) : (
                                  <FaTimes />
                                )} Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className={styles.noBookings}>
                      No bookings found matching your criteria
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Pagination */}
            {filteredBookings.length > 0 && (
              <div className={styles.pagination}>
                <div className={styles.rowsPerPage}>
                  <span>Rows per page:</span>
                  <select
                    value={rowsPerPage}
                    onChange={(e) => {
                      setRowsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
                
                <div className={styles.pageInfo}>
                  {indexOfFirstRow + 1}-{Math.min(indexOfLastRow, filteredBookings.length)} of {filteredBookings.length}
                </div>
                
                <div className={styles.pageControls}>
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Confirmation Dialog */}
        {showConfirmDialog && (
          <div className={styles.confirmationDialog}>
            <div className={styles.dialogContent}>
              <h3>Confirm Action</h3>
              <p>
                Are you sure you want to {currentAction} this booking?
              </p>
              <div className={styles.dialogButtons}>
                <button 
                  className={styles.dialogCancel}
                  onClick={() => setShowConfirmDialog(false)}
                >
                  Cancel
                </button>
                <button 
                  className={styles.dialogConfirm}
                  onClick={confirmAction}
                >
                  Yes, {currentAction}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AppointmentPage;