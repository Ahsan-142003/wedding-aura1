import React, { useEffect, useState } from "react";
import Sidebar from '../sidebar/Sidebar';
import style from './WeddingDashboard.module.css';
import { useNavigate } from 'react-router-dom';
import {
  FaMoon,
  FaSun,
  FaBoxOpen,
  FaTshirt,
  FaShoppingBag,
  FaDollarSign,
  FaUsers,
  FaStar,
  FaRocket
} from 'react-icons/fa';
import { MdDashboard } from 'react-icons/md';
import { IoStatsChart } from 'react-icons/io5';

const WeddingDashboard = () => {
  const [vendor, setVendor] = useState({});
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [vendorDetails, setVendorDetails] = useState(null);
  const [products, setProducts] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customizeOrders, setCustomizeOrders] = useState([]);
  const navigate = useNavigate();
  
  // State for counts
  const [counts, setCounts] = useState({
    products: 0,
    rentals: 0,
    orders: 0,
    customizeOrders: 0,
    followers: 0,
    revenue: 125430
  });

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
    const vendorId = vendorInfo?._id;
    
    // Fetch vendor details
    if (vendorInfo.email) {
      fetchVendorDetails(vendorInfo.email);
    }
    
    // Fetch products
    fetch(`http://localhost:5000/api/products?vendorId=${vendorId}`)
      .then(res => res.json())
      .then(data => {
        const productsData = Array.isArray(data) ? data : [];
        setProducts(productsData);
        setCounts(prevCounts => ({
          ...prevCounts,
          products: productsData.length
        }));
      })
      .catch(() => setProducts([]));
    
    // Fetch rentals
    fetch(`http://localhost:5000/api/rentals?vendorId=${vendorId}`)
      .then(res => res.json())
      .then(data => {
        const rentalsData = Array.isArray(data) ? data : [];
        setRentals(rentalsData);
        setCounts(prevCounts => ({
          ...prevCounts,
          rentals: rentalsData.length
        }));
      })
      .catch(() => setRentals([]));
    
    // Fetch orders
    fetch(`http://localhost:5000/api/orders?vendorId=${vendorId}`)
      .then(res => res.json())
      .then(data => {
        const ordersData = Array.isArray(data) ? data : [];
        // Filter only pending orders
        const pendingOrders = ordersData.filter(order => order.status === 'Pending' || order.status === 'pending');
        setOrders(pendingOrders);
        setCounts(prevCounts => ({
          ...prevCounts,
          orders: pendingOrders.length
        }));
      })
      .catch(() => setOrders([]));
    
    // Fetch customize orders - Count customize products for now
    fetch(`http://localhost:5000/api/customize?vendorId=${vendorId}`)
      .then(res => res.json())
      .then(data => {
        const customizeData = Array.isArray(data) ? data : [];
        // For now, just count customize products as placeholder
        // Later you can implement proper order tracking
        setCustomizeOrders(customizeData);
        setCounts(prevCounts => ({
          ...prevCounts,
          customizeOrders: customizeData.length
        }));
      })
      .catch(() => {
        setCustomizeOrders([]);
        setCounts(prevCounts => ({
          ...prevCounts,
          customizeOrders: 0
        }));
      });
    
    // Load dark mode preference from localStorage
    const savedTheme = localStorage.getItem('vendorDarkMode');
    if (savedTheme === 'true') {
      setIsDarkMode(true);
      document.body.classList.add('vendorDarkMode');
    }
  }, [navigate]);

  const fetchVendorDetails = async (email) => {
    try {
      const response = await fetch(`http://localhost:5000/api/vendor/details/${email}`);
      if (response.ok) {
        const data = await response.json();
        setVendorDetails(data);
        
        // Set followers count
        setCounts(prevCounts => ({
          ...prevCounts,
          followers: data.followersCount || 0
        }));
      }
    } catch (error) {
      console.error('Error fetching vendor details:', error);
    }
  };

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
          <div className={style.card}><h3>Orders</h3><p>{counts.orders}</p></div>
          <div className={style.card}><h3>Products </h3><p>{counts.products}</p></div>
          <div className={style.card}><h3>Rentals</h3><p>{counts.rentals}</p></div>
          <div className={style.card}><h3>Est. Revenue</h3><p>Rs. {counts.revenue.toLocaleString()}</p></div>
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
                <h3>{counts.products}</h3>
                <p>Total Products</p>
              </div>
            </div>
            <div className={`${style.statCard} ${style.secondary}`}>
              <div className={style.statIcon}>
                <FaTshirt />
              </div>
              <div className={style.statContent}>
                <h3>{counts.rentals}</h3>
                <p>Rental Items</p>
              </div>
            </div>
            <div className={`${style.statCard} ${style.success}`}>
              <div className={style.statIcon}>
                <FaShoppingBag />
              </div>
              <div className={style.statContent}>
                <h3>{counts.customizeOrders}</h3>
                <p>Customize Orders</p>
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
          </div>
        </div>

        {/* Quick Actions Section */}
        <div className={style.quickActions}>
          <h2 className={style.sectionTitle}>
            <FaRocket /> Quick Actions
          </h2>
          <div className={style.actionGrid}>
            <button className={style.actionCard} onClick={() => navigate('/wedding/products')}>
              <div className={style.actionIcon}>
                <FaBoxOpen />
              </div>
              <h4>Manage Products</h4>
              <p>Add, edit or remove products</p>
            </button>
            <button className={style.actionCard} onClick={() => navigate('/wedding/add-rental')}>
              <div className={style.actionIcon}>
                <FaTshirt />
              </div>
              <h4>Manage Rentals</h4>
              <p>Update rental inventory</p>
            </button>
            <button className={style.actionCard} onClick={() => navigate('/wedding/orders')}>
              <div className={style.actionIcon}>
                <FaShoppingBag />
              </div>
              <h4>View Orders</h4>
              <p>Process and track orders</p>
            </button>
            <button className={style.actionCard} onClick={() => navigate('/wedding/customize')}>
              <div className={style.actionIcon}>
                <MdDashboard />
              </div>
              <h4>Manage Customize</h4>
              <p>View business insights</p>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
export default WeddingDashboard;
