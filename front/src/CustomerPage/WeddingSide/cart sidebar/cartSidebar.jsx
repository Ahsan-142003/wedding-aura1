import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiShoppingCart } from 'react-icons/fi';
import styles from './cartSidebar.module.css';

const CartSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';

  const getImageUrl = (path) => {
    if (!path) return '';
    const raw = String(path);
    if (/^https?:\/\//i.test(raw)) return raw;
    let normalized = raw.replace(/\\/g, '/').replace(/^backend\//i, '');
    if (!normalized.startsWith('/')) normalized = '/' + normalized;
    return `${API_BASE}${normalized}`;
  };

  const fetchCartItems = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setCartItems([]);
      return;
    }
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/api/cart`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCartItems(Array.isArray(data) ? data : []);
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        setCartItems([]);
      } else {
        console.error('Failed to fetch cart items:', response.status);
      }
    } catch (error) {
      console.error('Error fetching cart items:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) fetchCartItems();
  }, [isOpen, fetchCartItems]);

  useEffect(() => {
    fetchCartItems();
    const handler = () => fetchCartItems();
    window.addEventListener('cart:updated', handler);
    return () => window.removeEventListener('cart:updated', handler);
  }, [fetchCartItems]);

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    const openHandler = () => setIsOpen(true);
    window.addEventListener('cart:open', openHandler);
    return () => window.removeEventListener('cart:open', openHandler);
  }, []);

  useEffect(() => {
    const onCustomizeOpen = () => setIsOpen(false);
    window.addEventListener('customize:open', onCustomizeOpen);
    return () => window.removeEventListener('customize:open', onCustomizeOpen);
  }, []);

  useEffect(() => {
    if (isOpen) {
      window.dispatchEvent(new Event('cartSidebar:open'));
    } else {
      window.dispatchEvent(new Event('cartSidebar:close'));
    }
  }, [isOpen]);

  const updateQuantity = async (itemId, newQuantity) => {
    if (newQuantity < 1) return;
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/api/cart/item/${itemId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ quantity: newQuantity })
      });
      if (response.ok) {
        setCartItems(prevItems => 
          prevItems.map(item => 
            item._id === itemId ? { ...item, quantity: newQuantity } : item
          )
        );
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
      } else {
        console.error('Update quantity failed:', response.status);
      }
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  };

  const removeItem = async (itemId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/api/cart/item/${itemId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        setCartItems(prevItems => prevItems.filter(item => item._id !== itemId));
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
      } else {
        console.error('Remove item failed:', response.status);
      }
    } catch (error) {
      console.error('Error removing item:', error);
    }
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      return total + (item.price * item.quantity) + (item.deliveryFee || 0);
    }, 0);
  };

  const handleCheckout = () => {
    setIsOpen(false);
    navigate('/checkout');
  };

  const handleContinueShopping = () => {
    setIsOpen(false);
    navigate('/wedding/home');
  };

  return (
    <>
      {/* Vertical tab when closed */}
      {!isOpen && (
        <button
          type="button"
          className={styles.panelTrigger}
          onClick={toggleSidebar}
          aria-label={`Open cart, ${cartItems.length} item${cartItems.length === 1 ? '' : 's'}`}
        >
          <FiShoppingCart className={styles.panelIcon} />
          <span className={styles.panelText}>Cart ({cartItems.length})</span>
        </button>
      )}

      {/* Sidebar when open */}
      {isOpen && (
        <div className={`${styles.appointmentsPanel} ${isOpen ? styles.appointmentsPanelOpen : ''}`}>
          <button 
            className={styles.panelCloseBtn} 
            onClick={toggleSidebar}
            aria-label="Close cart panel"
          >
            ×
          </button>

          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>Your Cart</h3>
          </div>

          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}></div>
              <p>Loading your cart...</p>
            </div>
          ) : cartItems.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.calendarIcon}>🛒</div>
              <p className={styles.emptyText}>Your cart is empty</p>
              <button
                className={styles.bookNowBtn}
                onClick={() => {
                  setIsOpen(false);
                  navigate('/wedding/home');
                }}
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <>
              <div className={styles.bookingsContainer}>
                <div className={styles.bookingsList}>
                  {cartItems.map((item) => (
                    <div key={item._id} className={styles.bookingCard}>
                      <div className={styles.bookingHeader}>
                        <div className={styles.productInfo}>
                          <div className={styles.productImage}>
                            <img 
                              src={getImageUrl(item.image)} 
                              alt={item.name}
                              onError={(e) => {
                                e.target.src = '/api/placeholder/50/50';
                              }}
                            />
                          </div>
                          <div className={styles.productDetails}>
                            <h4 className={styles.serviceName}>{item.name}</h4>
                            <span className={styles.productCategory}>{item.category}</span>
                          </div>
                        </div>
                        <span className={`${styles.statusBadge} ${styles.active}`}>
                          In Cart
                        </span>
                      </div>
                      
                      <div className={styles.bookingDetails}>
                        <div className={styles.detailsGrid}>
                          <div className={styles.detailRow}>
                            <span className={styles.detailLabel}>Price:</span>
                            <span className={styles.detailValue}>Rs. {item.price}</span>
                          </div>
                          {item.deliveryFee > 0 && (
                            <div className={styles.detailRow}>
                              <span className={styles.detailLabel}>Delivery:</span>
                              <span className={styles.detailValue}>Rs. {item.deliveryFee}</span>
                            </div>
                          )}
                          <div className={styles.quantityRow}>
                            <span className={styles.detailLabel}>Quantity:</span>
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
                          </div>
                          <div className={styles.detailRow}>
                            <span className={styles.detailLabel}>Subtotal:</span>
                            <span className={styles.detailValue}>
                              Rs. {(item.price * item.quantity) + (item.deliveryFee || 0)}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className={styles.actionRow}>
                        <button
                          className={styles.removeBtn}
                          onClick={() => removeItem(item._id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className={styles.cartActions}>
                <div className={styles.cartTotal}>
                  <span>Total:</span>
                  <span>Rs. {calculateTotal()}</span>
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

export default CartSidebar;