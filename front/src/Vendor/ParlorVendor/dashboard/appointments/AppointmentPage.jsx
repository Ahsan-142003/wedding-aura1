import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AppointmentPageStyles from './AppointmentPage.module.css';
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
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // Initialize from localStorage immediately to prevent flashing
    const saved = localStorage.getItem('vendorDarkMode');
    return saved === 'true';
  });

  const categories = [
    'Henna', 'Hair Treatment', 'Facial', 'Bridal Makeup',
    'Groom Makeup', 'Pedicure', 'Manicure', 'Skin Treatment', 'Nail Art'
  ];
  const navigate = useNavigate();
  const location = useLocation();

  // Theme management - consistent with other components
  useEffect(() => {
    console.log('AppointmentPage mounted with theme:', isDarkMode ? 'dark' : 'light');
    
    const applyTheme = () => {
      // Remove both possible classes first to ensure clean state
      document.body.classList.remove('vendorDarkMode', 'darkMode');
      
      if (isDarkMode) {
        document.body.classList.add('vendorDarkMode');
        localStorage.setItem('vendorDarkMode', 'true');
      } else {
        localStorage.setItem('vendorDarkMode', 'false');
      }
    };
    applyTheme();
  }, [isDarkMode]);

  const handleThemeToggle = () => {
    setIsDarkMode(prev => {
      const newMode = !prev;
      console.log('AppointmentPage theme toggled:', newMode ? 'dark' : 'light');
      return newMode;
    });
  };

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
      const currentBooking = bookings.find(b => b._id === bookingId);
      const isMarkingCompleted = currentBooking?.status === 'Confirmed' && newStatus === 'Completed';
      const isCancellingCompleted = currentBooking?.status === 'Completed' && newStatus === 'Confirmed';
      
      const response = await fetch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          status: newStatus,
          updateRevenue: isMarkingCompleted || isCancellingCompleted,
          revenueAction: isMarkingCompleted ? 'add' : isCancellingCompleted ? 'subtract' : null
        })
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
      
      // Show success message for revenue updates
      if (isMarkingCompleted) {
        alert(`Booking marked as completed! Revenue of Rs. ${currentBooking.price} added.`);
      } else if (isCancellingCompleted) {
        alert(`Booking reverted to confirmed. Revenue of Rs. ${currentBooking.price} deducted.`);
      }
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
      else if (currentAction === 'complete') newStatus = 'Completed';
      else if (currentAction === 'cancel-completed') newStatus = 'Confirmed';
      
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
      case 'confirmed': return AppointmentPageStyles.AppointmentPageStatusConfirmed;
      case 'pending': return AppointmentPageStyles.AppointmentPageStatusPending;
      case 'cancelled': return AppointmentPageStyles.AppointmentPageStatusCancelled;
      case 'completed': return AppointmentPageStyles.AppointmentPageStatusCompleted;
      default: return '';
    }
  };

  return (
    <div className={`${AppointmentPageStyles.AppointmentPageContainer} ${isDarkMode ? AppointmentPageStyles.darkMode : ''}`}>
      <div className={AppointmentPageStyles.AppointmentPageSidebar}>
        <Sidebar isDarkMode={isDarkMode} />
      </div>
      <main className={AppointmentPageStyles.AppointmentPageMain}>
        <TopLayout 
          title="View Appointments" 
          subtitle="Manage customer appointments and bookings"
          onRefresh={refreshData}
          onThemeToggle={handleThemeToggle} 
          isDarkMode={isDarkMode} 
        />
        
        <div className={AppointmentPageStyles.AppointmentPageHeader}>
          <div className={AppointmentPageStyles.AppointmentPageHeaderLeft}>
            <div className={AppointmentPageStyles.AppointmentPageFilterTabs}>
              <button 
                className={`${AppointmentPageStyles.AppointmentPageFilterTab} ${filter === 'all' ? AppointmentPageStyles.AppointmentPageFilterTabActive : ''}`}
                onClick={() => setFilter('all')}
              >
                All
              </button>
              <button 
                className={`${AppointmentPageStyles.AppointmentPageFilterTab} ${filter === 'pending' ? AppointmentPageStyles.AppointmentPageFilterTabActive : ''}`}
                onClick={() => setFilter('pending')}
              >
                Pending
              </button>
              <button 
                className={`${AppointmentPageStyles.AppointmentPageFilterTab} ${filter === 'confirmed' ? AppointmentPageStyles.AppointmentPageFilterTabActive : ''}`}
                onClick={() => setFilter('confirmed')}
              >
                Confirmed
              </button>
              <button 
                className={`${AppointmentPageStyles.AppointmentPageFilterTab} ${filter === 'cancelled' ? AppointmentPageStyles.AppointmentPageFilterTabActive : ''}`}
                onClick={() => setFilter('cancelled')}
              >
                Cancelled
              </button>
              <button 
                className={`${AppointmentPageStyles.AppointmentPageFilterTab} ${filter === 'completed' ? AppointmentPageStyles.AppointmentPageFilterTabActive : ''}`}
                onClick={() => setFilter('completed')}
              >
                Completed
              </button>
            </div>
          </div>
          <div className={AppointmentPageStyles.AppointmentPageHeaderRight}>
            <button className={AppointmentPageStyles.AppointmentPageRefreshBtn} onClick={refreshData}>
              <FaSync /> Refresh
            </button>
          </div>
        </div>

        {/* Filters Section */}
        <div className={AppointmentPageStyles.AppointmentPageFilters}>
          <div className={AppointmentPageStyles.AppointmentPageSearchContainer}>
            <FaSearch className={AppointmentPageStyles.AppointmentPageSearchIcon} />
            <input
              type="text"
              placeholder="Search appointments..."
              value={searchTermInput}
              onChange={(e) => setSearchTermInput(e.target.value)}
              className={AppointmentPageStyles.AppointmentPageSearchInput}
            />
          </div>

          <div className={AppointmentPageStyles.AppointmentPageFilterGroup}>
            <label htmlFor="categoryFilter" className={AppointmentPageStyles.AppointmentPageFilterLabel}>Category:</label>
            <FaFilter className={AppointmentPageStyles.AppointmentPageFilterIcon} />
            <select 
              id="categoryFilter"
              value={categoryFilterInput}
              onChange={(e) => setCategoryFilterInput(e.target.value)}
              className={AppointmentPageStyles.AppointmentPageFilterSelect}
            >
              <option value="all">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className={AppointmentPageStyles.AppointmentPageFilterGroup}>
            <input
              type="date"
              value={dateFilterInput}
              onChange={(e) => setDateFilterInput(e.target.value)}
              placeholder="Filter by date"
              className={AppointmentPageStyles.AppointmentPageFilterDate}
            />
          </div>

          <div className={AppointmentPageStyles.AppointmentPageFilterActions}>
            <button className={AppointmentPageStyles.AppointmentPageApplyBtn} onClick={() => {
              setSearchTerm(searchTermInput);
              setCategoryFilter(categoryFilterInput);
              setDateFilter(dateFilterInput);
              setCurrentPage(1);
            }}>
              Apply Filter
            </button>
            <button className={AppointmentPageStyles.AppointmentPageResetBtn} onClick={() => {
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
          <div className={AppointmentPageStyles.AppointmentPageLoading}>
            <FaSpinner className={AppointmentPageStyles.AppointmentPageSpinner} />
            <p>Loading appointments...</p>
          </div>
        ) : (
          <div 
            className={AppointmentPageStyles.AppointmentPageTableContainer} 
            style={{ 
              overflowX: 'auto', 
              overflowY: 'hidden'
            }}
          >
            <table className={AppointmentPageStyles.AppointmentPageTable}>
              <thead>
                <tr>
                  <th className={AppointmentPageStyles.AppointmentPageTableHeader}>#</th>
                  <th className={AppointmentPageStyles.AppointmentPageTableHeader}>Customer</th>
                  <th className={AppointmentPageStyles.AppointmentPageTableHeader}>Service</th>
                  <th className={AppointmentPageStyles.AppointmentPageTableHeader}>Category</th>
                  <th className={AppointmentPageStyles.AppointmentPageTableHeader}>Date & Time</th>
                  <th className={AppointmentPageStyles.AppointmentPageTableHeader}>Price</th>
                  <th className={AppointmentPageStyles.AppointmentPageTableHeader}>Status</th>
                  <th className={AppointmentPageStyles.AppointmentPageTableHeader}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentRows.length > 0 ? (
                  currentRows.map((booking, index) => (
                    <tr key={booking._id} className={AppointmentPageStyles.AppointmentPageTableRow}>
                      <td className={AppointmentPageStyles.AppointmentPageTableCell}>{indexOfFirstRow + index + 1}</td>
                      <td className={AppointmentPageStyles.AppointmentPageTableCell}>
                        <div className={AppointmentPageStyles.AppointmentPageCustomerCell}>
                          <span className={AppointmentPageStyles.AppointmentPageCustomerName}>{booking.customerName}</span>
                          <span className={AppointmentPageStyles.AppointmentPageCustomerContact}>
                            {booking.customerPhone} • {booking.customerEmail}
                          </span>
                        </div>
                      </td>
                      <td className={AppointmentPageStyles.AppointmentPageTableCell}>
                        <button 
                          className={AppointmentPageStyles.AppointmentPageServiceLink}
                          onClick={() => navigate(`/service/${booking.serviceId}`)}
                        >
                          {booking.serviceName}
                        </button>
                      </td>
                      <td className={AppointmentPageStyles.AppointmentPageTableCell}>
                        {booking.serviceCategory || 'Uncategorized'}
                      </td>
                      <td className={AppointmentPageStyles.AppointmentPageTableCell}>
                        <div className={AppointmentPageStyles.AppointmentPageDateTimeCell}>
                          <FaCalendarCheck className={AppointmentPageStyles.AppointmentPageCalendarIcon} />
                          <div>
                            <div>{formatDate(booking.date)}</div>
                            <div className={AppointmentPageStyles.AppointmentPageTimeSlot}>{booking.timeSlot}</div>
                          </div>
                        </div>
                      </td>
                      <td className={AppointmentPageStyles.AppointmentPageTableCell}>Rs. {booking.price}</td>
                      <td className={AppointmentPageStyles.AppointmentPageTableCell}>
                        <span className={`${AppointmentPageStyles.AppointmentPageStatusBadge} ${getStatusBadgeClass(booking.status)}`}>
                          {booking.status}
                        </span>
                      </td>
                      <td className={AppointmentPageStyles.AppointmentPageTableCell}>
                        <div className={AppointmentPageStyles.AppointmentPageActionButtons}>
                          {booking.status === 'Pending' && (
                            <>
                              <button 
                                className={AppointmentPageStyles.AppointmentPageConfirmBtn}
                                onClick={() => initiateStatusChange(booking._id, 'confirm')}
                                disabled={updatingId === booking._id}
                              >
                                {updatingId === booking._id ? (
                                  <FaSpinner className={AppointmentPageStyles.AppointmentPageSpinner} />
                                ) : (
                                  <FaCheck />
                                )} Confirm
                              </button>
                              <button 
                                className={AppointmentPageStyles.AppointmentPageCancelBtn}
                                onClick={() => initiateStatusChange(booking._id, 'cancel')}
                                disabled={updatingId === booking._id}
                              >
                                {updatingId === booking._id ? (
                                  <FaSpinner className={AppointmentPageStyles.AppointmentPageSpinner} />
                                ) : (
                                  <FaTimes />
                                )} Cancel
                              </button>
                            </>
                          )}
                          {booking.status === 'Confirmed' && (
                            <button 
                              className={AppointmentPageStyles.AppointmentPageCompletedBtn}
                              onClick={() => initiateStatusChange(booking._id, 'complete')}
                              disabled={updatingId === booking._id}
                            >
                              {updatingId === booking._id ? (
                                <FaSpinner className={AppointmentPageStyles.AppointmentPageSpinner} />
                              ) : (
                                <FaCheck />
                              )} Mark as Completed
                            </button>
                          )}
                          {booking.status === 'Completed' && (
                            <button 
                              className={AppointmentPageStyles.AppointmentPageCancelCompletedBtn}
                              onClick={() => initiateStatusChange(booking._id, 'cancel-completed')}
                              disabled={updatingId === booking._id}
                            >
                              {updatingId === booking._id ? (
                                <FaSpinner className={AppointmentPageStyles.AppointmentPageSpinner} />
                              ) : (
                                <FaTimes />
                              )} Cancel Completed
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className={AppointmentPageStyles.AppointmentPageNoBookings}>
                      No bookings found matching your criteria
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Pagination */}
            {filteredBookings.length > 0 && (
              <div className={AppointmentPageStyles.AppointmentPagePagination}>
                <div className={AppointmentPageStyles.AppointmentPageRowsPerPage}>
                  <span>Rows per page:</span>
                  <select
                    value={rowsPerPage}
                    onChange={(e) => {
                      setRowsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className={AppointmentPageStyles.AppointmentPageRowsSelect}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
                
                <div className={AppointmentPageStyles.AppointmentPagePageInfo}>
                  {indexOfFirstRow + 1}-{Math.min(indexOfLastRow, filteredBookings.length)} of {filteredBookings.length}
                </div>
                
                <div className={AppointmentPageStyles.AppointmentPagePageControls}>
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className={AppointmentPageStyles.AppointmentPagePageBtn}
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className={AppointmentPageStyles.AppointmentPagePageBtn}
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
          <div className={AppointmentPageStyles.AppointmentPageConfirmDialog}>
            <div className={AppointmentPageStyles.AppointmentPageDialogContent}>
              <h3 className={AppointmentPageStyles.AppointmentPageDialogTitle}>Confirm Action</h3>
              <p>
                {currentAction === 'complete' ? 'Mark this booking as completed? This will add the revenue to your account.' :
                 currentAction === 'cancel-completed' ? 'Cancel completed status? This will revert to confirmed and deduct the revenue.' :
                 currentAction === 'confirm' ? 'Confirm this booking?' :
                 currentAction === 'cancel' ? 'Cancel this booking?' :
                 `Are you sure you want to ${currentAction} this booking?`}
              </p>
              <div className={AppointmentPageStyles.AppointmentPageDialogButtons}>
                <button 
                  className={AppointmentPageStyles.AppointmentPageDialogCancel}
                  onClick={() => setShowConfirmDialog(false)}
                >
                  Cancel
                </button>
                <button 
                  className={AppointmentPageStyles.AppointmentPageDialogConfirm}
                  onClick={confirmAction}
                >
                  {currentAction === 'complete' ? 'Mark as Completed' :
                   currentAction === 'cancel-completed' ? 'Cancel Completed' :
                   currentAction === 'confirm' ? 'Confirm Booking' :
                   currentAction === 'cancel' ? 'Cancel Booking' :
                   `Yes, ${currentAction}`}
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