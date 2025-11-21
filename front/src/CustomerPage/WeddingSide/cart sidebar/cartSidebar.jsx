import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiShoppingCart, FiX, FiPlus, FiMinus, FiTrash2 } from 'react-icons/fi';
import styles from './cartSidebar.module.css';

const CartSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const fetchCartItems = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setCartItems([]);
      return;
    }
    try {
      setLoading(true);
      const response = await fetch('http://localhost:5000/api/cart', {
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

  const toggleSidebar = () => setIsOpen(!isOpen);

  const updateQuantity = async (itemId, newQuantity) => {
    if (newQuantity < 1) return;
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/cart/item/${itemId}`, {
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
        window.dispatchEvent(new Event('cart:updated'));
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
      }
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  };

  const removeItem = async (itemId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/cart/item/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setCartItems(prevItems => prevItems.filter(item => item._id !== itemId));
        window.dispatchEvent(new Event('cart:updated'));
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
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

  const getItemSubtotal = (item) => {
    return (item.price * item.quantity) + (item.deliveryFee || 0);
  };

  const handleCheckout = () => {
    setIsOpen(false);
    navigate('/checkout');
  };

  const handleContinueShopping = () => {
    setIsOpen(false);
    navigate('/wedding/home');
  };

  // Color display component
  const ColorDisplay = ({ color }) => {
    if (!color) return null;
    
    return (
      <div className={styles.colorInfo}>
        <span className={styles.colorLabel}>Color:</span>
        <div className={styles.colorSample}>
          <div 
            className={styles.colorSwatch} 
            style={{ backgroundColor: color.code || '#000000' }}
            title={color.name}
          ></div>
          <span className={styles.colorName}>{color.name}</span>
        </div>
      </div>
    );
  };

  // Size display component
  const SizeDisplay = ({ size }) => {
    if (!size) return null;
    
    return (
      <div className={styles.sizeInfo}>
        <span className={styles.sizeLabel}>Size:</span>
        <span className={styles.sizeValue}>{size}</span>
      </div>
    );
  };

  return (
    <>
      {/* Cart Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          className={styles.cartTrigger}
          onClick={toggleSidebar}
          aria-label={`Open cart, ${cartItems.length} item${cartItems.length === 1 ? '' : 's'}`}
        >
          <FiShoppingCart className={styles.cartIcon} />
          <span className={styles.cartBadge}>{cartItems.length}</span>
        </button>
      )}

      {/* Cart Sidebar */}
      <div className={`${styles.cartSidebar} ${isOpen ? styles.cartSidebarOpen : ''}`}>
        {/* Header */}
        <div className={styles.cartHeader}>
          <h2 className={styles.cartTitle}>
            <FiShoppingCart className={styles.titleIcon} />
            Your Shopping Cart
          </h2>
          <button 
            className={styles.closeButton}
            onClick={toggleSidebar}
            aria-label="Close cart"
          >
            <FiX />
          </button>
        </div>

        {/* Cart Content */}
        <div className={styles.cartContent}>
          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}></div>
              <p>Loading your cart...</p>
            </div>
          ) : cartItems.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🛒</div>
              <h3 className={styles.emptyTitle}>Your cart is empty</h3>
              <p className={styles.emptyText}>Add some products to get started</p>
              <button
                className={styles.continueShoppingBtn}
                onClick={handleContinueShopping}
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <>
              {/* Cart Items List */}
              <div className={styles.cartItems}>
                {cartItems.map((item) => (
                  <div key={item._id} className={styles.cartItem}>
                    {/* Product Image */}
                    <div className={styles.itemImage}>
                      <img 
                        src={item.image} 
                        alt={item.name}
                        onError={(e) => {
                          e.target.src = '/api/placeholder/80/80';
                        }}
                      />
                    </div>

                    {/* Item Details */}
                    <div className={styles.itemDetails}>
                      <h4 className={styles.itemName}>{item.name}</h4>
                      
                      {/* Category */}
                      <div className={styles.itemCategory}>
                        {item.category}
                      </div>

                      {/* Color and Size Information */}
                      <div className={styles.variantInfo}>
                        <ColorDisplay color={item.selectedColor} />
                        <SizeDisplay size={item.selectedSize} />
                      </div>

                      {/* Price and Quantity */}
                      <div className={styles.priceQuantity}>
                        <div className={styles.priceInfo}>
                          <span className={styles.itemPrice}>Rs. {item.price}</span>
                          {item.deliveryFee > 0 && (
                            <span className={styles.deliveryFee}>
                              + Rs. {item.deliveryFee} delivery
                            </span>
                          )}
                        </div>

                        {/* Quantity Controls */}
                        <div className={styles.quantitySection}>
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
                            >
                              <FiPlus />
                            </button>
                          </div>
                          
                          {/* Remove Button */}
                          <button
                            className={styles.removeBtn}
                            onClick={() => removeItem(item._id)}
                            title="Remove item"
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      </div>

                      {/* Item Subtotal */}
                      <div className={styles.itemSubtotal}>
                        Subtotal: <strong>Rs. {getItemSubtotal(item)}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cart Summary */}
              <div className={styles.cartSummary}>
                <div className={styles.summaryRow}>
                  <span>Items ({cartItems.length})</span>
                  <span>Rs. {calculateTotal() - cartItems.reduce((sum, item) => sum + (item.deliveryFee || 0), 0)}</span>
                </div>
                <div className={styles.summaryRow}>
                  <span>Delivery</span>
                  <span>Rs. {cartItems.reduce((sum, item) => sum + (item.deliveryFee || 0), 0)}</span>
                </div>
                <div className={styles.summaryDivider}></div>
                <div className={`${styles.summaryRow} ${styles.totalRow}`}>
                  <span>Total Amount</span>
                  <span className={styles.totalAmount}>Rs. {calculateTotal()}</span>
                </div>

                {/* Action Buttons */}
                <div className={styles.cartActions}>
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
              </div>
            </>
          )}
        </div>
      </div>

      {/* Backdrop */}
      {isOpen && <div className={styles.backdrop} onClick={toggleSidebar}></div>}
    </>
  );
};

export default CartSidebar;