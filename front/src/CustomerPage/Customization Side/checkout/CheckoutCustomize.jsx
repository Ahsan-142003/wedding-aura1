import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import CheckoutCustomizeStyles from './CheckoutCustomize.module.css';
import OrderPlacedPopup from './OrderPlacedPopup';
// Site chrome
import { Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';

// Sidebars
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';

export default function CheckoutCustomize() {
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
      const response = await fetch(`${API_BASE}/api/customize/cart`, {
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
      let finalPrice = Number(item.price) || 0;
      if (item.isOnSale && item.salePercentage > 0) {
        finalPrice = Math.round(finalPrice - (finalPrice * item.salePercentage / 100));
      }
      return sum + (finalPrice * (Number(item.quantity) || 1));
    }, 0);
    const deliveryTotal = cartItems.reduce((s, it) => s + (Number(it.deliveryFee) || 0), 0);
    const tax = 0;
    const discount = 0;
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
          status: 'Pending'
        },
        notes: formData.notes,
        ...calculateTotals()
      };

      // This is a customize checkout — create orders from the customize cart
      const response = await fetch(`${API_BASE}/api/customize/create-order-from-cart`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        // send shipping/payment/notes so backend can store or use them later if needed
        body: JSON.stringify({
          notes: orderData.notes,
          shipping: orderData.shipping,
          payment: orderData.payment
        })
      });

      if (response.ok) {
        const order = await response.json();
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
      await fetch(`${API_BASE}/api/customize/cart/clear`, {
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
      <div className={CheckoutCustomizeStyles.customCheckoutLoader}>
        <div className={CheckoutCustomizeStyles.customCheckoutSpinner}></div>
        <p className={CheckoutCustomizeStyles.customCheckoutLoadingText}>Loading your cart...</p>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className={CheckoutCustomizeStyles.customCheckoutEmpty}>
        <div className={CheckoutCustomizeStyles.customCheckoutEmptyCart}>🛒</div>
        <h2 className={CheckoutCustomizeStyles.customCheckoutEmptyTitle}>Your cart is empty</h2>
        <p className={CheckoutCustomizeStyles.customCheckoutEmptyDesc}>Add some products to your cart before checkout</p>
        <button 
          className={CheckoutCustomizeStyles.customCheckoutShopBtn}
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

      <div className={CheckoutCustomizeStyles.customCheckoutWrapper}>
        <div className={CheckoutCustomizeStyles.customCheckoutHeader}>
          <h1 className={CheckoutCustomizeStyles.customCheckoutHeading}>Checkout</h1>
          <div className={CheckoutCustomizeStyles.customCheckoutSteps}>
            <div className={CheckoutCustomizeStyles.customCheckoutStep}>
              <div className={CheckoutCustomizeStyles.customStepNumber}>1</div>
              <span className={CheckoutCustomizeStyles.customStepText}>Cart</span>
            </div>
            <div className={CheckoutCustomizeStyles.customStepDivider}></div>
            <div className={`${CheckoutCustomizeStyles.customCheckoutStep} ${CheckoutCustomizeStyles.customStepActive}`}>
              <div className={CheckoutCustomizeStyles.customStepNumber}>2</div>
              <span className={CheckoutCustomizeStyles.customStepText}>Information</span>
            </div>
            <div className={CheckoutCustomizeStyles.customStepDivider}></div>
            <div className={CheckoutCustomizeStyles.customCheckoutStep}>
              <div className={CheckoutCustomizeStyles.customStepNumber}>3</div>
              <span className={CheckoutCustomizeStyles.customStepText}>Complete</span>
            </div>
          </div>
        </div>

        <div className={CheckoutCustomizeStyles.customCheckoutBody}>
          {/* Left Column - Order Summary */}
          <div className={CheckoutCustomizeStyles.customOrderPanel}>
            <h2 className={CheckoutCustomizeStyles.customPanelTitle}>Order Summary</h2>
            <div className={CheckoutCustomizeStyles.customItemsWrapper}>
              {cartItems.map((item) => (
                <div key={item._id} className={CheckoutCustomizeStyles.customOrderCard}>
                  <div className={CheckoutCustomizeStyles.customProductImg}>
                    <img 
                      src={getImageUrl(item.image)} 
                      alt={item.name}
                      onError={(e) => {
                        e.target.src = '/api/placeholder/80/80';
                      }}
                    />
                  </div>
                  <div className={CheckoutCustomizeStyles.customProductInfo}>
                    <h4 className={CheckoutCustomizeStyles.customProductName}>{item.name}</h4>
                    <span className={CheckoutCustomizeStyles.customProductCat}>{item.category}</span>
                    <div className={CheckoutCustomizeStyles.customProductSpecs}>
                      {(item.selectedSize || item.size) && (
                        <div className={CheckoutCustomizeStyles.customSpecItem}>
                          <span>Size:</span>
                          <strong>{item.selectedSize || item.size}</strong>
                        </div>
                      )}
                      {(item.selectedColor || item.color) && (
                        <div className={CheckoutCustomizeStyles.customSpecItem}>
                          <span>Color:</span>
                          <strong>
                            {/^#/.test(String(item.selectedColor || item.color)) ? (
                              <span 
                                className={CheckoutCustomizeStyles.customColorBox} 
                                style={{ backgroundColor: (item.selectedColor || item.color) }}
                              />
                            ) : null}
                            {item.selectedColor || item.color}
                          </strong>
                        </div>
                      )}
                    </div>
                    <div className={CheckoutCustomizeStyles.customPriceRow}>
                      <span className={CheckoutCustomizeStyles.customItemQty}>Qty: {item.quantity}</span>
                      {item.isOnSale && item.salePercentage > 0 ? (
                        <>
                          <span className={CheckoutCustomizeStyles.customItemPrice} style={{ textDecoration: 'line-through', color: '#f00' }}>
                            Rs. {item.price.toLocaleString()}
                          </span>
                          <span className={CheckoutCustomizeStyles.customItemPrice} style={{ color: '#28a745', fontWeight: 'bold', marginLeft: 8 }}>
                            Sale: Rs. {Math.round(item.price - (item.price * item.salePercentage / 100)).toLocaleString()}
                          </span>
                        </>
                      ) : (
                        <span className={CheckoutCustomizeStyles.customItemPrice}>Rs. {item.price.toLocaleString()}</span>
                      )}
                    </div>
                    <div className={CheckoutCustomizeStyles.customLineTotal}>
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
            <div className={CheckoutCustomizeStyles.customTotalsBox}>
              <div className={CheckoutCustomizeStyles.customTotalLine}>
                <span>Subtotal:</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>
              <div className={CheckoutCustomizeStyles.customTotalLine}>
                <span>Delivery:</span>
                <span>Rs. {deliveryTotal.toLocaleString()}</span>
              </div>
              {discount > 0 && (
                <div className={CheckoutCustomizeStyles.customTotalLine}>
                  <span>Discount:</span>
                  <span className={CheckoutCustomizeStyles.customDiscountText}>- Rs. {discount.toLocaleString()}</span>
                </div>
              )}
              <div className={`${CheckoutCustomizeStyles.customTotalLine} ${CheckoutCustomizeStyles.customFinalTotal}`}>
                <span>Total:</span>
                <span>Rs. {grandTotal.toLocaleString()}</span>
              </div>
            </div>
          </div>
          
          {/* Right Column - Shipping & Payment */}
          <div className={CheckoutCustomizeStyles.customFormPanel}>
            {/* Shipping Information */}
            <div className={CheckoutCustomizeStyles.customShippingBox}>
              <h2 className={CheckoutCustomizeStyles.customPanelTitle}>Shipping Information</h2>
              <div className={CheckoutCustomizeStyles.customInputGroup}>
                <label htmlFor="contactName" className={CheckoutCustomizeStyles.customInputLabel}>
                  Full Name *
                </label>
                <input
                  type="text"
                  id="contactName"
                  name="contactName"
                  value={formData.contactName}
                  onChange={handleInputChange}
                  className={CheckoutCustomizeStyles.customTextInput}
                  placeholder="Enter your full name"
                  required
                />
              </div>
              <div className={CheckoutCustomizeStyles.customInputGroup}>
                <label htmlFor="contactPhone" className={CheckoutCustomizeStyles.customInputLabel}>
                  Phone Number *
                </label>
                <input
                  type="tel"
                  id="contactPhone"
                  name="contactPhone"
                  value={formData.contactPhone}
                  onChange={handleInputChange}
                  className={CheckoutCustomizeStyles.customTextInput}
                  placeholder="+92 300 1234567"
                  inputMode="tel"
                  pattern="^\+92\s?\d{3}\s?\d{7}$"
                  title="Enter phone as: +92 300 1234567"
                  required
                />
              </div>
              <div className={CheckoutCustomizeStyles.customInputGroup}>
                <label htmlFor="addressLine1" className={CheckoutCustomizeStyles.customInputLabel}>
                  Address Line 1 *
                </label>
                <input
                  type="text"
                  id="addressLine1"
                  name="addressLine1"
                  value={formData.addressLine1}
                  onChange={handleInputChange}
                  className={CheckoutCustomizeStyles.customTextInput}
                  placeholder="House #, Street, Area"
                  required
                />
              </div>
              <div className={CheckoutCustomizeStyles.customInputGroup}>
                <label htmlFor="addressLine2" className={CheckoutCustomizeStyles.customInputLabel}>
                  Address Line 2
                </label>
                <input
                  type="text"
                  id="addressLine2"
                  name="addressLine2"
                  value={formData.addressLine2}
                  onChange={handleInputChange}
                  className={CheckoutCustomizeStyles.customTextInput}
                  placeholder="Apartment, Suite, etc. (optional)"
                />
              </div>
              <div className={CheckoutCustomizeStyles.customInputGroup}>
                <label htmlFor="province" className={CheckoutCustomizeStyles.customInputLabel}>
                  Province *
                </label>
                <select
                  id="province"
                  name="province"
                  value={formData.province}
                  onChange={handleInputChange}
                  className={CheckoutCustomizeStyles.customSelectInput}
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
              <div className={CheckoutCustomizeStyles.customFormColumns}>
                <div className={CheckoutCustomizeStyles.customInputGroup}>
                  <label htmlFor="city" className={CheckoutCustomizeStyles.customInputLabel}>
                    City *
                  </label>
                  <input
                    type="text"
                    id="city"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className={CheckoutCustomizeStyles.customTextInput}
                    placeholder="Enter your city"
                    required
                  />
                </div>
                <div className={CheckoutCustomizeStyles.customInputGroup}>
                  <label htmlFor="postalCode" className={CheckoutCustomizeStyles.customInputLabel}>
                    Postal Code
                  </label>
                  <input
                    type="text"
                    id="postalCode"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleInputChange}
                    className={CheckoutCustomizeStyles.customTextInput}
                    placeholder="54000"
                  />
                </div>
              </div>
              <div className={CheckoutCustomizeStyles.customInputGroup}>
                <label htmlFor="country" className={CheckoutCustomizeStyles.customInputLabel}>
                  Country
                </label>
                <select
                  id="country"
                  name="country"
                  value={formData.country}
                  onChange={handleInputChange}
                  className={CheckoutCustomizeStyles.customSelectInput}
                >
                  <option value="Pakistan">Pakistan</option>
                </select>
              </div>
            </div>
            
            {/* Payment Method */}
            <div className={CheckoutCustomizeStyles.customPaymentBox}>
              <h2 className={CheckoutCustomizeStyles.customPanelTitle}>Payment Method</h2>
              <div className={CheckoutCustomizeStyles.customPaymentOptions}>
                <label className={CheckoutCustomizeStyles.customPaymentChoice}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cash_on_delivery"
                    checked={formData.paymentMethod === 'cash_on_delivery'}
                    onChange={handleInputChange}
                    className={CheckoutCustomizeStyles.customPaymentInput}
                  />
                  <div className={CheckoutCustomizeStyles.customPaymentDetail}>
                    <span className={CheckoutCustomizeStyles.customMethodName}>Cash on Delivery</span>
                    <span className={CheckoutCustomizeStyles.customMethodDesc}>
                      Pay when you receive your order
                    </span>
                  </div>
                </label>
              </div>
            </div>
            
            {/* Order Notes */}
            <div className={CheckoutCustomizeStyles.customNotesBox}>
              <label htmlFor="notes" className={CheckoutCustomizeStyles.customInputLabel}>
                Order Notes (Optional)
              </label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                className={CheckoutCustomizeStyles.customNotesArea}
                placeholder="Any special instructions for your order..."
                rows="3"
              />
            </div>
            
            {/* Place Order Button */}
            <div className={CheckoutCustomizeStyles.customActionBox}>
              <button 
                className={CheckoutCustomizeStyles.customOrderBtn}
                onClick={handlePlaceOrder}
              >
                Place Order - Rs. {grandTotal.toLocaleString()}
              </button>
              <button 
                className={CheckoutCustomizeStyles.customBackBtn}
                onClick={() => navigate('/customize/home')}
              >
                Back to Customization Page
              </button>
            </div>
          </div>
        </div>
      </div>
      <Footer />
      {showOrderPopup && (
        <OrderPlacedPopup onClose={() => { setShowOrderPopup(false); navigate('/customization/home'); }} />
      )}
    </>
  );
}