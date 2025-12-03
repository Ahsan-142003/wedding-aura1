import React, { useState, useEffect } from 'react';
import Sidebar from '../../sidebar/Sidebar';
import TopLayout from '../../sidebar/TopLayout';
import styles from './RevenuePage.module.css';
import { FaDollarSign, FaCalendarAlt, FaClipboardList, FaRegChartBar, FaMoneyBillWave } from 'react-icons/fa';

function RevenuePage() {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // Initialize from localStorage immediately to prevent flashing
    const saved = localStorage.getItem('vendorDarkMode');
    return saved === 'true';
  });
  const handleThemeToggle = () => {
    setIsDarkMode((prev) => {
      const newMode = !prev;
      console.log('Revenue theme toggled:', newMode ? 'dark' : 'light');
      return newMode;
    });
  };

  // Fetch service revenue from backend
  const [serviceRevenue, setServiceRevenue] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState([]);

  // Sync body class with dark mode on component mount and theme changes
  useEffect(() => {
    console.log('RevenuePage mounted with theme:', isDarkMode ? 'dark' : 'light');
    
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
    
    // Cleanup function
    return () => {
      // Leave theme classes as they might be needed by other pages
    };
  }, [isDarkMode]);
  
  useEffect(() => {
    async function fetchRevenues() {
      try {
        // Get vendorId from localStorage (assuming vendorInfo is stored)
        const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
        const vendorId = vendorInfo?._id;
        if (!vendorId) {
          console.log('No vendorId found');
          return;
        }
        
        console.log('Fetching service revenues for vendorId:', vendorId);
        
        // First, get all services for this vendor
        const servicesRes = await fetch(`http://localhost:5000/api/services`);
        const allServices = await servicesRes.json();
        const vendorServices = allServices.filter(service => service.vendorId === vendorId);
        const vendorServiceIds = vendorServices.map(service => service._id);
        
        console.log('Vendor Services:', vendorServices);
        console.log('Vendor Service IDs:', vendorServiceIds);
        
        // Fetch all bookings and filter for vendor's services
        const bookingsRes = await fetch(`http://localhost:5000/api/bookings`);
        const allBookings = await bookingsRes.json();
        
        const vendorBookings = allBookings.filter(booking => 
          vendorServiceIds.includes(booking.serviceId)
        );
        
        console.log('Vendor Bookings:', vendorBookings);
        
        const serviceTotal = vendorBookings
          .filter(b => b.status === 'Completed')
          .reduce((sum, b) => sum + (b.price || 0), 0);
        console.log('Service Total:', serviceTotal);
        setServiceRevenue(serviceTotal);

        // Fetch real customer transactions (confirmed services)
        const allTransactions = [];
        let txnIdCounter = 1;

        // Add service transactions (completed)
        vendorBookings
          .filter(b => b.status === 'Completed')
          .forEach(booking => {
            // Find the service name for this booking
            const service = vendorServices.find(s => s._id === booking.serviceId);
            const serviceName = service ? service.name : 'N/A';
            
            allTransactions.push({
              id: `SRV${String(txnIdCounter++).padStart(5, '0')}`,
              serviceName: serviceName,
              date: new Date(booking.createdAt).toLocaleDateString('en-CA'), // YYYY-MM-DD format
              customer: booking.customerName || 'N/A',
              amount: `Rs. ${(booking.price || 0).toLocaleString()}`,
              status: 'Completed',
              type: 'Service',
              orderId: booking._id
            });
          });

        // Sort transactions by date (newest first)
        allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        setTransactions(allTransactions);

        // Calculate today, monthly, yearly revenue
        const today = new Date();
        const todayStr = today.toLocaleDateString('en-CA'); // YYYY-MM-DD format
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();

        const todayRevenue = vendorBookings
          .filter(b => b.status === 'Completed' && new Date(b.createdAt).toLocaleDateString('en-CA') === todayStr)
          .reduce((sum, b) => sum + (b.price || 0), 0);

        const monthlyRevenue = vendorBookings
          .filter(b => {
            const bookingDate = new Date(b.createdAt);
            return b.status === 'Completed' && 
                   bookingDate.getMonth() === currentMonth && 
                   bookingDate.getFullYear() === currentYear;
          })
          .reduce((sum, b) => sum + (b.price || 0), 0);

        const yearlyRevenue = vendorBookings
          .filter(b => {
            const bookingDate = new Date(b.createdAt);
            return b.status === 'Completed' && bookingDate.getFullYear() === currentYear;
          })
          .reduce((sum, b) => sum + (b.price || 0), 0);

        // Update stats with calculated values
        setStats([
          {
            icon: <span className={styles.rsIcon}>Rs</span>,
            label: 'Total Revenue',
            value: serviceTotal.toLocaleString(),
          },
          {
            icon: <span className={styles.rsIcon}>Rs</span>,
            label: 'Today Revenue',
            value: todayRevenue.toLocaleString(),
          },
          {
            icon: <span className={styles.rsIcon}>Rs</span>,
            label: 'Monthly Revenue',
            value: monthlyRevenue.toLocaleString(),
          },
          {
            icon: <span className={styles.rsIcon}>Rs</span>,
            label: 'Yearly Revenue',
            value: yearlyRevenue.toLocaleString(),
          },
        ]);
      } catch (err) {
        console.error('Error fetching revenues:', err);
        setServiceRevenue(0);
        setTransactions([]);
        setStats([
          {
            icon: <span className={styles.rsIcon}>Rs</span>,
            label: 'Total Revenue',
            value: '0',
          },
          {
            icon: <span className={styles.rsIcon}>Rs</span>,
            label: 'Today Revenue',
            value: '0',
          },
          {
            icon: <span className={styles.rsIcon}>Rs</span>,
            label: 'Monthly Revenue',
            value: '0',
          },
          {
            icon: <span className={styles.rsIcon}>Rs</span>,
            label: 'Yearly Revenue',
            value: '0',
          },
        ]);
      }
    }
    fetchRevenues();
  }, []);

  // Default stats (will be overridden by real data)
  const defaultStats = [
    {
      icon: <span className={styles.rsIcon}>Rs</span>,
      label: 'Total Revenue',
      value: '0',
    },
    {
      icon: <span className={styles.rsIcon}>Rs</span>,
      label: 'Today Revenue',
      value: '0',
    },
    {
      icon: <span className={styles.rsIcon}>Rs</span>,
      label: 'Monthly Revenue',
      value: '0',
    },
    {
      icon: <span className={styles.rsIcon}>Rs</span>,
      label: 'Yearly Revenue',
      value: '0',
    },
  ];


  return (
    <div className={`${styles.revenuePageContainer} ${isDarkMode ? styles.darkMode : ''}`}>
      <Sidebar isDarkMode={isDarkMode} />
      <main className={styles.mainContent}>
        <TopLayout title="Parlor Revenue" onThemeToggle={handleThemeToggle} isDarkMode={isDarkMode} />

        <div className={styles.revenuePage}>
          

          <div className={styles.statsGrid}>
            {(stats.length > 0 ? stats : defaultStats).map((stat, index) => (
              <div key={index} className={styles.statCard}>
                <div className={styles.statIcon}>{stat.icon}</div>
                <div className={styles.statInfo}>
                  <p className={styles.statLabel}>{stat.label}</p>
                  <h3 className={styles.statValue}>{stat.value}</h3>
                </div>
              </div>
            ))}
          </div>

          <div className={styles.transactionsContainer}>
            <h2>Recent Transactions</h2>
            <table className={styles.transactionsTable}>
              <thead>
                <tr>
                  <th>Service Name</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length > 0 ? (
                  transactions.map((txn) => (
                    <tr key={txn.id}>
                      <td><strong>{txn.serviceName}</strong></td>
                      <td>{txn.date}</td>
                      <td>{txn.customer}</td>
                      <td><span className={styles.typeBadge}>{txn.type}</span></td>
                      <td>{txn.amount}</td>
                      <td><span className={`${styles.statusBadge} ${styles[txn.status.toLowerCase()]}`}>{txn.status}</span></td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '20px' }}>
                      No completed transactions found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

export default RevenuePage;
