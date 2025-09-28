import React, { useEffect, useState } from "react";
import Sidebar from '../sidebar/Sidebar';
import style from './ParlorDashboard.module.css';
import { useNavigate } from 'react-router-dom';

const ParlorDashboard = () => {
  const [serviceCount, setServiceCount] = useState(0);
  const [bookings, setBookings] = useState([]);
  const [uniqueClients, setUniqueClients] = useState(0);
  const [vendor, setVendor] = useState({});
  const navigate = useNavigate();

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

    // Fetch only this vendor's services
    fetch(`http://localhost:5000/api/services?vendorId=${vendorId}`)
      .then(res => res.json())
      .then(data => setServiceCount(Array.isArray(data) ? data.length : 0))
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
