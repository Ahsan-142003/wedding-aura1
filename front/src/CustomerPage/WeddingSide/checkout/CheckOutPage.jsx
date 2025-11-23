import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import OrderPlacedPopup from './OrderPlacedPopup';
import CheckoutStyles from './CheckOutPage.module.css';

// Site chrome
import { Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';

// Sidebars
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';
import CartSidebar from '../cart sidebar/cartSidebar';

export default function CheckOutPage() {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    contactName: '',
    contactPhone: '',
    addressLine1: '',
    addressLine2: '',
    province: 'Punjab',
    city: '',
    postalCode: '',
    country: 'Pakistan',
    paymentMethod: 'cash_on_delivery',
    notes: ''
  });
  const [showOrderPopup, setShowOrderPopup] = useState(false);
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
        let activeItems = Array.isArray(data) ? data.filter(item => item.status === 'Active') : [];

        // If a selection was set in cart sidebar, only show those items
        try {
          const sel = localStorage.getItem('checkoutSelection');
          if (sel) {
            const ids = JSON.parse(sel);
            if (Array.isArray(ids) && ids.length > 0) {
              activeItems = activeItems.filter(item => ids.includes(item._id));
            }
            // clear selection after applying it
            localStorage.removeItem('checkoutSelection');
          }
        } catch (err) {
          console.error('Error applying checkout selection:', err);
        }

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
    // Calculate subtotal using sale price if applicable
    const subtotal = cartItems.reduce((sum, item) => {
      let finalPrice = item.price;
      if (item.isOnSale && item.salePercentage > 0) {
        finalPrice = Math.round(item.price - (item.price * item.salePercentage / 100));
      }
      return sum + (finalPrice * item.quantity);
    }, 0);
    // Flat delivery fee per order
    const deliveryTotal = cartItems.length > 0 ? 200 : 0;
    // Tax removed as requested
    const tax = 0;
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
    const phoneRegex = /^\+92\s?\d{3}\s?\d{7}$/;
    if (!formData.contactName || !formData.contactPhone || !formData.addressLine1 || !formData.city || !formData.province) {
      alert('Please fill in all required shipping information');
      return;
    }

    if (!phoneRegex.test(String(formData.contactPhone).trim())) {
      alert('Please enter phone in format: +92 300 1234567');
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
          province: formData.province,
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
        setShowOrderPopup(true);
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
      <div className={CheckoutStyles.customCheckoutLoader}>
        <div className={CheckoutStyles.customCheckoutSpinner}></div>
        <p className={CheckoutStyles.customCheckoutLoadingText}>Loading your cart...</p>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className={CheckoutStyles.customCheckoutEmpty}>
        <div className={CheckoutStyles.customCheckoutEmptyCart}>🛒</div>
        <h2 className={CheckoutStyles.customCheckoutEmptyTitle}>Your cart is empty</h2>
        <p className={CheckoutStyles.customCheckoutEmptyDesc}>Add some products to your cart before checkout</p>
        <button 
          className={CheckoutStyles.customCheckoutShopBtn}
          onClick={() => navigate('/wedding/home')}
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <AppointmentsSidebar />
      <RentalSidebar />
      <CustomizeSidebar />
      <CartSidebar />

      <div className={CheckoutStyles.customCheckoutWrapper}>
        <div className={CheckoutStyles.customCheckoutHeader}>
          <h1 className={CheckoutStyles.customCheckoutHeading}>Checkout</h1>
          <div className={CheckoutStyles.customCheckoutSteps}>
            <div className={CheckoutStyles.customCheckoutStep}>
              <div className={CheckoutStyles.customStepNumber}>1</div>
              <span className={CheckoutStyles.customStepText}>Cart</span>
            </div>
            <div className={CheckoutStyles.customStepDivider}></div>
            <div className={`${CheckoutStyles.customCheckoutStep} ${CheckoutStyles.customStepActive}`}>
              <div className={CheckoutStyles.customStepNumber}>2</div>
              <span className={CheckoutStyles.customStepText}>Information</span>
            </div>
            <div className={CheckoutStyles.customStepDivider}></div>
            <div className={CheckoutStyles.customCheckoutStep}>
              <div className={CheckoutStyles.customStepNumber}>3</div>
              <span className={CheckoutStyles.customStepText}>Complete</span>
            </div>
          </div>
        </div>

        <div className={CheckoutStyles.customCheckoutBody}>
          {/* Left Column - Order Summary */}
          <div className={CheckoutStyles.customOrderPanel}>
            <h2 className={CheckoutStyles.customPanelTitle}>Order Summary</h2>
            <div className={CheckoutStyles.customItemsWrapper}>
              {cartItems.map((item) => (
                <div key={item._id} className={CheckoutStyles.customOrderCard}>
                  <div className={CheckoutStyles.customProductImg}>
                    <img 
                      src={getImageUrl(item.image)} 
                      alt={item.name}
                      onError={(e) => {
                        e.target.src = '/api/placeholder/80/80';
                      }}
                    />
                  </div>
                  <div className={CheckoutStyles.customProductInfo}>
                    <h4 className={CheckoutStyles.customProductName}>{item.name}</h4>
                    <span className={CheckoutStyles.customProductCat}>{item.category}</span>
                    <div className={CheckoutStyles.customProductSpecs}>
                      {item.size && (
                        <div className={CheckoutStyles.customSpecItem}>
                          <span>Size:</span>
                          <strong>{item.size}</strong>
                        </div>
                      )}
                      {item.color && (
                        <div className={CheckoutStyles.customSpecItem}>
                          <span>Color:</span>
                          <strong>
                            {/^#/.test(String(item.color)) ? (
                              <span 
                                className={CheckoutStyles.customColorBox} 
                                style={{ backgroundColor: item.color }}
                              />
                            ) : null}
                            {item.color}
                          </strong>
                        </div>
                      )}
                    </div>
                    <div className={CheckoutStyles.customPriceRow}>
                      <span className={CheckoutStyles.customItemQty}>Qty: {item.quantity}</span>
                      {item.isOnSale && item.salePercentage > 0 ? (
                        <>
                          <span className={CheckoutStyles.customItemPrice} style={{ textDecoration: 'line-through', color: '#f00' }}>
                            Rs. {item.price.toLocaleString()}
                          </span>
                          <span className={CheckoutStyles.customItemPrice} style={{ color: '#28a745', fontWeight: 'bold', marginLeft: 8 }}>
                            Sale: Rs. {Math.round(item.price - (item.price * item.salePercentage / 100)).toLocaleString()}
                          </span>
                        </>
                      ) : (
                        <span className={CheckoutStyles.customItemPrice}>Rs. {item.price.toLocaleString()}</span>
                      )}
                    </div>
                    <div className={CheckoutStyles.customLineTotal}>
                      Subtotal: Rs. {(
                        (item.isOnSale && item.salePercentage > 0)
                          ? Math.round(item.price - (item.price * item.salePercentage / 100)) * item.quantity
                          : item.price * item.quantity
                      ).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {/* Order Totals */}
            <div className={CheckoutStyles.customTotalsBox}>
              <div className={CheckoutStyles.customTotalLine}>
                <span>Subtotal:</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>
              <div className={CheckoutStyles.customTotalLine}>
                <span>Delivery:</span>
                <span>Rs. {deliveryTotal.toLocaleString()}</span>
              </div>
              {discount > 0 && (
                <div className={CheckoutStyles.customTotalLine}>
                  <span>Discount:</span>
                  <span className={CheckoutStyles.customDiscountText}>- Rs. {discount.toLocaleString()}</span>
                </div>
              )}
              <div className={`${CheckoutStyles.customTotalLine} ${CheckoutStyles.customFinalTotal}`}>
                <span>Total:</span>
                <span>Rs. {grandTotal.toLocaleString()}</span>
              </div>
            </div>
          </div>
          
          {/* Right Column - Shipping & Payment */}
          <div className={CheckoutStyles.customFormPanel}>
            {/* Shipping Information */}
            <div className={CheckoutStyles.customShippingBox}>
              <h2 className={CheckoutStyles.customPanelTitle}>Shipping Information</h2>
              <div className={CheckoutStyles.customInputGroup}>
                <label htmlFor="contactName" className={CheckoutStyles.customInputLabel}>
                  Full Name *
                </label>
                <input
                  type="text"
                  id="contactName"
                  name="contactName"
                  value={formData.contactName}
                  onChange={handleInputChange}
                  className={CheckoutStyles.customTextInput}
                  placeholder="Enter your full name"
                  required
                />
              </div>
              <div className={CheckoutStyles.customInputGroup}>
                <label htmlFor="contactPhone" className={CheckoutStyles.customInputLabel}>
                  Phone Number *
                </label>
                <input
                  type="tel"
                  id="contactPhone"
                  name="contactPhone"
                  value={formData.contactPhone}
                  onChange={handleInputChange}
                  className={CheckoutStyles.customTextInput}
                  placeholder="+92 300 1234567"
                  inputMode="tel"
                  pattern="^\+92\s?\d{3}\s?\d{7}$"
                  title="Enter phone as: +92 300 1234567"
                  required
                />
              </div>
              <div className={CheckoutStyles.customInputGroup}>
                <label htmlFor="addressLine1" className={CheckoutStyles.customInputLabel}>
                  Address Line 1 *
                </label>
                <input
                  type="text"
                  id="addressLine1"
                  name="addressLine1"
                  value={formData.addressLine1}
                  onChange={handleInputChange}
                  className={CheckoutStyles.customTextInput}
                  placeholder="House #, Street, Area"
                  required
                />
              </div>
              <div className={CheckoutStyles.customInputGroup}>
                <label htmlFor="addressLine2" className={CheckoutStyles.customInputLabel}>
                  Address Line 2
                </label>
                <input
                  type="text"
                  id="addressLine2"
                  name="addressLine2"
                  value={formData.addressLine2}
                  onChange={handleInputChange}
                  className={CheckoutStyles.customTextInput}
                  placeholder="Apartment, Suite, etc. (optional)"
                />
              </div>
              <div className={CheckoutStyles.customInputGroup}>
                <label htmlFor="province" className={CheckoutStyles.customInputLabel}>
                  Province *
                </label>
                <select
                  id="province"
                  name="province"
                  value={formData.province}
                  onChange={handleInputChange}
                  className={CheckoutStyles.customSelectInput}
                  required
                >
                  <option value="Punjab">Punjab</option>
                  <option value="Sindh">Sindh</option>
                  <option value="Khyber Pakhtunkhwa">Khyber Pakhtunkhwa</option>
                  <option value="Balochistan">Balochistan</option>
                  <option value="Islamabad">Islamabad Capital Territory</option>
                  <option value="Gilgit-Baltistan">Gilgit-Baltistan</option>
                  <option value="Azad Kashmir">Azad Kashmir</option>
                </select>
              </div>
              <div className={CheckoutStyles.customFormColumns}>
                <div className={CheckoutStyles.customInputGroup}>
                  <label htmlFor="city" className={CheckoutStyles.customInputLabel}>
                    City *
                  </label>
                  <input
                    type="text"
                    id="city"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className={CheckoutStyles.customTextInput}
                    placeholder="Enter your city"
                    required
                  />
                </div>
                <div className={CheckoutStyles.customInputGroup}>
                  <label htmlFor="postalCode" className={CheckoutStyles.customInputLabel}>
                    Postal Code
                  </label>
                  <input
                    type="text"
                    id="postalCode"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleInputChange}
                    className={CheckoutStyles.customTextInput}
                    placeholder="54000"
                  />
                </div>
              </div>
              <div className={CheckoutStyles.customInputGroup}>
                <label htmlFor="country" className={CheckoutStyles.customInputLabel}>
                  Country
                </label>
                <select
                  id="country"
                  name="country"
                  value={formData.country}
                  onChange={handleInputChange}
                  className={CheckoutStyles.customSelectInput}
                >
                  <option value="Pakistan">Pakistan</option>
                </select>
              </div>
            </div>
            
            {/* Payment Method */}
            <div className={CheckoutStyles.customPaymentBox}>
              <h2 className={CheckoutStyles.customPanelTitle}>Payment Method</h2>
              <div className={CheckoutStyles.customPaymentOptions}>
                <label className={CheckoutStyles.customPaymentChoice}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cash_on_delivery"
                    checked={formData.paymentMethod === 'cash_on_delivery'}
                    onChange={handleInputChange}
                    className={CheckoutStyles.customPaymentInput}
                  />
                  <div className={CheckoutStyles.customPaymentDetail}>
                    <span className={CheckoutStyles.customMethodName}>Cash on Delivery</span>
                    <span className={CheckoutStyles.customMethodDesc}>
                      Pay when you receive your order
                    </span>
                  </div>
                </label>
              </div>
            </div>
            
            {/* Order Notes */}
            <div className={CheckoutStyles.customNotesBox}>
              <label htmlFor="notes" className={CheckoutStyles.customInputLabel}>
                Order Notes (Optional)
              </label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                className={CheckoutStyles.customNotesArea}
                placeholder="Any special instructions for your order..."
                rows="3"
              />
            </div>
            
            {/* Place Order Button */}
            <div className={CheckoutStyles.customActionBox}>
              <button 
                className={CheckoutStyles.customOrderBtn}
                onClick={handlePlaceOrder}
              >
                Place Order - Rs. {grandTotal.toLocaleString()}
              </button>
              <button 
                className={CheckoutStyles.customBackBtn}
                onClick={() => navigate('/wedding/home')}
              >
                Back to Wedding Page
              </button>
            </div>
          </div>
        </div>
      </div>
      <Footer />
      {showOrderPopup && (
        <OrderPlacedPopup onClose={() => { setShowOrderPopup(false); navigate('/wedding/home'); }} />
      )}
    </>
  );
}