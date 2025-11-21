import React, { useState, useEffect } from 'react';
import axios from 'axios';
import styles from './ManageSales.module.css';
import Sidebar from '../sidebar/Sidebar';

const ManageSales = () => {
  const [activeTab, setActiveTab] = useState('rental'); // 'product', 'rental', 'customize'
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [editingSale, setEditingSale] = useState({});

  const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
  const vendorId = vendorInfo ? vendorInfo._id : null;

  useEffect(() => {
    if (activeTab === 'rental') {
      fetchRentals();
    }
  }, [activeTab]);

  const fetchRentals = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/rentals?vendorId=${vendorId}`);
      setRentals(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching rentals:', error);
      setMessage('Failed to load rental products');
      setLoading(false);
    }
  };

  const handleSaleChange = (rentalId, value) => {
    setEditingSale(prev => ({
      ...prev,
      [rentalId]: value
    }));
  };

  const applySale = async (rentalId) => {
    const salePercentage = editingSale[rentalId] || 0;
    
    if (salePercentage < 0 || salePercentage > 100) {
      setMessage('Sale percentage must be between 0 and 100');
      return;
    }

    try {
      await axios.put(`http://localhost:5000/api/rentals/sale/${rentalId}`, {
        salePercentage: Number(salePercentage),
        isOnSale: salePercentage > 0
      });
      
      setMessage('Sale applied successfully!');
      fetchRentals();
      
      // Clear the editing state for this rental
      setEditingSale(prev => {
        const newState = { ...prev };
        delete newState[rentalId];
        return newState;
      });

      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error applying sale:', error);
      setMessage('Failed to apply sale');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const removeSale = async (rentalId) => {
    try {
      await axios.put(`http://localhost:5000/api/rentals/remove-sale/${rentalId}`);
      setMessage('Sale removed successfully!');
      fetchRentals();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error removing sale:', error);
      setMessage('Failed to remove sale');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const calculateDiscountedPrice = (price, salePercentage) => {
    return price - (price * salePercentage / 100);
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <Sidebar />
        <div className={styles.content}>
          <div className={styles.loadingContainer}>
            <div className={styles.loader}></div>
            <p>Loading your sales dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Sidebar />
      <div className={styles.content}>
        <div className={styles.header}>
          <h1 className={styles.title}>Manage Sales</h1>
          <p className={styles.subtitle}>Boost your revenue with strategic discounts and promotions</p>
        </div>
        
        {/* Tab Navigation */}
        <div className={styles.tabContainer}>
          <button
            className={`${styles.tab} ${activeTab === 'product' ? styles.activeTab : ''} ${styles.disabledTab}`}
            disabled
            title="Coming Soon"
          >
            <span className={styles.tabIcon}>📦</span>
            Product Sales
            <span className={styles.comingSoon}>Coming Soon</span>
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'rental' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('rental')}
          >
            <span className={styles.tabIcon}>🏠</span>
            Rental Sales
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'customize' ? styles.activeTab : ''} ${styles.disabledTab}`}
            disabled
            title="Coming Soon"
          >
            <span className={styles.tabIcon}>🎨</span>
            Customization Sales
            <span className={styles.comingSoon}>Coming Soon</span>
          </button>
        </div>
        
        {message && (
          <div className={`${styles.message} ${message.includes('Failed') ? styles.error : styles.success}`}>
            <span className={styles.messageIcon}>
              {message.includes('Failed') ? '⚠️' : '✅'}
            </span>
            {message}
          </div>
        )}

        {/* Rental Sales Content */}
        {activeTab === 'rental' && (
          <>
            {loading ? (
              <div className={styles.loadingContainer}>
                <div className={styles.loader}></div>
                <p>Loading rental products...</p>
              </div>
            ) : rentals.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>🏠</div>
                <h3>No Rental Products Found</h3>
                <p>Add rental products to start creating sales and promotions</p>
                <button className={styles.primaryButton}>Add Rental Product</button>
              </div>
            ) : (
              <div className={styles.rentalGrid}>
                {rentals.map(rental => (
                  <div key={rental._id} className={styles.rentalCard}>
                    <div className={styles.imageContainer}>
                      <img
                        src={`http://localhost:5000${rental.image}`}
                        alt={rental.name}
                        className={styles.rentalImage}
                      />
                      {rental.isOnSale && (
                        <div className={styles.saleBadge}>
                          <span className={styles.saleText}>{rental.salePercentage}% OFF</span>
                        </div>
                      )}
                      <div className={styles.cardOverlay}></div>
                    </div>

                    <div className={styles.rentalInfo}>
                      <div className={styles.rentalHeader}>
                        <h3 className={styles.rentalName}>{rental.name}</h3>
                        <span className={styles.category}>{rental.category}</span>
                      </div>
                      
                      <div className={styles.priceSection}>
                        <div className={styles.priceInfo}>
                          <span className={rental.isOnSale ? styles.originalPrice : styles.currentPrice}>
                            Rs. {rental.price}
                          </span>
                          {rental.isOnSale && (
                            <div className={styles.discountContainer}>
                              <span className={styles.discountedPrice}>
                                Rs. {calculateDiscountedPrice(rental.price, rental.salePercentage).toFixed(0)}
                              </span>
                              <span className={styles.saveText}>You save Rs. {(rental.price * rental.salePercentage / 100).toFixed(0)}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className={styles.saleControls}>
                        <div className={styles.inputGroup}>
                          <label className={styles.inputLabel}>
                            <span className={styles.labelIcon}>🎯</span>
                            Sale Percentage
                          </label>
                          <div className={styles.inputWrapper}>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="Enter % OFF"
                              value={editingSale[rental._id] !== undefined ? editingSale[rental._id] : (rental.isOnSale ? rental.salePercentage : '')}
                              onChange={(e) => handleSaleChange(rental._id, e.target.value)}
                              className={styles.saleInput}
                            />
                            <span className={styles.inputSuffix}>%</span>
                          </div>
                        </div>

                        <div className={styles.buttonGroup}>
                          <button
                            onClick={() => applySale(rental._id)}
                            className={styles.applyBtn}
                          >
                            <span className={styles.btnIcon}>🎁</span>
                            Apply Sale
                          </button>
                          
                          {rental.isOnSale && (
                            <button
                              onClick={() => removeSale(rental._id)}
                              className={styles.removeBtn}
                            >
                              <span className={styles.btnIcon}>❌</span>
                              Remove Sale
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Product Sales Content - Disabled */}
        {activeTab === 'product' && (
          <div className={styles.comingSoonContent}>
            <div className={styles.comingSoonIcon}>🚀</div>
            <h3>Product Sales Management</h3>
            <p>We're working hard to bring you product sales management features. Stay tuned!</p>
          </div>
        )}

        {/* Customization Sales Content - Disabled */}
        {activeTab === 'customize' && (
          <div className={styles.comingSoonContent}>
            <div className={styles.comingSoonIcon}>🎨</div>
            <h3>Customization Sales Management</h3>
            <p>Customization sales features are coming soon to help you boost your business!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageSales;