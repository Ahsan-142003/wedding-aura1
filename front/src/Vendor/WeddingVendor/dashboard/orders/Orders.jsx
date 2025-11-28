import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiPackage, FiTruck, FiEdit3 } from 'react-icons/fi';
import { FaMoon, FaSun } from 'react-icons/fa';
import Sidebar from '../../sidebar/Sidebar';
import TopLayout from '../../sidebar/TopLayout';
import styles from './Orders.module.css';

const Orders = () => {
  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = React.useState(false);

  // Apply vendor dark mode on mount
  React.useEffect(() => {
    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') {
      setIsDarkMode(true);
      document.body.classList.add('vendorDarkMode');
    } else {
      setIsDarkMode(false);
      document.body.classList.remove('vendorDarkMode');
    }
  }, []);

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

  const orderTypes = [
    {
      id: 1,
      title: 'Product Orders',
      description: 'View and manage wedding product orders',
      icon: <FiPackage />,
      route: '/product-orders',
      color: '#5649c0'
    },
    {
      id: 2,
      title: 'Rental Orders',
      description: 'View and manage rental bookings',
      icon: <FiTruck />,
      route: '/rental-orders',
      color: '#28a745'
    },
    {
      id: 3,
      title: 'Customization Orders',
      description: 'View and manage customization orders',
      icon: <FiEdit3 />,
      route: '/customization-orders',
      color: '#fd7e14'
    }
  ];

  return (
    <div className={styles.containerGrid}>
      <div className={styles.sidebarWrapper}><Sidebar /></div>
      <main className={styles.mainContent}>
        <TopLayout title="My Orders" onThemeToggle={toggleDarkMode} isDarkMode={isDarkMode} />

        <div className={styles.ordersGrid}>
          {orderTypes.map(order => (
            <div 
              key={order.id} 
              className={styles.orderCard}
              onClick={() => navigate(order.route)}
              style={{ borderTopColor: order.color }}
            >
              <div className={styles.orderCardIcon} style={{ color: order.color }}>
                {order.icon}
              </div>
              <h3 className={styles.orderCardTitle}>{order.title}</h3>
              <p className={styles.orderCardDescription}>{order.description}</p>
              <button 
                className={styles.orderCardButton}
                style={{ backgroundColor: order.color }}
              >
                View Orders
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Orders;