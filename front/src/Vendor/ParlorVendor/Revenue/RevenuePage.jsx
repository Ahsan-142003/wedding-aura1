import React, { useState, useEffect } from 'react';
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';
import styles from './RevenuePage.module.css';
import { FaDollarSign, FaCalendarAlt, FaClipboardList, FaRegChartBar } from 'react-icons/fa';

const RevenuePage = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem('vendorDarkMode');
    setIsDarkMode(savedTheme === 'true');
  }, []);

  const handleThemeToggle = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);
    localStorage.setItem('vendorDarkMode', newDarkMode);
  };

  // Dummy data for demonstration
  const stats = [
    {
      icon: <FaDollarSign />,
      label: 'Total Revenue',
      value: 'Rs. 125,430',
      change: '+12.5%',
      changeType: 'increase',
    },
    {
      icon: <FaCalendarAlt />,
      label: 'Monthly Revenue',
      value: 'Rs. 15,200',
      change: '-2.1%',
      changeType: 'decrease',
    },
    {
      icon: <FaClipboardList />,
      label: 'Total Bookings',
      value: '210',
      change: '+5',
      changeType: 'increase',
    },
    {
      icon: <FaRegChartBar />,
      label: 'Avg. Booking Value',
      value: 'Rs. 597',
      change: '+1.8%',
      changeType: 'increase',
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
        <TopLayout title="Parlor Revenue" onThemeToggle={handleThemeToggle} isDarkMode={isDarkMode} />

        <div className={styles.revenuePage}>
          <div className={styles.header}>
            <h1>Parlor Revenue</h1>
            <p>Welcome to your revenue dashboard.</p>
          </div>

          <div className={styles.statsGrid}>
            {stats.map((stat, index) => (
              <div key={index} className={styles.statCard}>
                <div className={styles.statIcon}>{stat.icon}</div>
                <div className={styles.statInfo}>
                  <p className={styles.statLabel}>{stat.label}</p>
                  <h3 className={styles.statValue}>{stat.value}</h3>
                  <p className={`${styles.statChange} ${styles[stat.changeType]}`}>{stat.change}</p>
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
};

export default RevenuePage;
