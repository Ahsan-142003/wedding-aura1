import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiShoppingCart, FiTrash2, FiX, FiPlus, FiMinus } from 'react-icons/fi';
import styles from './cartSidebar.module.css';

const CartSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  // selection removed: simplified flow uses Remove All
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
    const item = cartItems.find(i => i._id === itemId);
    if (newQuantity < 1) return;
    if (item && newQuantity > (item.stock || 1)) return;
    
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
          // removed selection handling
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

  // Remove all items from cart (hard delete via API)
  const clearAll = async () => {
    // On confirm, snapshot the cart into ProductOrders then clear cart
    if (!window.confirm('Save current cart as an order and remove all items?')) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/api/product-orders/create-from-cart`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ notes: 'Order created from cart sidebar' })
      });
      if (response.ok) {
        const result = await response.json();
        // Show basic confirmation and clear ui
        alert('Cart saved as order. Order ID: ' + (result.order && result.order._id ? result.order._id : 'N/A'));
        setCartItems([]);
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
      } else {
        const text = await response.text();
        console.error('Snapshot failed:', response.status, text);
        alert('Failed to save order from cart');
      }
    } catch (error) {
      console.error('Error snapshotting cart:', error);
      alert('Failed to save order from cart');
    }
  };

  // selection logic removed

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      return total + (item.price * item.quantity) + (item.deliveryFee || 0);
    }, 0);
  };

  const handleCheckout = () => {
    // Proceed to checkout with entire cart
    localStorage.removeItem('checkoutSelection');
    setIsOpen(false);
    navigate('/wedding/checkout');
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
            <FiX />
          </button>

          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>Your Cart</h3>
            {cartItems.length > 0 && (
              <div className={styles.cartSummary}>
                <span>{cartItems.length} item{cartItems.length !== 1 ? 's' : ''}</span>
              </div>
            )}
          </div>

          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}></div>
              <p>Loading your cart...</p>
            </div>
          ) : cartItems.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.cartIcon}>🛒</div>
              <p className={styles.emptyText}>Your cart is empty</p>
              <button
                className={styles.continueShoppingBtn}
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
              <div className={styles.cartControls}>
                <div className={styles.selectAllContainer}>
                  <button
                    className={styles.deleteSelectedBtn}
                    onClick={clearAll}
                  >
                    <FiTrash2 />
                    Remove All
                  </button>
                </div>
              </div>

              <div className={styles.bookingsContainer}>
                <div className={styles.bookingsList}>
                  {cartItems.map((item) => (
                    <div key={item._id} className={styles.bookingCard}>
                      
                      <div className={styles.bookingContent}>
                        <div className={styles.bookingHeader}>
                          <div className={styles.productInfo}>
                            <div className={styles.productImage}>
                              <img 
                                src={getImageUrl(item.image)} 
                                alt={item.name}
                                onError={(e) => {
                                  e.target.src = '/api/placeholder/80/80';
                                }}
                              />
                            </div>
                            <div className={styles.productDetails}>
                              
                              {/* Product attributes */}
                                <h4 className={styles.productName}>{item.name}</h4>
                                {/* Show selected size/color inline on one row - hide category */}
                                {(item.size || item.color) && (
                                  <div className={styles.productSelections}>
                                    <div className={styles.selectionLine}>
                                      {item.size && (
                                        <span className={styles.selectionItem}>
                                          <span className={styles.selectionLabel}>Size:</span>
                                          <span className={styles.selectionValue}>{item.size}</span>
                                        </span>
                                      )}
                                      {item.color && (
                                        <span className={styles.selectionItem}>
                                          <span className={styles.selectionLabel}>Color:</span>
                                          <span className={styles.selectionValue}>
                                            {/^#/.test(String(item.color)) ? (
                                              <span className={styles.colorSwatch} style={{ backgroundColor: item.color }} />
                                            ) : null}
                                            <span className={styles.colorName}>{item.color}</span>
                                          </span>
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )}
                            </div>
                          </div>
                          
                          <button
                            className={styles.removeItemBtn}
                            onClick={() => removeItem(item._id)}
                            aria-label={`Remove ${item.name} from cart`}
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                        
                        <div className={styles.bookingDetails}>
                          <div className={styles.priceRow}>
                            <span className={styles.priceLabel}>Price:</span>
                            {(() => {
                              const baseOriginal = item.basePrice || item.price || 0;
                              const colorOriginal = item.color && item.color.price ? item.color.price : baseOriginal;
                              const isOnSale = !!item.isOnSale;
                              const salePercent = Number(item.salePercentage) || 0;
                              const salePrice = (isOnSale && salePercent > 0)
                                ? Math.round(colorOriginal * (1 - salePercent / 100))
                                : colorOriginal;
                              return (
                                <>
                                  <span className={styles.priceValue}>Rs. {salePrice.toLocaleString()}</span>
                                  {colorOriginal > salePrice && (
                                    <span className={styles.originalPrice} style={{marginLeft:8, textDecoration:'line-through', color:'#888'}}>Rs. {colorOriginal.toLocaleString()}</span>
                                  )}
                                  {isOnSale && salePercent > 0 && (
                                    <span className={styles.discountBadge} style={{marginLeft:8, background:'#FFD700', color:'#333', fontWeight:700, padding:'2px 6px', borderRadius:4}}>{salePercent}% OFF</span>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                          
                          {item.deliveryFee > 0 && (
                            <div className={styles.deliveryRow}>
                              <span className={styles.deliveryLabel}>Delivery:</span>
                              <span className={styles.deliveryValue}>Rs. {item.deliveryFee.toLocaleString()}</span>
                            </div>
                          )}
                          
                          <div className={styles.quantityRow}>
                            <span className={styles.quantityLabel}>Quantity:</span>
                            <div className={styles.quantityControls}>
                              <button 
                                className={styles.quantityBtn}
                                onClick={() => updateQuantity(item._id, item.quantity - 1)}
                                disabled={item.quantity <= 1}
                              >
                                <FiMinus />
                              </button>
                              <span className={styles.quantityDisplay}>{item.quantity}</span>
                              <button 
                                className={styles.quantityBtn}
                                onClick={() => updateQuantity(item._id, item.quantity + 1)}
                                disabled={item.quantity >= (item.stock || 1)}
                              >
                                <FiPlus />
                              </button>
                            </div>
                          </div>
                          
                          <div className={styles.subtotalRow}>
                            <span className={styles.subtotalLabel}>Subtotal:</span>
                            <span className={styles.subtotalValue}>
                              {(() => {
                                const baseOriginal = item.basePrice || item.price || 0;
                                const colorOriginal = item.color && item.color.price ? item.color.price : baseOriginal;
                                const isOnSale = !!item.isOnSale;
                                const salePercent = Number(item.salePercentage) || 0;
                                const salePrice = (isOnSale && salePercent > 0)
                                  ? Math.round(colorOriginal * (1 - salePercent / 100))
                                  : colorOriginal;
                                const subtotal = (salePrice * item.quantity) + (item.deliveryFee || 0);
                                return `Rs. ${subtotal.toLocaleString()}`;
                              })()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className={styles.cartActions}>
                <div className={styles.cartTotal}>
                  <div className={styles.totalRow}>
                    <span>Total ({cartItems.length} items):</span>
                    <span>Rs. {calculateTotal().toLocaleString()}</span>
                  </div>
                  {/* selection removed; display only full cart totals */}
                </div>

                <div className={styles.actionButtons}>
                  <button
                    className={styles.checkoutBtn}
                    onClick={handleCheckout}
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default CartSidebar;