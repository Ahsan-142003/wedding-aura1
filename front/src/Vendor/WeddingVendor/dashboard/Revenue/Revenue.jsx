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

  const chartData = [
    { month: 'Jan', revenue: 8000 },
    { month: 'Feb', revenue: 12000 },
    { month: 'Mar', revenue: 10000 },
    { month: 'Apr', revenue: 15200 },
    { month: 'May', revenue: 18000 },
    { month: 'Jun', revenue: 22000 },
  ];

  const transactions = [
    { id: 'TXN12345', date: '2023-10-28', customer: 'Ayesha Khan', amount: 'Rs. 2,500', status: 'Completed' },
    { id: 'TXN12346', date: '2023-10-27', customer: 'Fatima Ali', amount: 'Rs. 1,800', status: 'Completed' },
    { id: 'TXN12347', date: '2023-10-26', customer: 'Sana Ahmed', amount: 'Rs. 3,200', status: 'Completed' },
    { id: 'TXN12348', date: '2023-10-25', customer: 'Hira Shah', amount: 'Rs. 1,500', status: 'Refunded' },
    { id: 'TXN12349', date: '2023-10-24', customer: 'Amna Baig', amount: 'Rs. 2,000', status: 'Completed' },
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

          <div className={styles.chartContainer}>
            <h2>Monthly Revenue Overview</h2>
            <div className={styles.chart}>
              {chartData.map((data, index) => (
                <div key={index} className={styles.bar} style={{ height: `${(data.revenue / 25000) * 100}%` }}>
                  <span className={styles.barLabel}>{data.month}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.transactionsContainer}>
            <h2>Recent Transactions</h2>
            <table className={styles.transactionsTable}>
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((txn) => (
                  <tr key={txn.id}>
                    <td>{txn.id}</td>
                    <td>{txn.date}</td>
                    <td>{txn.customer}</td>
                    <td>{txn.amount}</td>
                    <td><span className={`${styles.statusBadge} ${styles[txn.status.toLowerCase()]}`}>{txn.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Revenue;
