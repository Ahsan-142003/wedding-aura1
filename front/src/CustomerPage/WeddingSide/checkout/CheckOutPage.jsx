import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import CheckoutStyles from './CheckOut.module.css';

export default function CheckOutPage() {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    contactName: '',
    contactPhone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    postalCode: '',
    country: 'Pakistan',
    paymentMethod: 'cash_on_delivery',
    notes: ''
  });
  const navigate = useNavigate();
  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';

  useEffect(() => {
    fetchCartItems();
  }, []);

  const fetchCartItems = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/api/cart`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        const activeItems = Array.isArray(data) 
          ? data.filter(item => item.status === 'Active')
          : [];
        setCartItems(activeItems);
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
      }
    } catch (error) {
      console.error('Error fetching cart items:', error);
    } finally {
      setLoading(false);
    }
  };

  const getImageUrl = (path) => {
    if (!path) return '';
    const raw = String(path);
    if (/^https?:\/\//i.test(raw)) return raw;
    let normalized = raw.replace(/\\/g, '/').replace(/^backend\//i, '');
    if (!normalized.startsWith('/')) normalized = '/' + normalized;
    return `${API_BASE}${normalized}`;
  };

  const calculateTotals = () => {
    const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const deliveryTotal = cartItems.reduce((sum, item) => sum + (item.deliveryFee || 0), 0);
    const tax = subtotal * 0.05; // 5% tax
    const discount = 0; // Could be calculated based on coupons
    const grandTotal = subtotal + deliveryTotal + tax - discount;

    return { subtotal, deliveryTotal, tax, discount, grandTotal };
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePlaceOrder = async () => {
    if (!formData.contactName || !formData.contactPhone || !formData.addressLine1 || !formData.city) {
      alert('Please fill in all required shipping information');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const orderData = {
        shipping: {
          contactName: formData.contactName,
          contactPhone: formData.contactPhone,
          addressLine1: formData.addressLine1,
          addressLine2: formData.addressLine2,
          city: formData.city,
          postalCode: formData.postalCode,
          country: formData.country
        },
        payment: {
          method: formData.paymentMethod,
          status: formData.paymentMethod === 'cash_on_delivery' ? 'Pending' : 'Pending'
        },
        notes: formData.notes,
        ...calculateTotals()
      };

      const response = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(orderData)
      });

      if (response.ok) {
        const order = await response.json();
        // Clear cart after successful order
        await clearCart();
        navigate('/order-success', { state: { orderId: order._id } });
      } else {
        throw new Error('Failed to place order');
      }
    } catch (error) {
      console.error('Error placing order:', error);
      alert('Failed to place order. Please try again.');
    }
  };

  const clearCart = async () => {
    const token = localStorage.getItem('token');
    try {
      await fetch(`${API_BASE}/api/cart/clear`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
    } catch (error) {
      console.error('Error clearing cart:', error);
    }
  };

  const { subtotal, deliveryTotal, tax, discount, grandTotal } = calculateTotals();

  if (loading) {
    return (
      <div className={CheckoutStyles.loadingContainer}>
        <div className={CheckoutStyles.spinner}></div>
        <p>Loading your cart...</p>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className={CheckoutStyles.emptyContainer}>
        <div className={CheckoutStyles.emptyIcon}>🛒</div>
        <h2>Your cart is empty</h2>
        <p>Add some products to your cart before checkout</p>
        <button 
          className={CheckoutStyles.continueShoppingBtn}
          onClick={() => navigate('/wedding/home')}
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className={CheckoutStyles.checkoutContainer}>
      <div className={CheckoutStyles.header}>
        <h1 className={CheckoutStyles.title}>Checkout</h1>
        <div className={CheckoutStyles.steps}>
          <div className={`${CheckoutStyles.step} ${CheckoutStyles.active}`}>
            <span className={CheckoutStyles.stepNumber}>1</span>
            <span className={CheckoutStyles.stepText}>Cart</span>
          </div>
          <div className={`${CheckoutStyles.step} ${CheckoutStyles.active}`}>
            <span className={CheckoutStyles.stepNumber}>2</span>
            <span className={CheckoutStyles.stepText}>Checkout</span>
          </div>
          <div className={CheckoutStyles.step}>
            <span className={CheckoutStyles.stepNumber}>3</span>
            <span className={CheckoutStyles.stepText}>Confirmation</span>
          </div>
        </div>
      </div>

      <div className={CheckoutStyles.content}>
        {/* Left Column - Order Summary */}
        <div className={CheckoutStyles.orderSummary}>
          <h2 className={CheckoutStyles.sectionTitle}>Order Summary</h2>
          
          <div className={CheckoutStyles.itemsList}>
            {cartItems.map((item) => (
              <div key={item._id} className={CheckoutStyles.orderItem}>
                <div className={CheckoutStyles.itemImage}>
                  <img 
                    src={getImageUrl(item.image)} 
                    alt={item.name}
                    onError={(e) => {
                      e.target.src = '/api/placeholder/80/80';
                    }}
                  />
                </div>
                
                <div className={CheckoutStyles.itemDetails}>
                  <h4 className={CheckoutStyles.itemName}>{item.name}</h4>
                  <span className={CheckoutStyles.itemCategory}>{item.category}</span>
                  
                  <div className={CheckoutStyles.itemAttributes}>
                    {item.size && (
                      <div className={CheckoutStyles.attribute}>
                        <span>Size:</span>
                        <strong>{item.size}</strong>
                      </div>
                    )}
                    {item.color && (
                      <div className={CheckoutStyles.attribute}>
                        <span>Color:</span>
                        <strong>
                          {/^#/.test(String(item.color)) ? (
                            <span 
                              className={CheckoutStyles.colorSwatch} 
                              style={{ backgroundColor: item.color }}
                            />
                          ) : null}
                          {item.color}
                        </strong>
                      </div>
                    )}
                  </div>
                  
                  <div className={CheckoutStyles.itemPricing}>
                    <span className={CheckoutStyles.quantity}>Qty: {item.quantity}</span>
                    <span className={CheckoutStyles.price}>Rs. {item.price.toLocaleString()}</span>
                  </div>
                  
                  {item.deliveryFee > 0 && (
                    <div className={CheckoutStyles.deliveryFee}>
                      + Rs. {item.deliveryFee.toLocaleString()} delivery
                    </div>
                  )}
                  
                  <div className={CheckoutStyles.itemSubtotal}>
                    Subtotal: Rs. {((item.price * item.quantity) + (item.deliveryFee || 0)).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Totals */}
          <div className={CheckoutStyles.orderTotals}>
            <div className={CheckoutStyles.totalRow}>
              <span>Subtotal:</span>
              <span>Rs. {subtotal.toLocaleString()}</span>
            </div>
            <div className={CheckoutStyles.totalRow}>
              <span>Delivery:</span>
              <span>Rs. {deliveryTotal.toLocaleString()}</span>
            </div>
            <div className={CheckoutStyles.totalRow}>
              <span>Tax (5%):</span>
              <span>Rs. {tax.toLocaleString()}</span>
            </div>
            {discount > 0 && (
              <div className={CheckoutStyles.totalRow}>
                <span>Discount:</span>
                <span className={CheckoutStyles.discount}>- Rs. {discount.toLocaleString()}</span>
              </div>
            )}
            <div className={`${CheckoutStyles.totalRow} ${CheckoutStyles.grandTotal}`}>
              <span>Total:</span>
              <span>Rs. {grandTotal.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Right Column - Shipping & Payment */}
        <div className={CheckoutStyles.shippingPayment}>
          {/* Shipping Information */}
          <div className={CheckoutStyles.shippingSection}>
            <h2 className={CheckoutStyles.sectionTitle}>Shipping Information</h2>
            
            <div className={CheckoutStyles.formGroup}>
              <label htmlFor="contactName" className={CheckoutStyles.formLabel}>
                Full Name *
              </label>
              <input
                type="text"
                id="contactName"
                name="contactName"
                value={formData.contactName}
                onChange={handleInputChange}
                className={CheckoutStyles.formInput}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className={CheckoutStyles.formGroup}>
              <label htmlFor="contactPhone" className={CheckoutStyles.formLabel}>
                Phone Number *
              </label>
              <input
                type="tel"
                id="contactPhone"
                name="contactPhone"
                value={formData.contactPhone}
                onChange={handleInputChange}
                className={CheckoutStyles.formInput}
                placeholder="+92 300 1234567"
                required
              />
            </div>

            <div className={CheckoutStyles.formGroup}>
              <label htmlFor="addressLine1" className={CheckoutStyles.formLabel}>
                Address Line 1 *
              </label>
              <input
                type="text"
                id="addressLine1"
                name="addressLine1"
                value={formData.addressLine1}
                onChange={handleInputChange}
                className={CheckoutStyles.formInput}
                placeholder="House #, Street, Area"
                required
              />
            </div>

            <div className={CheckoutStyles.formGroup}>
              <label htmlFor="addressLine2" className={CheckoutStyles.formLabel}>
                Address Line 2
              </label>
              <input
                type="text"
                id="addressLine2"
                name="addressLine2"
                value={formData.addressLine2}
                onChange={handleInputChange}
                className={CheckoutStyles.formInput}
                placeholder="Apartment, Suite, etc. (optional)"
              />
            </div>

            <div className={CheckoutStyles.formRow}>
              <div className={CheckoutStyles.formGroup}>
                <label htmlFor="city" className={CheckoutStyles.formLabel}>
                  City *
                </label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  className={CheckoutStyles.formInput}
                  placeholder="Enter your city"
                  required
                />
              </div>

              <div className={CheckoutStyles.formGroup}>
                <label htmlFor="postalCode" className={CheckoutStyles.formLabel}>
                  Postal Code
                </label>
                <input
                  type="text"
                  id="postalCode"
                  name="postalCode"
                  value={formData.postalCode}
                  onChange={handleInputChange}
                  className={CheckoutStyles.formInput}
                  placeholder="54000"
                />
              </div>
            </div>

            <div className={CheckoutStyles.formGroup}>
              <label htmlFor="country" className={CheckoutStyles.formLabel}>
                Country
              </label>
              <select
                id="country"
                name="country"
                value={formData.country}
                onChange={handleInputChange}
                className={CheckoutStyles.formSelect}
              >
                <option value="Pakistan">Pakistan</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Payment Method */}
          <div className={CheckoutStyles.paymentSection}>
            <h2 className={CheckoutStyles.sectionTitle}>Payment Method</h2>
            
            <div className={CheckoutStyles.paymentMethods}>
              <label className={CheckoutStyles.paymentMethod}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cash_on_delivery"
                  checked={formData.paymentMethod === 'cash_on_delivery'}
                  onChange={handleInputChange}
                  className={CheckoutStyles.paymentRadio}
                />
                <div className={CheckoutStyles.paymentContent}>
                  <span className={CheckoutStyles.paymentTitle}>Cash on Delivery</span>
                  <span className={CheckoutStyles.paymentDescription}>
                    Pay when you receive your order
                  </span>
                </div>
              </label>

              <label className={CheckoutStyles.paymentMethod}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="credit_card"
                  checked={formData.paymentMethod === 'credit_card'}
                  onChange={handleInputChange}
                  className={CheckoutStyles.paymentRadio}
                />
                <div className={CheckoutStyles.paymentContent}>
                  <span className={CheckoutStyles.paymentTitle}>Credit/Debit Card</span>
                  <span className={CheckoutStyles.paymentDescription}>
                    Pay securely with your card
                  </span>
                </div>
              </label>

              <label className={CheckoutStyles.paymentMethod}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="bank_transfer"
                  checked={formData.paymentMethod === 'bank_transfer'}
                  onChange={handleInputChange}
                  className={CheckoutStyles.paymentRadio}
                />
                <div className={CheckoutStyles.paymentContent}>
                  <span className={CheckoutStyles.paymentTitle}>Bank Transfer</span>
                  <span className={CheckoutStyles.paymentDescription}>
                    Transfer amount to our bank account
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Order Notes */}
          <div className={CheckoutStyles.notesSection}>
            <label htmlFor="notes" className={CheckoutStyles.formLabel}>
              Order Notes (Optional)
            </label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              className={CheckoutStyles.notesTextarea}
              placeholder="Any special instructions for your order..."
              rows="3"
            />
          </div>

          {/* Place Order Button */}
          <div className={CheckoutStyles.placeOrderSection}>
            <button 
              className={CheckoutStyles.placeOrderBtn}
              onClick={handlePlaceOrder}
            >
              Place Order - Rs. {grandTotal.toLocaleString()}
            </button>
            
            <button 
              className={CheckoutStyles.backToCartBtn}
              onClick={() => navigate(-1)}
            >
              Back to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}