import React, { useEffect, useState } from "react";
import Sidebar from '../sidebar/Sidebar';
import style from './ParlorDashboard.module.css';
import { useNavigate } from 'react-router-dom';
import {
  FaBoxOpen,
  FaTshirt,
  FaShoppingBag,
  FaDollarSign,
  FaUsers,
  FaStar,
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
  const navigate = useNavigate();
  
  // State for counts - Parlor specific
  const [counts, setCounts] = useState({
    services: 0,
    appointments: 0,
    bookings: 0,
    followers: 0,
    revenue: 125430
  });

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
    <div className={style.dashboardContainer}>
      <Sidebar />
      <main className={style.mainContent}>
        <div className={style.header}>
          <h2>Parlor Dashboard</h2>
          <div className={style.userInfo}>
            <img
              src={vendor && vendor.profilePicture ? `http://localhost:5000/uploads/vendorProfiles/${vendor.profilePicture}` : 'https://i.pravatar.cc/40'}
              alt="User"
              style={{ borderRadius: '50%', width: 40, height: 40, objectFit: 'cover' }}
            />
            <span>
              {vendor && (vendor.firstName || vendor.lastName)
                ? `${vendor.firstName || ''} ${vendor.lastName || ''}`.trim()
                : 'Vendor'}
            </span>
          </div>
        </div>

        <div className={style.cards}>
          <div className={style.card}><h3>Appointments</h3><p>{bookings.length}</p></div>
          <div className={style.card}><h3>Services Offered</h3><p>{serviceCount}</p></div>
          <div className={style.card}><h3>Clients Served</h3><p>{uniqueClients}</p></div>
          <div className={style.card}><h3>Total Revenue</h3><p>Rs {doneBookingsCount * 2000}</p></div>
        </div>

        {/* Premium Stats Dashboard */}
        <div className={style.premiumStats}>
          <h2 className={style.sectionTitle}>
            <IoStatsChart /> Business Performance Dashboard
          </h2>
          <div className={style.statsGrid}>
            <div className={`${style.statCard} ${style.primary}`}>
              <div className={style.statIcon}>
                <FaBoxOpen />
              </div>
              <div className={style.statContent}>
                <h3>{counts.services}</h3>
                <p>Total Services</p>
              </div>
            </div>
            <div className={`${style.statCard} ${style.secondary}`}>
              <div className={style.statIcon}>
                <FaCalendar />
              </div>
              <div className={style.statContent}>
                <h3>{counts.appointments}</h3>
                <p>Pending Appointments</p>
              </div>
            </div>
            <div className={`${style.statCard} ${style.success}`}>
              <div className={style.statIcon}>
                <FaCheckCircle />
              </div>
              <div className={style.statContent}>
                <h3>{counts.bookings}</h3>
                <p>Completed Bookings</p>
              </div>
            </div>
            <div className={`${style.statCard} ${style.warning}`}>
              <div className={style.statIcon}>
                <FaDollarSign />
              </div>
              <div className={style.statContent}>
                <h3>Rs. {counts.revenue.toLocaleString()}</h3>
                <p>Total Revenue</p>
              </div>
            </div>
            <div className={`${style.statCard} ${style.info}`}>
              <div className={style.statIcon}>
                <FaUsers />
              </div>
              <div className={style.statContent}>
                <h3>{counts.followers}</h3>
                <p>Followers</p>
              </div>
            </div>
            <div className={`${style.statCard} ${style.danger}`}>
              <div className={style.statIcon}>
                <FaStar />
              </div>
              <div className={style.statContent}>
                <h3>4.8/5</h3>
                <p>Customer Rating</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions Section */}
        <div className={style.quickActions}>
          <h2 className={style.sectionTitle}>
            <FaRocket /> Quick Actions
          </h2>
          <div className={style.actionGrid}>
            <button className={style.actionCard} onClick={() => navigate('/parlor/services')}>
              <div className={style.actionIcon}>
                <FaBoxOpen />
              </div>
              <h4>Manage Services</h4>
              <p>Add, edit or remove services</p>
            </button>
            <button className={style.actionCard} onClick={() => navigate('/parlor/appointments')}>
              <div className={style.actionIcon}>
                <FaCalendar />
              </div>
              <h4>View Appointments</h4>
              <p>Manage bookings</p>
            </button>
            <button className={style.actionCard} onClick={() => navigate('/parlor/appointments?filter=confirmed')}>
              <div className={style.actionIcon}>
                <FaCheckCircle />
              </div>
              <h4>Booking History</h4>
              <p>Track all bookings</p>
            </button>
            <button className={style.actionCard} onClick={() => navigate('/parlor/dashboard')}>
              <div className={style.actionIcon}>
                <MdDashboard />
              </div>
              <h4>Analytics Dashboard</h4>
              <p>View business insights</p>
            </button>
          </div>
        </div>

        <div className={style.bookings}>
          <h3>Upcoming Bookings</h3>
          {bookings.length === 0 ? (
            <p>No upcoming bookings.</p>
          ) : (
            <table className={style.bookingTable}>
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
                          <button className={style.editBtn} onClick={() => updateBookingStatus(b._id, 'Done')}>✔</button>
                          <button className={style.cancelBtn} onClick={() => updateBookingStatus(b._id, 'Cancelled')}>✖</button>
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
