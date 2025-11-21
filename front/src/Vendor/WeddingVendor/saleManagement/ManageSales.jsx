import React, { useState, useEffect } from 'react';
import axios from 'axios';
import styles from './ManageSales.module.css';
import Sidebar from '../sidebar/Sidebar';

const ManageSales = () => {
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [editingSale, setEditingSale] = useState({});

  const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
  const vendorId = vendorInfo ? vendorInfo._id : null;

  useEffect(() => {
    fetchRentals();
  }, []);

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
          <div className={styles.loading}>Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Sidebar />
      <div className={styles.content}>
        <h1 className={styles.title}>Manage Rental Sales</h1>
        
        {message && (
          <div className={`${styles.message} ${message.includes('Failed') ? styles.error : styles.success}`}>
            {message}
          </div>
        )}

        {rentals.length === 0 ? (
          <p className={styles.noRentals}>No rental products found. Add rental products first.</p>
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
                      {rental.salePercentage}% OFF
                    </div>
                  )}
                </div>

                <div className={styles.rentalInfo}>
                  <h3 className={styles.rentalName}>{rental.name}</h3>
                  <p className={styles.category}>{rental.category}</p>
                  
                  <div className={styles.priceSection}>
                    <div className={styles.priceInfo}>
                      <span className={rental.isOnSale ? styles.originalPrice : styles.currentPrice}>
                        Rs. {rental.price}
                      </span>
                      {rental.isOnSale && (
                        <span className={styles.discountedPrice}>
                          Rs. {calculateDiscountedPrice(rental.price, rental.salePercentage).toFixed(0)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className={styles.saleControls}>
                    <div className={styles.inputGroup}>
                      <label>Sale Percentage:</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="Enter % OFF"
                        value={editingSale[rental._id] !== undefined ? editingSale[rental._id] : (rental.isOnSale ? rental.salePercentage : '')}
                        onChange={(e) => handleSaleChange(rental._id, e.target.value)}
                        className={styles.saleInput}
                      />
                    </div>

                    <div className={styles.buttonGroup}>
                      <button
                        onClick={() => applySale(rental._id)}
                        className={styles.applyBtn}
                      >
                        Apply Sale
                      </button>
                      
                      {rental.isOnSale && (
                        <button
                          onClick={() => removeSale(rental._id)}
                          className={styles.removeBtn}
                        >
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
      </div>
    </div>
  );
};

export default ManageSales;
