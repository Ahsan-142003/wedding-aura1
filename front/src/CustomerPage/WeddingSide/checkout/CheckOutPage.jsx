import React, { useState, useEffect } from 'react'
import CheckoutStyles from './CheckOut.module.css'

export default function CheckOutPage() {
  const [cartItems, setCartItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [theme, setTheme] = useState('light')
  const [formData, setFormData] = useState({
    contactName: '',
    contactPhone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    postalCode: '',
    country: 'Pakistan',
    paymentMethod: 'cash_on_delivery'
  })

  // Mock cart data - replace with actual API call
  useEffect(() => {
    const fetchCartItems = async () => {
      try {
        // Simulate API call
        setTimeout(() => {
          const mockCartItems = [
            {
              _id: '1',
              productId: 'prod1',
              name: 'Designer Leather Handbag',
              image: '/api/placeholder/300/300',
              category: 'Fashion',
              price: 4500,
              deliveryFee: 200,
              quantity: 1,
              size: 'Medium',
              color: 'Brown',
              description: 'Premium genuine leather handbag with multiple compartments',
              location: 'Lahore'
            },
            {
              _id: '2',
              productId: 'prod2',
              name: 'Wireless Bluetooth Headphones',
              image: '/api/placeholder/300/300',
              category: 'Electronics',
              price: 3200,
              deliveryFee: 150,
              quantity: 2,
              size: 'One Size',
              color: 'Black',
              description: 'Noise cancelling wireless headphones with 30hr battery',
              location: 'Karachi'
            },
            {
              _id: '3',
              productId: 'prod3',
              name: 'Ceramic Dinner Set',
              image: '/api/placeholder/300/300',
              category: 'Home & Kitchen',
              price: 6800,
              deliveryFee: 300,
              quantity: 1,
              size: '12 Pieces',
              color: 'White',
              description: 'Elegant ceramic dinner set for 4 people',
              location: 'Islamabad'
            }
          ]
          setCartItems(mockCartItems)
          setLoading(false)
        }, 1000)
      } catch (error) {
        console.error('Error fetching cart items:', error)
        setLoading(false)
      }
    }

    fetchCartItems()
  }, [])

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const deliveryTotal = cartItems.reduce((sum, item) => sum + item.deliveryFee, 0)
  const tax = subtotal * 0.05 // 5% tax
  const discount = subtotal * 0.1 // 10% discount
  const grandTotal = subtotal + deliveryTotal + tax - discount

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  // Handle place order
  const handlePlaceOrder = async (e) => {
    e.preventDefault()
    // Here you would typically send the order to your backend
    console.log('Placing order with:', { cartItems, formData, totals: { subtotal, deliveryTotal, tax, discount, grandTotal } })
    
    // Mock order placement
    alert('Order placed successfully!')
  }

  // Toggle theme
  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    document.documentElement.setAttribute('data-theme', newTheme)
  }

  if (loading) {
    return (
      <div className={CheckoutStyles.loading}>
        <div className={CheckoutStyles.loadingSpinner}></div>
        <p>Loading your cart items...</p>
      </div>
    )
  }

  if (cartItems.length === 0) {
    return (
      <div className={CheckoutStyles.checkoutContainer}>
        <div className={CheckoutStyles.themeToggle} onClick={toggleTheme}>
          <span className={CheckoutStyles.themeIcon}>
            {theme === 'light' ? '🌙' : '☀️'}
          </span>
        </div>
        
        <div className={CheckoutStyles.emptyCart}>
          <div className={CheckoutStyles.emptyCartIcon}>🛒</div>
          <h2 className={CheckoutStyles.emptyCartTitle}>Your cart is empty</h2>
          <p className={CheckoutStyles.emptyCartText}>
            Add some amazing products to your cart and they will appear here!
          </p>
          <button className={CheckoutStyles.placeOrderBtn}>
            Continue Shopping
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={CheckoutStyles.checkoutContainer}>
      {/* Theme Toggle */}
      <div className={CheckoutStyles.themeToggle} onClick={toggleTheme}>
        <span className={CheckoutStyles.themeIcon}>
          {theme === 'light' ? '🌙' : '☀️'}
        </span>
      </div>

      {/* Header */}
      <div className={CheckoutStyles.checkoutHeader}>
        <h1 className={CheckoutStyles.checkoutTitle}>Checkout</h1>
        <p className={CheckoutStyles.checkoutSubtitle}>
          Review your items and complete your purchase
        </p>
      </div>

      <div className={CheckoutStyles.checkoutLayout}>
        {/* Left Column - Order Summary */}
        <div className={CheckoutStyles.orderSummary}>
          <h2 className={CheckoutStyles.sectionTitle}>Order Summary</h2>
          
          <div className={CheckoutStyles.cartItems}>
            {cartItems.map((item) => (
              <div key={item._id} className={CheckoutStyles.cartItem}>
                <img 
                  src={item.image} 
                  alt={item.name}
                  className={CheckoutStyles.itemImage}
                />
                <div className={CheckoutStyles.itemDetails}>
                  <h3 className={CheckoutStyles.itemName}>{item.name}</h3>
                  <p className={CheckoutStyles.itemDescription}>
                    {item.description}
                  </p>
                  
                  <div className={CheckoutStyles.itemMeta}>
                    {item.size && item.size !== 'One Size' && (
                      <div className={CheckoutStyles.metaItem}>
                        <span className={CheckoutStyles.metaLabel}>Size:</span>
                        {item.size}
                      </div>
                    )}
                    {item.color && (
                      <div className={CheckoutStyles.metaItem}>
                        <span className={CheckoutStyles.metaLabel}>Color:</span>
                        {item.color}
                      </div>
                    )}
                    <div className={CheckoutStyles.metaItem}>
                      <span className={CheckoutStyles.metaLabel}>Category:</span>
                      {item.category}
                    </div>
                    <div className={CheckoutStyles.metaItem}>
                      <span className={CheckoutStyles.metaLabel}>Location:</span>
                      {item.location}
                    </div>
                  </div>
                  
                  <div className={CheckoutStyles.priceSection}>
                    <div className={CheckoutStyles.quantity}>
                      Qty: {item.quantity}
                    </div>
                    <div className={CheckoutStyles.itemPrice}>
                      Rs. {(item.price * item.quantity).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column - Checkout Form */}
        <div className={CheckoutStyles.checkoutForm}>
          <h2 className={CheckoutStyles.sectionTitle}>Shipping Details</h2>
          
          <form onSubmit={handlePlaceOrder}>
            <div className={CheckoutStyles.formGroup}>
              <label className={CheckoutStyles.formLabel}>Full Name *</label>
              <input
                type="text"
                name="contactName"
                value={formData.contactName}
                onChange={handleInputChange}
                className={CheckoutStyles.formInput}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className={CheckoutStyles.formGroup}>
              <label className={CheckoutStyles.formLabel}>Phone Number *</label>
              <input
                type="tel"
                name="contactPhone"
                value={formData.contactPhone}
                onChange={handleInputChange}
                className={CheckoutStyles.formInput}
                placeholder="+92 XXX XXXXXXX"
                required
              />
            </div>

            <div className={CheckoutStyles.formGroup}>
              <label className={CheckoutStyles.formLabel}>Address Line 1 *</label>
              <input
                type="text"
                name="addressLine1"
                value={formData.addressLine1}
                onChange={handleInputChange}
                className={CheckoutStyles.formInput}
                placeholder="House #, Street #, Area"
                required
              />
            </div>

            <div className={CheckoutStyles.formGroup}>
              <label className={CheckoutStyles.formLabel}>Address Line 2</label>
              <input
                type="text"
                name="addressLine2"
                value={formData.addressLine2}
                onChange={handleInputChange}
                className={CheckoutStyles.formInput}
                placeholder="Landmark, Sector, etc."
              />
            </div>

            <div className={CheckoutStyles.formGroup}>
              <label className={CheckoutStyles.formLabel}>City *</label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                className={CheckoutStyles.formInput}
                placeholder="Enter your city"
                required
              />
            </div>

            <div className={CheckoutStyles.formGroup}>
              <label className={CheckoutStyles.formLabel}>Postal Code</label>
              <input
                type="text"
                name="postalCode"
                value={formData.postalCode}
                onChange={handleInputChange}
                className={CheckoutStyles.formInput}
                placeholder="XXXXX"
              />
            </div>

            <div className={CheckoutStyles.formGroup}>
              <label className={CheckoutStyles.formLabel}>Payment Method</label>
              <select
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleInputChange}
                className={CheckoutStyles.formInput}
              >
                <option value="cash_on_delivery">Cash on Delivery</option>
                <option value="credit_card">Credit Card</option>
                <option value="debit_card">Debit Card</option>
                <option value="jazzcash">JazzCash</option>
                <option value="easypaisa">EasyPaisa</option>
              </select>
            </div>

            {/* Order Total */}
            <div className={CheckoutStyles.orderTotal}>
              <h3 className={CheckoutStyles.sectionTitle}>Order Total</h3>
              
              <div className={CheckoutStyles.totalRow}>
                <span className={CheckoutStyles.totalLabel}>Subtotal:</span>
                <span className={CheckoutStyles.totalValue}>
                  Rs. {subtotal.toLocaleString()}
                </span>
              </div>
              
              <div className={CheckoutStyles.totalRow}>
                <span className={CheckoutStyles.totalLabel}>Delivery:</span>
                <span className={CheckoutStyles.totalValue}>
                  Rs. {deliveryTotal.toLocaleString()}
                </span>
              </div>
              
              <div className={CheckoutStyles.totalRow}>
                <span className={CheckoutStyles.totalLabel}>Tax (5%):</span>
                <span className={CheckoutStyles.totalValue}>
                  Rs. {tax.toLocaleString()}
                </span>
              </div>
              
              <div className={CheckoutStyles.totalRow}>
                <span className={CheckoutStyles.totalLabel}>Discount (10%):</span>
                <span className={CheckoutStyles.totalValue}>
                  - Rs. {discount.toLocaleString()}
                </span>
              </div>
              
              <div className={`${CheckoutStyles.totalRow} ${CheckoutStyles.grandTotal}`}>
                <span className={CheckoutStyles.totalLabel}>Grand Total:</span>
                <span className={CheckoutStyles.totalValue}>
                  Rs. {grandTotal.toLocaleString()}
                </span>
              </div>
            </div>

            <button type="submit" className={CheckoutStyles.placeOrderBtn}>
              Place Order - Rs. {grandTotal.toLocaleString()}
            </button>
          </form>

          <div className={CheckoutStyles.continueShopping}>
            <a href="/products" className={CheckoutStyles.continueLink}>
              ← Continue Shopping
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}