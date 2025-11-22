import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSettings } from 'react-icons/fi';
import styles from './CustomizeSidebar.module.css';

const CustomizeSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [customizeItems, setCustomizeItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const fetchCustomizeItems = useCallback(async () => {
  const token = localStorage.getItem('token');
    if (!token) {
      setCustomizeItems([]);
      return;
    }
    try {
      setLoading(true);
      const response = await fetch('http://localhost:5000/api/customize/cart', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCustomizeItems(Array.isArray(data) ? data : []);
      } else if (response.status === 401) {
        try {
          const body = await response.json();
          console.warn('Customize fetch unauthorized:', body);
        } catch (e) {
          console.warn('Customize fetch unauthorized (no json body)');
        }
  localStorage.removeItem('token');
        setCustomizeItems([]);
      } else {
        try {
          const errBody = await response.json();
          console.error('Failed to fetch customize items:', response.status, errBody);
        } catch (e) {
          console.error('Failed to fetch customize items, status:', response.status);
        }
      }
    } catch (error) {
      console.error('Error fetching customize items (network):', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh when panel opens
  useEffect(() => {
    if (isOpen) fetchCustomizeItems();
  }, [isOpen, fetchCustomizeItems]);

  // Initial load and listen for global customize updates
  useEffect(() => {
    fetchCustomizeItems();
    const handler = () => fetchCustomizeItems();
    window.addEventListener('customize:updated', handler);
    return () => window.removeEventListener('customize:updated', handler);
  }, [fetchCustomizeItems]);

  // Poll auth state every 1s as a safety net
  useEffect(() => {
    const id = setInterval(() => {
      const hasAuth = Boolean(localStorage.getItem('token') || localStorage.getItem('user'));
      if (!hasAuth) {
        setCustomizeItems([]);
      }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Listen for cross-tab logout
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'token' || e.key === 'user') {
        const hasAuth = Boolean(localStorage.getItem('token') || localStorage.getItem('user'));
        if (!hasAuth) {
          // Logged out - clear items
          setCustomizeItems([]);
        } else {
          // Logged in - refetch items
          fetchCustomizeItems();
        }
      }
    };
    
    // Listen for same-tab logout event
    const onLogout = () => {
      setCustomizeItems([]);
    };
    
    window.addEventListener('storage', onStorage);
    window.addEventListener('auth:logout', onLogout);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('auth:logout', onLogout);
    };
  }, [fetchCustomizeItems]);

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  // Open on global event
  useEffect(() => {
    const openHandler = () => setIsOpen(true);
    window.addEventListener('customize:open', openHandler);
    return () => window.removeEventListener('customize:open', openHandler);
  }, []);

  // Listen for cart sidebar events - hide customize when cart opens
  useEffect(() => {
    const onCartOpen = () => setIsOpen(false);
    window.addEventListener('cart:open', onCartOpen);
    return () => window.removeEventListener('cart:open', onCartOpen);
  }, []);

  // Broadcast customize open/close events
  useEffect(() => {
    if (isOpen) {
      window.dispatchEvent(new Event('customize:open'));
    } else {
      window.dispatchEvent(new Event('customize:close'));
    }
  }, [isOpen]);

  const updateQuantity = async (itemId, newQuantity) => {
    if (newQuantity < 1) return;
    
    try {
  const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/customize/cart/item/${itemId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ quantity: newQuantity })
      });
      if (response.ok) {
        setCustomizeItems(prevItems => 
          prevItems.map(item => 
            item._id === itemId ? { ...item, quantity: newQuantity } : item
          )
        );
      } else if (response.status === 401) {
  localStorage.removeItem('token');
        navigate('/login');
      } else {
        try {
          const err = await response.json();
          console.error('Update quantity failed:', err);
        } catch (e) {
          console.error('Update quantity failed, status:', response.status);
        }
      }
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  };

  const removeItem = async (itemId) => {
    try {
  const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/customize/cart/item/${itemId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        setCustomizeItems(prevItems => prevItems.filter(item => item._id !== itemId));
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
      } else {
        try {
          const err = await response.json();
          console.error('Remove item failed:', err);
        } catch (e) {
          console.error('Remove item failed, status:', response.status);
        }
      }
    } catch (error) {
      console.error('Error removing item:', error);
    }
  };

  // Calculate sale price for each item
  const getSalePrice = (item) => {
    const basePrice = item.basePrice || item.price || 0;
    const isOnSale = !!item.isOnSale;
    const salePercent = Number(item.salePercentage) || 0;
    return (isOnSale && salePercent > 0)
      ? Math.round(basePrice * (1 - salePercent / 100))
      : basePrice;
  };

  const calculateTotal = () => {
    return customizeItems.reduce((total, item) => {
      const salePrice = getSalePrice(item);
      return total + (salePrice * item.quantity) + (item.deliveryFee || 0);
    }, 0);
  };

  const handleCheckout = () => {
    setIsOpen(false);
    navigate('/checkout');
  };

  const handleContinueShopping = () => {
    setIsOpen(false);
    navigate('/customization/home');
  };

  return (
    <>
      {/* Vertical tab when closed */}
      {!isOpen && (
        <button
          type="button"
          className={styles.panelTrigger}
          onClick={toggleSidebar}
          aria-label={`Open customize, ${customizeItems.length} item${customizeItems.length === 1 ? '' : 's'}`}
        >
          <FiSettings className={styles.panelIcon} />
          <span className={styles.panelText}>Customize ({customizeItems.length})</span>
        </button>
      )}

      {/* Sidebar when open */}
      {isOpen && (
        <div className={`${styles.appointmentsPanel} ${isOpen ? styles.appointmentsPanelOpen : ''}`}>
          <button 
            className={styles.panelCloseBtn} 
            onClick={toggleSidebar}
            aria-label="Close customize panel"
          >
            ×
          </button>

          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>Your Customize</h3>
          </div>

          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}></div>
              <p>Loading your customize...</p>
            </div>
          ) : customizeItems.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.calendarIcon}>🎨</div>
              <p className={styles.emptyText}>Your customize is empty</p>
              <button
                className={styles.bookNowBtn}
                onClick={() => {
                  setIsOpen(false);
                  navigate('/customization/home');
                }}
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <>
              <div className={styles.bookingsContainer}>
                <div className={styles.bookingsList}>
                  {customizeItems.map((item) => (
                    <div key={item._id} className={styles.bookingCard}>
                      <div className={styles.bookingHeader}>
                        <h4 className={styles.serviceName}>{item.name}</h4>
                        <span className={`${styles.statusBadge} ${styles.active}`}>
                          In Customize
                        </span>
                      </div>
                      <div className={styles.bookingDetails}>
                        <div className={styles.detailItem}>
                          <span className={styles.detailLabel}>Price:</span>
                          {(() => {
                            const baseOriginal = item.basePrice || item.price || 0;
                            const isOnSale = !!item.isOnSale;
                            const salePercent = Number(item.salePercentage) || 0;
                            const salePrice = (isOnSale && salePercent > 0)
                              ? Math.round(baseOriginal * (1 - salePercent / 100))
                              : baseOriginal;
                            return (
                              <>
                                <span style={{ color: '#28a745', fontWeight: 'bold' }}>Rs. {salePrice.toLocaleString()}</span>
                                {baseOriginal > salePrice && (
                                  <span style={{ textDecoration: 'line-through', color: '#888', marginLeft: 8 }}>Rs. {baseOriginal.toLocaleString()}</span>
                                )}
                                {isOnSale && salePercent > 0 && (
                                  <span style={{ background: '#FFD700', color: '#333', fontWeight: 700, padding: '2px 6px', borderRadius: 4, marginLeft: 8 }}>{salePercent}% OFF</span>
                                )}
                              </>
                            );
                          })()}
                        </div>
                        {item.deliveryFee > 0 && (
                          <div className={styles.detailItem}>
                            <span className={styles.detailLabel}>Delivery:</span>
                            <span>Rs. {item.deliveryFee}</span>
                          </div>
                        )}
                        <div className={styles.quantityControls}>
                          <button 
                            className={styles.quantityBtn}
                            onClick={() => updateQuantity(item._id, item.quantity - 1)}
                          >
                            -
                          </button>
                          <span className={styles.quantityDisplay}>{item.quantity}</span>
                          <button 
                            className={styles.quantityBtn}
                            onClick={() => updateQuantity(item._id, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                        <div className={styles.detailItem}>
                          <span className={styles.detailLabel}>Subtotal:</span>
                          <span>
                            {(() => {
                              const salePrice = getSalePrice(item);
                              const subtotal = (salePrice * item.quantity) + (item.deliveryFee || 0);
                              return `Rs. ${subtotal.toLocaleString()}`;
                            })()}
                          </span>
                        </div>
                      </div>
                      <button
                        className={styles.removeBtn}
                        onClick={() => removeItem(item._id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className={styles.cartActions}>
                <div className={styles.cartTotal}>
                  <span>Total:</span>
                  <span>Rs. {calculateTotal().toLocaleString()}</span>
                </div>
                <button
                  className={styles.checkoutBtn}
                  onClick={handleCheckout}
                >
                  Proceed to Checkout
                </button>
                <button
                  className={styles.continueShoppingBtn}
                  onClick={handleContinueShopping}
                >
                  Continue Shopping
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default CustomizeSidebar;