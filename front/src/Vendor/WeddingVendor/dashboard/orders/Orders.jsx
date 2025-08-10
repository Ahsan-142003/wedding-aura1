import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './Orders.module.css';
import Sidebar from '../../sidebar/Sidebar';
import { 
  FaCheck, 
  FaTimes, 
  FaCalendarCheck, 
  FaSpinner, 
  FaSync,
  FaSearch,
  FaFilter
} from 'react-icons/fa';

const Orders = () => {
  // Dummy static data (backend removed)
  const dummyData = [
    {
      _id: '1', customerName: 'Ayesha Khan', customerPhone: '03001234567', customerEmail: 'ayesha@example.com',
      serviceName: 'Bridal Makeup Deluxe', serviceId: 'svc1', serviceCategory: 'Bridal Makeup',
      date: new Date().toISOString().split('T')[0], timeSlot: '10:00 AM - 11:30 AM', price: 15000, status: 'Pending'
    },
    {
      _id: '2', customerName: 'Sara Malik', customerPhone: '03017654321', customerEmail: 'sara@example.com',
      serviceName: 'Henna Art Full Hands', serviceId: 'svc2', serviceCategory: 'Henna',
      date: new Date(Date.now()+86400000).toISOString().split('T')[0], timeSlot: '02:00 PM - 03:00 PM', price: 5000, status: 'Confirmed'
    },
    {
      _id: '3', customerName: 'Usman Tariq', customerPhone: '03111234567', customerEmail: 'usman@example.com',
      serviceName: 'Groom Makeup Basic', serviceId: 'svc3', serviceCategory: 'Groom Makeup',
      date: new Date(Date.now()+2*86400000).toISOString().split('T')[0], timeSlot: '04:00 PM - 05:00 PM', price: 7000, status: 'Cancelled'
    },
    {
      _id: '4', customerName: 'Hina Ali', customerPhone: '03219876543', customerEmail: 'hina@example.com',
      serviceName: 'Facial Glow Treatment', serviceId: 'svc4', serviceCategory: 'Facial',
      date: new Date().toISOString().split('T')[0], timeSlot: '12:00 PM - 01:00 PM', price: 4000, status: 'Pending'
    },
    {
      _id: '5', customerName: 'Bilal Ahmed', customerPhone: '03335551234', customerEmail: 'bilal@example.com',
      serviceName: 'Hair Treatment Keratin', serviceId: 'svc5', serviceCategory: 'Hair Treatment',
      date: new Date(Date.now()+3*86400000).toISOString().split('T')[0], timeSlot: '11:00 AM - 12:30 PM', price: 9000, status: 'Pending'
    }
  ];

  const [bookings, setBookings] = useState(dummyData);
  const [loading, setLoading] = useState(false);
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

  // On mount we could clone dummy data (simulate fetch delay if desired)
  useEffect(() => {
    // Optional simulated loading
    // setLoading(true);
    // setTimeout(()=> setLoading(false), 400);
  }, []);

  const refreshData = () => {
    // Shuffle / rotate statuses locally to mimic refresh
    setBookings(prev => prev.map(b => {
      const cycle = ['Pending','Confirmed','Cancelled'];
      if (b.status === 'Pending') return { ...b }; // leave as-is sometimes
      return { ...b, status: b.status }; // noop (could randomize)
    }));
  };

  const handleStatusUpdate = (bookingId, newStatus) => {
    setUpdatingId(bookingId);
    setTimeout(() => {
      setBookings(prev => prev.map(b => b._id === bookingId ? { ...b, status: newStatus } : b));
      setUpdatingId(null);
      setShowConfirmDialog(false);
    }, 400); // simulate delay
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
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h2>Appointments</h2>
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
            <div className={styles.userInfo}>
              <img src="https://i.pravatar.cc/40" alt="Vendor" className={styles.userAvatar} />
              <span className={styles.userName}>Vendor</span>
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

export default Orders;