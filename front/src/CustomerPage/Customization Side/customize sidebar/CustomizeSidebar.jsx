import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSettings, FiTrash2, FiX, FiPlus, FiMinus } from 'react-icons/fi';
import styles from './CustomizeSidebar.module.css';

const CustomizeSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [customizeItems, setCustomizeItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);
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

  const fetchCustomizeItems = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setCustomizeItems([]);
      return;
    }
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/api/customize/cart`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCustomizeItems(Array.isArray(data) ? data : []);
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        setCustomizeItems([]);
      } else {
        console.error('Failed to fetch customize items:', response.status);
      }
    } catch (error) {
      console.error('Error fetching customize items:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) fetchCustomizeItems();
  }, [isOpen, fetchCustomizeItems]);

  useEffect(() => {
    fetchCustomizeItems();
    const handler = () => fetchCustomizeItems();
    window.addEventListener('customize:updated', handler);
    return () => window.removeEventListener('customize:updated', handler);
  }, [fetchCustomizeItems]);

  const toggleSidebar = () => setIsOpen(!isOpen);

  useEffect(() => {
    const openHandler = () => setIsOpen(true);
    window.addEventListener('customize:open', openHandler);
    return () => window.removeEventListener('customize:open', openHandler);
  }, []);

  useEffect(() => {
    const onCartOpen = () => setIsOpen(false);
    window.addEventListener('cart:open', onCartOpen);
    return () => window.removeEventListener('cart:open', onCartOpen);
  }, []);

  useEffect(() => {
    if (isOpen) window.dispatchEvent(new Event('customize:open'));
    else window.dispatchEvent(new Event('customize:close'));
  }, [isOpen]);

  const updateQuantity = async (itemId, newQuantity) => {
    const item = customizeItems.find(i => i._id === itemId);
    if (newQuantity < 1) return;
    if (item && newQuantity > item.stock) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/api/customize/cart/item/${itemId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ quantity: newQuantity })
      });
      if (response.ok) {
        setCustomizeItems(prev => prev.map(i => i._id === itemId ? { ...i, quantity: newQuantity } : i));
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
      const response = await fetch(`${API_BASE}/api/customize/cart/item/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setCustomizeItems(prev => prev.filter(i => i._id !== itemId));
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
    return customizeItems.reduce((total, item) => {
      const base = item.basePrice || item.price || 0;
      const isOnSale = !!item.isOnSale;
      const salePercent = Number(item.salePercentage) || 0;
      const salePrice = (isOnSale && salePercent > 0) ? Math.round(base * (1 - salePercent / 100)) : base;
      return total + (salePrice * item.quantity) + (item.deliveryFee || 0);
    }, 0);
  };

  const clearAll = async () => {
    // Perform the snapshot + remove silently (no confirm and no alert)
    try {
      setClearing(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/api/customize/create-order-from-cart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ notes: 'Order created from customize panel' })
      });
      if (response.ok) {
        setCustomizeItems([]);
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
      } else {
        console.error('Snapshot failed:', response.status);
      }
    } catch (error) {
      console.error('Error snapshotting customize cart:', error);
    } finally {
      setClearing(false);
    }
  };

  const handleCheckout = () => {
    // Store selection and navigate to the customization checkout page
    const ids = customizeItems.map(i => i._id);
    localStorage.setItem('checkoutSelection', JSON.stringify(ids));
    setIsOpen(false);
    navigate('/customize/checkout');
  };

  const handleContinueShopping = () => {
    setIsOpen(false);
    navigate('/customization/home');
  };

  return (
    <>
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

      {isOpen && (
        <div className={`${styles.appointmentsPanel} ${isOpen ? styles.appointmentsPanelOpen : ''}`}>
          <button
            className={styles.panelCloseBtn}
            onClick={toggleSidebar}
            aria-label="Close customize panel"
          >
            <FiX />
          </button>

          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>Your Customize</h3>
            {customizeItems.length > 0 && (
              <div className={styles.cartSummary}>
                <span>{customizeItems.length} item{customizeItems.length !== 1 ? 's' : ''}</span>
              </div>
            )}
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
              <div className={styles.cartControls}>
                <div className={styles.selectAllContainer}>
                  <button
                      className={styles.deleteSelectedBtn}
                      onClick={clearAll}
                      disabled={clearing}
                    >
                      <FiTrash2 />
                      {clearing ? 'Removing...' : 'Remove All'}
                    </button>
                </div>
              </div>

              <div className={styles.bookingsContainer}>
                <div className={styles.bookingsList}>
                  {customizeItems.map((item) => (
                    <div key={item._id} className={styles.bookingCard}>
                      <div className={styles.bookingContent}>
                        <div className={styles.bookingHeader}>
                          <div className={styles.productInfo}>
                            <div className={styles.productImage}>
                              <img
                                src={getImageUrl(item.image)}
                                alt={item.name}
                                onError={(e) => { e.target.src = '/api/placeholder/80/80'; }}
                              />
                            </div>
                            <div className={styles.productDetails}>
                              <h4 className={styles.productName}>{item.name}</h4>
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
                            aria-label={`Remove ${item.name} from customize`}
                          >
                            <FiTrash2 />
                          </button>
                        </div>

                        <div className={styles.bookingDetails}>
                          <div className={styles.priceRow}>
                            <span className={styles.priceLabel}>Price:</span>
                            {(() => {
                              const baseOriginal = item.basePrice || item.price || 0;
                              const isOnSale = !!item.isOnSale;
                              const salePercent = Number(item.salePercentage) || 0;
                              const salePrice = (isOnSale && salePercent > 0)
                                ? Math.round(baseOriginal * (1 - salePercent / 100))
                                : baseOriginal;
                              return (
                                <>
                                  <span className={styles.priceValue}>Rs. {salePrice.toLocaleString()}</span>
                                  {baseOriginal > salePrice && (
                                    <span className={styles.originalPrice} style={{ marginLeft: 8, textDecoration: 'line-through', color: '#888' }}>Rs. {baseOriginal.toLocaleString()}</span>
                                  )}
                                  {isOnSale && salePercent > 0 && (
                                    <span className={styles.discountBadge} style={{ marginLeft: 8, background: '#FFD700', color: '#333', fontWeight: 700, padding: '2px 6px', borderRadius: 4 }}>{salePercent}% OFF</span>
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
                                const isOnSale = !!item.isOnSale;
                                const salePercent = Number(item.salePercentage) || 0;
                                const salePrice = (isOnSale && salePercent > 0)
                                  ? Math.round(baseOriginal * (1 - salePercent / 100))
                                  : baseOriginal;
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
                    <span>Total ({customizeItems.length} items):</span>
                    <span>Rs. {calculateTotal().toLocaleString()}</span>
                  </div>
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

export default CustomizeSidebar;