import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiPackage, FiTruck, FiEdit3 } from 'react-icons/fi';
import { FaMoon, FaSun } from 'react-icons/fa';
import Sidebar from '../../sidebar/Sidebar';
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
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h2>Orders Dashboard</h2>
            <p className={styles.subtitle}>Select an order type to view and manage</p>
          </div>
          <div className={styles.headerRight}>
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
                  : 'Vendor';
                return (<>
                  <img src={profileUrl} alt="Vendor" className={styles.userAvatar} />
                  <span className={styles.userName}>{name}</span>
                </>);
              })()}
            </div>
          </div>
        </div>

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