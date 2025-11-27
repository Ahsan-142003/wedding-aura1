import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../sidebar/Sidebar';
import { FiRefreshCw, FiCheckCircle, FiXCircle, FiTruck, FiClock, FiCalendar, FiUser, FiMail, FiPhone, FiInbox } from 'react-icons/fi';
import { FaMoon, FaSun } from 'react-icons/fa';
import styles from './RentalBookingsPage.module.css';

const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const RentalBookingsPage = () => {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const navigate = useNavigate();

    const fetchBookings = async () => {
        try {
            setIsRefreshing(true);
            setLoading(true);
            const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
            const vendorId = vendorInfo?._id;
            if (!vendorId) {
                setError('Vendor not logged in. Please log in again.');
                setLoading(false);
                setIsRefreshing(false);
                return;
            }

            const response = await axios.get(`http://localhost:5000/api/bookings/rental/all?vendorId=${vendorId}`);
            // Sort bookings: Pending first, then Confirmed, then others. Within each status, sort by date.
            const sortedBookings = response.data.sort((a, b) => {
                const statusOrder = { 'Pending': 1, 'Advance Requested': 2, 'Advance Payment Requested': 3, 'Confirmed': 4, 'Returned': 5, 'Cancelled': 6 };
                if (statusOrder[a.status] !== statusOrder[b.status]) {
                    return statusOrder[a.status] - statusOrder[b.status];
                }
                return new Date(b.createdAt) - new Date(a.createdAt); // Newest first for same status
            });
            
            setBookings(sortedBookings);
            setError(null);
        } catch (err) {
            setError('Failed to fetch rental bookings. Please try again.');
            console.error('Error fetching rental bookings:', err);
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    };

    useEffect(() => {
        const saved = localStorage.getItem('vendorDarkMode');
        if (saved === 'true') {
            setIsDarkMode(true);
            document.body.classList.add('vendorDarkMode');
        } else {
            setIsDarkMode(false);
            document.body.classList.remove('vendorDarkMode');
        }

        const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
        if (!vendorInfo) {
            navigate('/vendor/login', { replace: true });
            return;
        }
        if (vendorInfo.role !== 'Wedding Shop') { // Assuming only Wedding Shop vendors handle rentals
            navigate('/parlor/dashboard', { replace: true }); // Redirect to parlor if not wedding
            return;
        }
        fetchBookings();
    }, [navigate]);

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

    const handleMarkAsReturned = async (bookingId) => {
        if (!window.confirm('Are you sure you want to mark this rental as returned?')) return;
        try {
            const token = localStorage.getItem('token'); // Assuming vendor token is stored here
            await axios.put(`http://localhost:5000/api/bookings/rental/${bookingId}/return`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchBookings(); // Refresh the list
        } catch (err) {
            alert('Failed to mark rental as returned. Please try again.');
            console.error('Error marking rental as returned:', err?.response?.data || err);
        }
    };

    const handleUpdateStatus = async (bookingId, newStatus) => {
        if (!window.confirm(`Are you sure you want to change status to ${newStatus}?`)) return;
        try {
            const token = localStorage.getItem('token');
            await axios.put(`http://localhost:5000/api/bookings/rental/${bookingId}/status`, { status: newStatus }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchBookings();
        } catch (err) {
            alert(`Failed to update status to ${newStatus}. ${err?.response?.data?.error || ''}`);
            console.error('Error updating booking status:', err?.response?.data || err);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    const getStatusClass = (status) => {
        switch (status) {
            case 'Pending': return styles.statusPending;
            case 'Advance Requested':
            case 'Advance Payment Requested': return styles.statusAdvance;
            case 'Confirmed': return styles.statusConfirmed;
            case 'Returned': return styles.statusReturned;
            case 'Cancelled': return styles.statusCancelled;
            default: return '';
        }
    };

    return (
        <div className={styles.containerGrid}>
            <div className={styles.sidebarWrapper}><Sidebar /></div>
            <main className={styles.mainContent}>
                <div className={styles.header}>
                    <div className={styles.headerLeft}>
                        <h2>Rental Bookings</h2>
                        <button
                            className={styles.refreshBtn}
                            onClick={fetchBookings}
                            disabled={isRefreshing}
                        >
                            <FiRefreshCw className={isRefreshing ? styles.refreshIconLoading : styles.refreshIcon} />
                            {isRefreshing ? 'Refreshing...' : 'Refresh'}
                        </button>
                    </div>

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
                                : 'Wedding Vendor';
                            return (
                                <>
                                    <img src={profileUrl} alt="Vendor" className={styles.userAvatar} />
                                    <span className={styles.userName}>{name}</span>
                                </>
                            );
                        })()}
                    </div>
                </div>

                {loading ? (
                    <div className={styles.loadingContainer}>
                        <div className={styles.loadingSpinner}></div>
                        <p>Loading bookings...</p>
                    </div>
                ) : error ? (
                    <div className={styles.errorContainer}>
                        <p className={styles.errorText}>{error}</p>
                        <button className={styles.retryBtn} onClick={fetchBookings}>
                            Retry
                        </button>
                    </div>
                ) : bookings.length === 0 ? (
                    <div className={styles.emptyState}>
                        <div className={styles.emptyStateIconWrap}>
                            <FiInbox className={styles.emptyStateIcon} />
                        </div>
                        <h3>No rental bookings found</h3>
                        <p>Customers will book your amazing rentals soon!</p>
                    </div>
                ) : (
                    <div className={styles.bookingsList}>
                        {bookings.map(booking => (
                            <div key={booking._id} className={styles.bookingCard}>
                                <div className={styles.cardHeader}>
                                    <h3 className={styles.rentalName}>{booking.rentalName}</h3>
                                    <span className={`${styles.statusBadge} ${getStatusClass(booking.status)}`}>
                                        {booking.isReturned ? 'Returned' : booking.status}
                                    </span>
                                </div>
                                <div className={styles.cardBody}>
                                    <div className={styles.bookingDetail}>
                                        <FiCalendar className={styles.detailIcon} />
                                        <span>Dates: {formatDate(booking.startDate)} - {formatDate(booking.endDate)}</span>
                                    </div>
                                    <div className={styles.bookingDetail}>
                                        <FiClock className={styles.detailIcon} />
                                        <span>Duration: {booking.duration} days</span>
                                    </div>
                                    <div className={styles.bookingDetail}>
                                        <FiUser className={styles.detailIcon} />
                                        <span>Customer: {booking.customerName}</span>
                                    </div>
                                    <div className={styles.bookingDetail}>
                                        <FiMail className={styles.detailIcon} />
                                        <span>Email: {booking.customerEmail || 'N/A'}</span>
                                    </div>
                                    <div className={styles.bookingDetail}>
                                        <FiPhone className={styles.detailIcon} />
                                        <span>Phone: {booking.customerPhone || 'N/A'}</span>
                                    </div>
                                    {booking.cnic && (
                                        <div className={styles.bookingDetail}>
                                            <FiUser className={styles.detailIcon} />
                                            <span>CNIC: {booking.cnic}</span>
                                        </div>
                                    )}
                                    {booking.rentalImage && (
                                        <div className={styles.bookingImage}>
                                            <img src={getImageUrl(booking.rentalImage)} alt={booking.rentalName} />
                                        </div>
                                    )}
                                </div>
                                <div className={styles.cardActions}>
                                    {!booking.isReturned && booking.status !== 'Cancelled' && (
                                        <button
                                            className={styles.returnBtn}
                                            onClick={() => handleMarkAsReturned(booking._id)}
                                            disabled={loading}
                                        >
                                            <FiTruck /> Mark as Returned
                                        </button>
                                    )}
                                    {booking.status === 'Pending' && (
                                        <>
                                            <button
                                                className={styles.actionBtnConfirm}
                                                onClick={() => handleUpdateStatus(booking._id, 'Advance Payment Requested')}
                                                disabled={loading}
                                            >
                                                Request Advance
                                            </button>
                                            <button
                                                className={styles.actionBtnCancel}
                                                onClick={() => handleUpdateStatus(booking._id, 'Cancelled')}
                                                disabled={loading}
                                            >
                                                <FiXCircle /> Cancel
                                            </button>
                                        </>
                                    )}
                                    {booking.status === 'Advance Payment Requested' && (
                                        <>
                                            <button
                                                className={styles.actionBtnConfirm}
                                                onClick={() => handleUpdateStatus(booking._id, 'Confirmed')}
                                                disabled={loading}
                                            >
                                                <FiCheckCircle /> Confirm
                                            </button>
                                            <button
                                                className={styles.actionBtnCancel}
                                                onClick={() => handleUpdateStatus(booking._id, 'Cancelled')}
                                                disabled={loading}
                                            >
                                                <FiXCircle /> Cancel
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default RentalBookingsPage;
