import React, { useEffect, useState } from "react";
import Sidebar from '../sidebar/Sidebar';
import style from './WeddingDashboard.module.css';
import { useNavigate } from 'react-router-dom';
import { FaMoon, FaSun } from 'react-icons/fa';

const WeddingDashboard = () => {
  const [vendor, setVendor] = useState({});
  const [isDarkMode, setIsDarkMode] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
    if (!vendorInfo) {
      navigate('/vendor/login', { replace: true });
      return;
    }
    if (vendorInfo.role !== 'Wedding Shop') {
      navigate('/parlor/dashboard', { replace: true });
      return;
    }
    setVendor(vendorInfo);
    
    // Load dark mode preference from localStorage
    const savedTheme = localStorage.getItem('vendorDarkMode');
    if (savedTheme === 'true') {
      setIsDarkMode(true);
      document.body.classList.add('vendorDarkMode');
    }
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

  return (
    <div className={`${style.dashboardContainer} ${isDarkMode ? style.darkMode : ''}`}>
      <Sidebar />
      <main className={style.mainContent}>
        <div className={style.header}>
          <h2>Wedding Dashboard</h2>
          <div className={style.userInfo}>
            <button 
              className={style.themeToggle}
              onClick={toggleDarkMode}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDarkMode ? <FaSun /> : <FaMoon />}
            </button>
            <img
              src={vendor.profilePicture ? `http://localhost:5000/uploads/vendorProfiles/${vendor.profilePicture}` : 'https://i.pravatar.cc/40'}
              alt="User"
              style={{ borderRadius: '50%', width: 40, height: 40, objectFit: 'cover' }}
            />
            <span>{vendor.firstName} {vendor.lastName}</span>
          </div>
        </div>

        <div className={style.cards}>
          <div className={style.card}><h3>Orders</h3><p>2</p></div>
          <div className={style.card}><h3>Products </h3><p>4</p></div>
          <div className={style.card}><h3>Clients</h3><p>4</p></div>
          <div className={style.card}><h3>Est. Revenue</h3><p>Rs. 3</p></div>
        </div>
      </main>
    </div>
  );
};
export default WeddingDashboard;
