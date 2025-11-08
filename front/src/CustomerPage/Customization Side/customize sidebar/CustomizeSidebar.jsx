import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSettings } from 'react-icons/fi';
import styles from './CustomizeSidebar.module.css';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';

// Sidebar showing user's customization items (fetched from /api/customize)
// Props: openDefault (bool) to start open when routed directly.
const CustomizeSidebar = ({ openDefault = false }) => {
  const [isOpen, setIsOpen] = useState(openDefault);
  const [isRentalOpen, setIsRentalOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAppointmentOpen, setIsAppointmentOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      if (!token) {
        setItems([]);
        setLoading(false);
        return;
      }
      
      // Fetch customize cart items instead of all customize products
      const response = await fetch(`${API_BASE}/api/customize/cart`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setItems(Array.isArray(data) ? data : []);
      } else if (response.status === 401) {
        console.warn('User not authenticated');
        setItems([]);
      } else {
        console.warn('Customize cart fetch failed status:', response.status);
      }
    } catch (err) {
      console.error('Error fetching customize cart items:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) fetchItems();
  }, [isOpen, fetchItems]);

  // Allow external triggers: window.dispatchEvent(new Event('customizeSidebar:open'));
  useEffect(() => {
    const openHandler = () => setIsOpen(true);
    window.addEventListener('customizeSidebar:open', openHandler);
    return () => window.removeEventListener('customizeSidebar:open', openHandler);
  }, []);

  // Respond to rental sidebar open/close: close this panel and hide trigger when rental is open
  useEffect(() => {
    const onRentalOpen = () => { setIsOpen(false); setIsRentalOpen(true); };
    const onRentalClose = () => { setIsRentalOpen(false); };
    window.addEventListener('rentalSidebar:open', onRentalOpen);
    window.addEventListener('rentalSidebar:close', onRentalClose);
    return () => {
      window.removeEventListener('rentalSidebar:open', onRentalOpen);
      window.removeEventListener('rentalSidebar:close', onRentalClose);
    };
  }, []);

  // Listen for cart sidebar open/close
  useEffect(() => {
    const onCartOpen = () => { setIsOpen(false); setIsCartOpen(true); };
    const onCartClose = () => { setIsCartOpen(false); };
    window.addEventListener('cartSidebar:open', onCartOpen);
    window.addEventListener('cartSidebar:close', onCartClose);
    return () => {
      window.removeEventListener('cartSidebar:open', onCartOpen);
      window.removeEventListener('cartSidebar:close', onCartClose);
    };
  }, []);

  // Listen for appointment sidebar open/close
  useEffect(() => {
    const onAppointmentOpen = () => { setIsOpen(false); setIsAppointmentOpen(true); };
    const onAppointmentClose = () => { setIsAppointmentOpen(false); };
    window.addEventListener('appointmentSidebar:open', onAppointmentOpen);
    window.addEventListener('appointmentSidebar:close', onAppointmentClose);
    return () => {
      window.removeEventListener('appointmentSidebar:open', onAppointmentOpen);
      window.removeEventListener('appointmentSidebar:close', onAppointmentClose);
    };
  }, []);

  // Broadcast open/close events
  useEffect(() => {
    if (isOpen) {
      window.dispatchEvent(new Event('customizeSidebar:open'));
    } else {
      window.dispatchEvent(new Event('customizeSidebar:close'));
    }
  }, [isOpen]);

  // Refresh signal
  useEffect(() => {
    fetchItems();
    const refreshHandler = () => fetchItems();
    const cartUpdateHandler = () => fetchItems();
    window.addEventListener('customizeSidebar:refresh', refreshHandler);
    window.addEventListener('cart:updated', cartUpdateHandler);
    return () => {
      window.removeEventListener('customizeSidebar:refresh', refreshHandler);
      window.removeEventListener('cart:updated', cartUpdateHandler);
    };
  }, [fetchItems]);

  const toggleSidebar = () => setIsOpen(p => !p);

  const handleViewDetails = (item) => {
    if (!item?.customizeId) return;
    navigate(`/customize-details/${item.customizeId}`);
  };

  const handleRemoveItem = async (itemId) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      
      const response = await fetch(`${API_BASE}/api/customize/cart/item/${itemId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        fetchItems();
        window.dispatchEvent(new Event('cart:updated'));
      } else {
        console.error('Failed to remove item');
      }
    } catch (err) {
      console.error('Error removing item:', err);
    }
  };

  const handleQuantityChange = async (itemId, newQuantity) => {
    if (newQuantity < 1) return;
    
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      
      const response = await fetch(`${API_BASE}/api/customize/cart/item/${itemId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ quantity: newQuantity })
      });
      
      if (response.ok) {
        fetchItems();
        window.dispatchEvent(new Event('cart:updated'));
      } else {
        console.error('Failed to update quantity');
      }
    } catch (err) {
      console.error('Error updating quantity:', err);
    }
  };

  const count = items.length;

  return (
    <>
      {!isOpen && !isRentalOpen && !isCartOpen && !isAppointmentOpen && (
        <button
          type="button"
          className={styles.customizeTrigger}
          onClick={toggleSidebar}
          aria-label={`Open customization panel, ${count} item${count === 1 ? '' : 's'}`}
        >
          <FiSettings className={styles.customizeTriggerIcon} />
          <span className={styles.customizeTriggerText}>Customize ({count})</span>
        </button>
      )}

      {isOpen && (
        <div className={`${styles.customizePanelLeft} ${isOpen ? styles.customizePanelOpen : ''}`}>
          <button
            className={styles.customizeCloseBtn}
            onClick={toggleSidebar}
            aria-label="Close customization panel"
          >
            ×
          </button>

            <div className={styles.customizeHeader}>
              <h3 className={styles.customizeTitle}>Customization Items</h3>
              <p className={styles.customizeSubtitle}>Browse tailored products & quick view</p>
            </div>

            {loading ? (
              <div className={styles.customizeLoading}>
                <div className={styles.customizeSpinner}></div>
                <p>Loading items...</p>
              </div>
            ) : count === 0 ? (
              <div className={styles.customizeEmpty}>
                <div className={styles.customizeEmptyIcon}>🧵</div>
                <p className={styles.customizeEmptyText}>No customization items yet</p>
                <button
                  type="button"
                  className={styles.customizePrimaryBtn}
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/customization/home');
                  }}
                >
                  Explore Customization
                </button>
              </div>
            ) : (
              <div className={styles.customizeListContainer}>
                <div className={styles.customizeList}>
                  {items.map(it => (
                    <div key={it._id} className={styles.customizeCard}>
                      <button
                        type="button"
                        className={styles.customizeRemoveBtn}
                        onClick={() => handleRemoveItem(it._id)}
                        aria-label="Remove item"
                      >
                        ×
                      </button>
                      
                      <div className={styles.customizeCardHeader}>
                        <h4 className={styles.customizeName}>{it.name || 'Untitled Item'}</h4>
                        {it.category && (
                          <span className={styles.customizeTag}>{it.category}</span>
                        )}
                      </div>
                      
                      <div className={styles.customizeDetails}>
                        <div className={styles.customizeDetailItem}>
                          <span className={styles.customizeDetailLabel}>Price</span>
                          <span className={styles.customizeDetailValue}>Rs. {it.price ?? it.basePrice ?? '—'}</span>
                        </div>
                        
                        {it.selectedColor && (
                          <div className={styles.customizeDetailItem}>
                            <span className={styles.customizeDetailLabel}>Color</span>
                            <span className={styles.customizeDetailValue}>{it.selectedColor}</span>
                          </div>
                        )}
                        
                        {it.selectedSize && (
                          <div className={styles.customizeDetailItem}>
                            <span className={styles.customizeDetailLabel}>Size</span>
                            <span className={styles.customizeDetailValue}>{it.selectedSize}</span>
                          </div>
                        )}
                        
                        <div className={styles.customizeDetailItem}>
                          <span className={styles.customizeDetailLabel}>Quantity</span>
                          <div className={styles.quantityControls}>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(it._id, it.quantity - 1)}
                              disabled={it.quantity <= 1}
                              className={styles.quantityBtn}
                            >
                              -
                            </button>
                            <span className={styles.quantityValue}>{it.quantity || 1}</span>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(it._id, it.quantity + 1)}
                              className={styles.quantityBtn}
                            >
                              +
                            </button>
                          </div>
                        </div>
                        
                        {it.totalPrice && (
                          <div className={styles.customizeDetailItem}>
                            <span className={styles.customizeDetailLabel}>Total</span>
                            <span className={styles.customizeDetailValue}>Rs. {it.totalPrice}</span>
                          </div>
                        )}
                      </div>
                      
                      <button
                        type="button"
                        className={styles.customizeViewBtn}
                        onClick={() => handleViewDetails(it)}
                      >
                        View Details
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>
      )}
    </>
  );
};

export default CustomizeSidebar;
