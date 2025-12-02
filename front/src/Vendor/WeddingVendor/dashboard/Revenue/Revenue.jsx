import React, { useState, useEffect } from 'react';
import Sidebar from '../../sidebar/Sidebar';
import TopLayout from '../../sidebar/TopLayout';
import styles from './Revenue.module.css';

function Revenue() {
  // Sync with vendor dark mode from localStorage
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return localStorage.getItem('vendorDarkMode') === 'true';
    } catch (e) {
      return false;
    }
  });

  const handleThemeToggle = () => {
    setIsDarkMode((prev) => {
      const newMode = !prev;
      try {
        if (newMode) {
          document.body.classList.add('vendorDarkMode');
          localStorage.setItem('vendorDarkMode', 'true');
        } else {
          document.body.classList.remove('vendorDarkMode');
          localStorage.setItem('vendorDarkMode', 'false');
        }
      } catch (e) {
        // ignore
      }
      return newMode;
    });
  };

  // Fetch rental and product revenue from backend
  const [rentalRevenue, setRentalRevenue] = useState(0);
  const [productRevenue, setProductRevenue] = useState(0);
  const [customizationRevenue, setCustomizationRevenue] = useState(0);
  const [transactions, setTransactions] = useState([]);

  // Sync body class with dark mode on component mount and theme changes
  useEffect(() => {
    try {
      if (isDarkMode) {
        document.body.classList.add('vendorDarkMode');
        localStorage.setItem('vendorDarkMode', 'true');
      } else {
        document.body.classList.remove('vendorDarkMode');
        localStorage.setItem('vendorDarkMode', 'false');
      }
    } catch (e) {
      // ignore
    }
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
        
        console.log('Fetching revenues for vendorId:', vendorId);
        
        // Fetch rental revenue (only count completed rentals)
        const rentalRes = await fetch(`http://localhost:5000/api/bookings/rental/all?vendorId=${vendorId}`);
        const rentalBookings = await rentalRes.json();
        console.log('Rental Bookings:', rentalBookings);
        const rentalTotal = rentalBookings
          .filter(b => b.status === 'Completed')
          .reduce((sum, b) => sum + (b.price * (b.duration || 1)), 0);
        console.log('Rental Total:', rentalTotal);
        setRentalRevenue(rentalTotal);

        // Fetch product revenue (only accepted AND delivered items to match ProductOrders page)
        const productRes = await fetch(`http://localhost:5000/api/product-orders/vendor/${vendorId}`);
        const productOrders = await productRes.json();
        console.log('Product Orders Response:', productOrders);
        let productTotal = 0;
        productOrders.forEach(order => {
          console.log('Processing order:', order);
          order.items.forEach(item => {
            console.log('Item check:', {
              vendorStatus: item.vendorStatus,
              isDelivered: item.isDelivered,
              lineTotal: item.lineTotal,
              price: item.price,
              quantity: item.quantity
            });
            if (item.vendorStatus === 'Delivered') {
              const itemAmount = item.lineTotal || (item.price * item.quantity);
              console.log('Adding to productTotal:', itemAmount);
              productTotal += itemAmount;
            }
          });
        });
        console.log('Final Product Total:', productTotal);
        setProductRevenue(productTotal);

        // Fetch customization revenue (only accepted AND delivered orders)
        const customizeRes = await fetch(`http://localhost:5000/api/customize-orders/vendor/${vendorId}`);
        const customizeData = await customizeRes.json();
        console.log('Customization Orders Response:', customizeData);
        const customizeOrders = customizeData.orders || [];
        const customizeTotal = customizeOrders
          .filter(order => order.status === 'Delivered')
          .reduce((sum, order) => {
            const price = order.details?.price || 0;
            const quantity = order.details?.quantity || 1;
            return sum + (price * quantity);
          }, 0);
        console.log('Customization Total:', customizeTotal);
        setCustomizationRevenue(customizeTotal);

        // Fetch real customer transactions (delivered/completed orders)
        const allTransactions = [];
        let txnIdCounter = 1;

        // Add rental transactions (completed)
        rentalBookings
          .filter(b => b.status === 'Completed')
          .forEach(booking => {
            allTransactions.push({
              id: `RNT${String(txnIdCounter++).padStart(5, '0')}`,
              date: new Date(booking.createdAt).toLocaleDateString('en-CA'), // YYYY-MM-DD format
              customer: booking.customerName || 'N/A',
              amount: `Rs. ${(booking.price * (booking.duration || 1)).toLocaleString()}`,
              status: 'Completed',
              type: 'Rental',
              orderId: booking._id
            });
          });

        // Add product transactions (delivered)
        productOrders.forEach(order => {
          order.items.forEach(item => {
            if (item.vendorStatus === 'Delivered') {
              const itemAmount = item.lineTotal || (item.price * item.quantity);
              allTransactions.push({
                id: `PRD${String(txnIdCounter++).padStart(5, '0')}`,
                date: new Date(order.createdAt).toLocaleDateString('en-CA'),
                customer: order.customerName || order.userId?.fullName || order.userId?.email || 'N/A',
                amount: `Rs. ${itemAmount.toLocaleString()}`,
                status: 'Completed',
                type: 'Product',
                orderId: order._id
              });
            }
          });
        });

        // Add customization transactions (delivered)
        customizeOrders
          .filter(order => order.status === 'Delivered')
          .forEach(order => {
            const price = order.details?.price || 0;
            const quantity = order.details?.quantity || 1;
            const amount = price * quantity;
            allTransactions.push({
              id: `CST${String(txnIdCounter++).padStart(5, '0')}`,
              date: new Date(order.createdAt).toLocaleDateString('en-CA'),
              customer: order.userId?.fullName || order.userId?.email || 'N/A',
              amount: `Rs. ${amount.toLocaleString()}`,
              status: 'Completed',
              type: 'Customization',
              orderId: order._id
            });
          });

        // Sort transactions by date (newest first)
        allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        setTransactions(allTransactions);
      } catch (err) {
        console.error('Error fetching revenues:', err);
        setRentalRevenue(0);
        setProductRevenue(0);
        setCustomizationRevenue(0);
      }
    }
    fetchRevenues();
  }, []);

  const stats = [
    {
      icon: <span className={styles.rsIcon}>Rs</span>,
      label: 'Total Revenue',
      value: (rentalRevenue + productRevenue + customizationRevenue).toLocaleString(),
    },
    {
      icon: <span className={styles.rsIcon}>Rs</span>,
      label: 'Rental Revenue',
      value: rentalRevenue.toLocaleString(),
    },
    {
      icon: <span className={styles.rsIcon}>Rs</span>,
      label: 'Product Revenue',
      value: productRevenue.toLocaleString(),
    },
    {
      icon: <span className={styles.rsIcon}>Rs</span>,
      label: 'Customization Revenue',
      value: customizationRevenue.toLocaleString(),
    },
  ];

  return (
    <div className={`${styles.revenuePageContainer} ${isDarkMode ? styles.darkMode : ''}`}>
      <Sidebar isDarkMode={isDarkMode} />
      <main className={styles.mainContent}>
        <TopLayout title="Wedding Revenue" onThemeToggle={handleThemeToggle} isDarkMode={isDarkMode} />

        <div className={styles.revenuePage}>
          <div className={styles.statsGrid}>
            {stats.map((stat, index) => (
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
                  <th>Transaction ID</th>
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
                      <td>{txn.id}</td>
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
}

export default Revenue;
