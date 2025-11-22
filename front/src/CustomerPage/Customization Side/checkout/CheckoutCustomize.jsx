import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
// import OrderPlacedPopup from './OrderPlacedPopup';
import CustomizeStyles from './CheckoutCustomize.module.css';

// Site chrome
import { Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';

// // Sidebars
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
    const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const deliveryTotal = cartItems.length > 0 ? 200 : 0;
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
      <div className={CustomizeStyles.customizeLoadingContainer}>
        <div className={CustomizeStyles.customizeSpinner}></div>
        <p>Loading your cart...</p>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className={CustomizeStyles.customizeEmptyContainer}>
        <div className={CustomizeStyles.customizeEmptyIcon}>🛒</div>
        <h2>Your cart is empty</h2>
        <p>Add some products to your cart before checkout</p>
        <button 
          className={CustomizeStyles.customizeContinueShoppingBtn}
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

      <div className={CustomizeStyles.customizeCheckoutContainer}>
        <div className={CustomizeStyles.customizeHeader}>
          <h1 className={CustomizeStyles.customizeTitle}>Checkout</h1>
        </div>

        <div className={CustomizeStyles.customizeContent}>
          <div className={CustomizeStyles.customizeOrderSummary}>
            <h2 className={CustomizeStyles.customizeSectionTitle}>Order Summary</h2>
            <div className={CustomizeStyles.customizeItemsList}>
              {cartItems.map((item) => (
                <div key={item._id} className={CustomizeStyles.customizeOrderItem}>
                  <div className={CustomizeStyles.customizeItemImage}>
                    <img 
                      src={getImageUrl(item.image)} 
                      alt={item.name}
                      onError={(e) => {
                        e.target.src = '/api/placeholder/80/80';
                      }}
                    />
                  </div>
                  <div className={CustomizeStyles.customizeItemDetails}>
                    <h4 className={CustomizeStyles.customizeItemName}>{item.name}</h4>
                    <span className={CustomizeStyles.customizeItemCategory}>{item.category}</span>
                    <div className={CustomizeStyles.customizeItemAttributes}>
                      {item.size && (
                        <div className={CustomizeStyles.customizeAttribute}>
                          <span>Size:</span>
                          <strong>{item.size}</strong>
                        </div>
                      )}
                      {item.color && (
                        <div className={CustomizeStyles.customizeAttribute}>
                          <span>Color:</span>
                          <strong>
                            {/^^#/.test(String(item.color)) ? (
                              <span 
                                className={CustomizeStyles.customizeColorSwatch} 
                                style={{ backgroundColor: item.color }}
                              />
                            ) : null}
                            {item.color}
                          </strong>
                        </div>
                      )}
                    </div>
                    <div className={CustomizeStyles.customizeItemPricing}>
                      <span className={CustomizeStyles.customizeQuantity}>Qty: {item.quantity}</span>
                      <span className={CustomizeStyles.customizePrice}>Rs. {item.price.toLocaleString()}</span>
                    </div>
                    <div className={CustomizeStyles.customizeItemSubtotal}>
                      Subtotal: Rs. {(item.price * item.quantity).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className={CustomizeStyles.customizeOrderTotals}>
              <div className={CustomizeStyles.customizeTotalRow}>
                <span>Subtotal:</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>
              <div className={CustomizeStyles.customizeTotalRow}>
                <span>Delivery:</span>
                <span>Rs. {deliveryTotal.toLocaleString()}</span>
              </div>
              {discount > 0 && (
                <div className={CustomizeStyles.customizeTotalRow}>
                  <span>Discount:</span>
                  <span className={CustomizeStyles.customizeDiscount}>- Rs. {discount.toLocaleString()}</span>
                </div>
              )}
              <div className={`${CustomizeStyles.customizeTotalRow} ${CustomizeStyles.customizeGrandTotal}`}>
                <span>Total:</span>
                <span>Rs. {grandTotal.toLocaleString()}</span>
              </div>
            </div>
          </div>
          <div className={CustomizeStyles.customizeShippingPayment}>
            <div className={CustomizeStyles.customizeShippingSection}>
              <h2 className={CustomizeStyles.customizeSectionTitle}>Shipping Information</h2>
              <div className={CustomizeStyles.customizeFormGroup}>
                <label htmlFor="contactName" className={CustomizeStyles.customizeFormLabel}>
                  Full Name *
                </label>
                <input
                  type="text"
                  id="contactName"
                  name="contactName"
                  value={formData.contactName}
                  onChange={handleInputChange}
                  className={CustomizeStyles.customizeFormInput}
                  placeholder="Enter your full name"
                  required
                />
              </div>
              <div className={CustomizeStyles.customizeFormGroup}>
                <label htmlFor="contactPhone" className={CustomizeStyles.customizeFormLabel}>
                  Phone Number *
                </label>
                <input
                  type="tel"
                  id="contactPhone"
                  name="contactPhone"
                  value={formData.contactPhone}
                  onChange={handleInputChange}
                  className={CustomizeStyles.customizeFormInput}
                  placeholder="+92 300 1234567"
                  inputMode="tel"
                  pattern="^\+92\s?\d{3}\s?\d{7}$"
                  title="Enter phone as: +92 300 1234567"
                  required
                />
              </div>
              <div className={CustomizeStyles.customizeFormGroup}>
                <label htmlFor="addressLine1" className={CustomizeStyles.customizeFormLabel}>
                  Address Line 1 *
                </label>
                <input
                  type="text"
                  id="addressLine1"
                  name="addressLine1"
                  value={formData.addressLine1}
                  onChange={handleInputChange}
                  className={CustomizeStyles.customizeFormInput}
                  placeholder="House #, Street, Area"
                  required
                />
              </div>
              <div className={CustomizeStyles.customizeFormGroup}>
                <label htmlFor="addressLine2" className={CustomizeStyles.customizeFormLabel}>
                  Address Line 2
                </label>
                <input
                  type="text"
                  id="addressLine2"
                  name="addressLine2"
                  value={formData.addressLine2}
                  onChange={handleInputChange}
                  className={CustomizeStyles.customizeFormInput}
                  placeholder="Apartment, Suite, etc. (optional)"
                />
              </div>
              <div className={CustomizeStyles.customizeFormGroup}>
                <label htmlFor="province" className={CustomizeStyles.customizeFormLabel}>
                  Province *
                </label>
                <select
                  id="province"
                  name="province"
                  value={formData.province}
                  onChange={handleInputChange}
                  className={CustomizeStyles.customizeFormSelect}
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
              <div className={CustomizeStyles.customizeFormRow}>
                <div className={CustomizeStyles.customizeFormGroup}>
                  <label htmlFor="city" className={CustomizeStyles.customizeFormLabel}>
                    City *
                  </label>
                  <input
                    type="text"
                    id="city"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className={CustomizeStyles.customizeFormInput}
                    placeholder="Enter your city"
                    required
                  />
                </div>
                <div className={CustomizeStyles.customizeFormGroup}>
                  <label htmlFor="postalCode" className={CustomizeStyles.customizeFormLabel}>
                    Postal Code
                  </label>
                  <input
                    type="text"
                    id="postalCode"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleInputChange}
                    className={CustomizeStyles.customizeFormInput}
                    placeholder="54000"
                  />
                </div>
              </div>
              <div className={CustomizeStyles.customizeFormGroup}>
                <label htmlFor="country" className={CustomizeStyles.customizeFormLabel}>
                  Country
                </label>
                <select
                  id="country"
                  name="country"
                  value={formData.country}
                  onChange={handleInputChange}
                  className={CustomizeStyles.customizeFormSelect}
                >
                  <option value="Pakistan">Pakistan</option>
                </select>
              </div>
            </div>
            <div className={CustomizeStyles.customizePaymentSection}>
              <h2 className={CustomizeStyles.customizeSectionTitle}>Payment Method</h2>
              <div className={CustomizeStyles.customizePaymentMethods}>
                <label className={CustomizeStyles.customizePaymentMethod}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cash_on_delivery"
                    checked={formData.paymentMethod === 'cash_on_delivery'}
                    onChange={handleInputChange}
                    className={CustomizeStyles.customizePaymentRadio}
                  />
                  <div className={CustomizeStyles.customizePaymentContent}>
                    <span className={CustomizeStyles.customizePaymentTitle}>Cash on Delivery</span>
                    <span className={CustomizeStyles.customizePaymentDescription}>
                      Pay when you receive your order
                    </span>
                  </div>
                </label>
              </div>
            </div>
            <div className={CustomizeStyles.customizeNotesSection}>
              <label htmlFor="notes" className={CustomizeStyles.customizeFormLabel}>
                Order Notes (Optional)
              </label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                className={CustomizeStyles.customizeNotesTextarea}
                placeholder="Any special instructions for your order..."
                rows="3"
              />
            </div>
            <div className={CustomizeStyles.customizePlaceOrderSection}>
              <button 
                className={CustomizeStyles.customizePlaceOrderBtn}
                onClick={handlePlaceOrder}
              >
                Place Order - Rs. {grandTotal.toLocaleString()}
              </button>
            </div>
          </div>
        </div>
      </div>
      <Footer />
      {/* {showOrderPopup && (
        <OrderPlacedPopup onClose={() => { setShowOrderPopup(false); navigate('/wedding/home'); }} />
      )} */}
    </>
  );
}
