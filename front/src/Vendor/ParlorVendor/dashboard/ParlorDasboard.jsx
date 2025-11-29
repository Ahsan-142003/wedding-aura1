import React, { useEffect, useState } from "react";
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';
import styles from './ParlorDasboard.module.css';
import { useNavigate } from 'react-router-dom';
import {
  FaBoxOpen,
  FaShoppingBag,
  FaDollarSign,
  FaUsers,
  FaCalendar,
  FaCheckCircle,
  FaRocket
} from 'react-icons/fa';
import { MdDashboard } from 'react-icons/md';
import { IoStatsChart } from 'react-icons/io5';

const ParlorDashboard = () => {
  const [serviceCount, setServiceCount] = useState(0);
  const [bookings, setBookings] = useState([]);
  const [uniqueClients, setUniqueClients] = useState(0);
  const [vendor, setVendor] = useState({});
  const [vendorDetails, setVendorDetails] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const navigate = useNavigate();
  
  // State for counts - Parlor specific
  const [counts, setCounts] = useState({
    services: 0,
    appointments: 0,
    bookings: 0,
    followers: 0,
    revenue: 125430
  });

  // Theme management
  useEffect(() => {
    const savedTheme = localStorage.getItem('vendorDarkMode');
    setIsDarkMode(savedTheme === 'true');
  }, []);

  const handleThemeToggle = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);
    localStorage.setItem('vendorDarkMode', newDarkMode);
  };

  // Helper to get display name
  const getDisplayName = () => {
    if (vendor.firstName && vendor.lastName) return vendor.firstName + ' ' + vendor.lastName;
    if (vendor.firstName) return vendor.firstName;
    if (vendor.lastName) return vendor.lastName;
    return 'Vendor';
  };

  // Helper to get profile picture
  const getProfilePicture = () => {
    if (vendor.profilePicture) return `http://localhost:5000/uploads/vendorProfiles/${vendor.profilePicture}`;
    return 'https://i.pravatar.cc/40';
  };

  useEffect(() => {
    const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
      if (!vendorInfo) {
        navigate('/vendor/login', { replace: true });
        return;
      }
      if (vendorInfo.role !== 'Parlor') {
        navigate('/wedding/dashboard', { replace: true });
        return;
      }
      setVendor(vendorInfo || {});
      const vendorId = vendorInfo?._id;

    // Fetch vendor details
    if (vendorInfo.email) {
      fetchVendorDetails(vendorInfo.email);
    }

    // Fetch only this vendor's services
    fetch(`http://localhost:5000/api/services?vendorId=${vendorId}`)
      .then(res => res.json())
      .then(data => {
        const servicesCount = Array.isArray(data) ? data.length : 0;
        setServiceCount(servicesCount);
        setCounts(prevCounts => ({
          ...prevCounts,
          services: servicesCount
        }));
      })
      .catch(() => setServiceCount(0));

    // Fetch only this vendor's bookings (by their services)
    fetch(`http://localhost:5000/api/services?vendorId=${vendorId}`)
      .then(res => res.json())
      .then(async (services) => {
        if (!Array.isArray(services) || services.length === 0) {
          setBookings([]);
          setUniqueClients(0);
          return;
        }
        const serviceIds = services.map(s => s._id);
        // Fetch all bookings, then filter by serviceId
        const bookingsRes = await fetch('http://localhost:5000/api/bookings');
        const allBookings = await bookingsRes.json();
        const vendorBookings = allBookings.filter(b => serviceIds.includes(b.serviceId));
        setBookings(vendorBookings);
        
        // Update counts - check for Pending status for pending appointments
        const pendingBookings = vendorBookings.filter(b => 
          b.status === 'Booked' || b.status === 'Pending' || b.status === 'pending'
        );
        const completedBookings = vendorBookings.filter(b => 
          b.status === 'Done' || b.status === 'Confirmed' || b.status === 'confirmed'
        );
        
        setCounts(prevCounts => ({
          ...prevCounts,
          appointments: pendingBookings.length,
          bookings: completedBookings.length
        }));
        
        // Unique clients by customerPhone
        const uniquePhones = new Set(vendorBookings.map(b => b.customerPhone));
        setUniqueClients(uniquePhones.size);
      })
      .catch(() => {
        setBookings([]);
        setUniqueClients(0);
      });

    // Debug: log vendorInfo to help trace issues
    console.log('Dashboard vendorInfo:', vendorInfo);
  }, []);

  const fetchVendorDetails = async (email) => {
    try {
      const response = await fetch(`http://localhost:5000/api/vendor/details/${email}`);
      if (response.ok) {
        const data = await response.json();
        setVendorDetails(data);
        
        // Set followers count
        console.log('Vendor Details:', data);
        console.log('Followers Count:', data.followersCount);
        setCounts(prevCounts => ({
          ...prevCounts,
          followers: data.followersCount || 0
        }));
      }
    } catch (error) {
      console.error('Error fetching vendor details:', error);
    }
  };

  const updateBookingStatus = async (id, status) => {
    const confirmChange = window.confirm(`Mark this booking as ${status}?`);
    if (!confirmChange) return;

    try {
      const res = await fetch(`http://localhost:5000/api/bookings/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        setBookings(prev => prev.map(b => b._id === id ? { ...b, status } : b));
      } else {
        alert(data.message || "Failed to update booking");
      }
    } catch {
      alert("Server error");
    }
  };

  const doneBookingsCount = bookings.filter(b => b.status === 'Done').length;

  return (
    <div className={`${styles.dashboardContainer} ${isDarkMode ? styles.darkMode : ''}`}>
      <Sidebar isDarkMode={isDarkMode} />
      <main className={styles.mainContent}>
        <TopLayout title="Parlor Dashboard" onThemeToggle={handleThemeToggle} isDarkMode={isDarkMode} />

        {/* Premium Stats Dashboard */}
        <div className={styles.premiumStats}>
          <h2 className={styles.sectionTitle}>
            <IoStatsChart /> Business Performance Dashboard
          </h2>
          <div className={styles.statsGrid}>
            <div className={`${styles.statCard} ${styles.primary}`}>
              <div className={styles.statIcon}>
                <FaBoxOpen />
              </div>
              <div className={styles.statContent}>
                <h3>{counts.services}</h3>
                <p>Total Services</p>
              </div>
            </div>
            <div className={`${styles.statCard} ${styles.secondary}`}>
              <div className={styles.statIcon}>
                <FaCalendar />
              </div>
              <div className={styles.statContent}>
                <h3>{counts.appointments}</h3>
                <p>Pending Appointments</p>
              </div>
            </div>
            <div className={`${styles.statCard} ${styles.success}`}>
              <div className={styles.statIcon}>
                <FaCheckCircle />
              </div>
              <div className={styles.statContent}>
                <h3>{counts.bookings}</h3>
                <p>Completed Bookings</p>
              </div>
            </div>
            <div className={`${styles.statCard} ${styles.warning}`}>
              <div className={styles.statIcon}>
                <FaDollarSign />
              </div>
              <div className={styles.statContent}>
                <h3>Rs. {counts.revenue.toLocaleString()}</h3>
                <p>Total Revenue</p>
              </div>
            </div>
            <div className={`${styles.statCard} ${styles.info}`}>
              <div className={styles.statIcon}>
                <FaUsers />
              </div>
              <div className={styles.statContent}>
                <h3>{counts.followers}</h3>
                <p>Followers</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions Section */}
        <div className={styles.quickActions}>
          <h2 className={styles.sectionTitle}>
            <FaRocket/> Quick Actions
          </h2>
          <div className={styles.actionGrid}>
            <button className={styles.actionCard} onClick={() => navigate('/parlor/services')}>
              <div className={styles.actionIcon}>
                <FaBoxOpen />
              </div>
              <h4>Manage Services</h4>
              <p>Add, edit or remove services</p>
            </button>
            <button className={styles.actionCard} onClick={() => navigate('/parlor/appointments')}>
              <div className={styles.actionIcon}>
                <FaCalendar />
              </div>
              <h4>View Appointments</h4>
              <p>Manage bookings</p>
            </button>
            <button className={styles.actionCard} onClick={() => navigate('/parlor/appointments?filter=confirmed')}>
              <div className={styles.actionIcon}>
                <FaCheckCircle />
              </div>
              <h4>Booking History</h4>
              <p>Track all bookings</p>
            </button>
            <button className={styles.actionCard} onClick={() => navigate('/parlor/dashboard')}>
              <div className={styles.actionIcon}>
                <MdDashboard />
              </div>
              <h4>Manage Customize</h4>
              <p>View business insights</p>
            </button>
          </div>
        </div>

        {/* Bookings Section */}
        <div className={styles.bookings}>
          <h3>Upcoming Bookings</h3>
          {bookings.length === 0 ? (
            <p className={styles.noBookings}>No upcoming bookings.</p>
          ) : (
            <table className={styles.bookingTable}>
              <thead>
                <tr>
                  <th>Client ID</th>
                  <th>Service</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Manage</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b, i) => (
                  <tr key={b._id || i}>
                    <td>{b.userId?._id || "Unknown"}</td>
                    <td>{b.serviceId?.name || "N/A"}</td>
                    <td>{new Date(b.date).toLocaleDateString()}</td>
                    <td>{b.timeSlot}</td>
                    <td>
                      {b.status === 'Booked' ? (
                        <>
                          <button className={styles.editBtn} onClick={() => updateBookingStatus(b._id, 'Done')}>✔</button>
                          <button className={styles.cancelBtn} onClick={() => updateBookingStatus(b._id, 'Cancelled')}>✖</button>
                        </>
                      ) : (
                        <span style={{ color: b.status === 'Done' ? 'green' : 'red' }}>
                          {b.status.toUpperCase()}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
};

export default ParlorDashboard;