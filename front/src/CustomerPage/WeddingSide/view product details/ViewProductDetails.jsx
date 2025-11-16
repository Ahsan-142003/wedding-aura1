import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { FiHeart, FiShoppingCart, FiStar, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { FaEye, FaMapMarkerAlt, FaCalendarAlt } from 'react-icons/fa';
import { motion } from 'framer-motion';
import styles from './ViewProductDetails.module.css';
import prodStyle from '../home/Gigs.module.css';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
// default image removed — return empty string when no image path
import CartSidebar from '../cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import PopUpAddToCart from '../pop up add  to cart/PopUpAddToCart';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';

const ViewProductDetails = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [vendorInfo, setVendorInfo] = useState(null);
  const [thumbOffset, setThumbOffset] = useState(0);
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const isLoggedIn = Boolean(localStorage.getItem('token'));
  const navigate = useNavigate();

  // Safely format currency values even if price is missing or a string
  const formatPrice = (val) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return '0';
    try {
      return num.toLocaleString();
    } catch (_) {
      return String(num);
    }
  };

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await axios.get(`http://localhost:5000/api/products/${id}`);
        setProduct(response.data);
      } catch (err) {
        console.error('Error fetching product:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  // Fetch vendor summary when product loads
  useEffect(() => {
    if (!product?.vendorId) return;
    let mounted = true;
    const fetchVendor = async () => {
      try {
        // normalize vendorId
        const raw = product.vendorId;
        const vendorId = (typeof raw === 'object') ? (raw._id || raw) : raw;
        let vendorBasic = null;
        try {
          const res = await axios.get(`http://localhost:5000/api/vendor/${vendorId}`);
          vendorBasic = res.data && res.data.vendor ? res.data.vendor : res.data;
        } catch (err) {
          // If not found, try VendorDetails by details _id as a fallback (some products may store vendorDetails._id)
          if (err.response && err.response.status === 404) {
            console.debug('Vendor basic not found, trying vendor details by id fallback:', vendorId);
            try {
              const dRes2 = await axios.get(`http://localhost:5000/api/vendor/details/id/${vendorId}`);
              const detailsDirect = dRes2.data && dRes2.data.vendor ? dRes2.data.vendor : dRes2.data;
              if (!mounted) return;
              setVendorInfo(detailsDirect);
              return;
            } catch (err2) {
              console.warn('Vendor details by id fallback also failed:', err2?.response?.status || err2.message);
            }
          }
          throw err; // rethrow to outer catch for logging
        }
        if (!mounted) return;
        // try to fetch VendorDetails by email for shopName
        if (vendorBasic) {
          if (vendorBasic?.email) {
            try {
              const dRes = await axios.get(`http://localhost:5000/api/vendor/details/${encodeURIComponent(vendorBasic.email)}`);
              const details = dRes.data && dRes.data.vendor ? dRes.data.vendor : dRes.data;
              if (!mounted) return;
              setVendorInfo(details || vendorBasic);
              return;
            } catch (err) {
              // fallback to vendorBasic if details by email not found
              console.debug('Vendor details by email not found, using basic vendor record');
              if (!mounted) return;
              setVendorInfo(vendorBasic);
              return;
            }
          }
          setVendorInfo(vendorBasic);
        }
      } catch (err) {
        console.error('Failed to fetch vendor info:', err?.response?.status, err?.message || err);
      }
    };
    fetchVendor();
    return () => { mounted = false; };
  }, [product]);

  // Fetch related products once main product is loaded
  useEffect(() => {
    if (!product) return;
    let mounted = true;
    const controller = new AbortController();
    const fetchRelated = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/products', { signal: controller.signal });
        const data = await res.json();
        if (!mounted) return;
        let related = (Array.isArray(data) ? data : [])
          .filter(p => p.category === product.category && p._id !== product._id)
          .map(p => {
            if (p.image) p.image = getImageUrl(p.image);
            if (p.gallery && Array.isArray(p.gallery)) p.gallery = p.gallery.map(img => getImageUrl(img));
            return p;
          });

        // Shuffle results (Fisher-Yates)
        for (let i = related.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [related[i], related[j]] = [related[j], related[i]];
        }

        setRelatedProducts(related);
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error('Failed to fetch related products:', err);
      }
    };

    fetchRelated();
    return () => { mounted = false; controller.abort(); };
  }, [product]);

  const handleQuickView = (item) => {
    if (!item?._id) return;
    navigate(`/wedding/view-product/${item._id}`);
  };

  const getImageUrl = (path) => {
    if (!path) return '';
    const raw = String(path);
    if (/^https?:\/\//i.test(raw)) return raw;
    let normalized = raw.replace(/\\/g, '/').replace(/^backend\//i, '');
    if (!normalized.startsWith('/')) normalized = '/' + normalized;
    return `http://localhost:5000${normalized}`;
  };

  const images = React.useMemo(() => {
    const cover = product?.image ? [product.image] : [];
    const gallery = Array.isArray(product?.gallery) ? product.gallery : [];
    return [...cover, ...gallery];
  }, [product]);

  // Accept optional productId to allow adding related products to cart
  // Defensive: if called as an event handler (onClick={handleAddToCart}) the first
  // argument will be the click event (or DOM node) which isn't serializable.
  const handleAddToCart = async (productId = id, qty = quantity) => {
    try {
      // detect event/DOM objects and replace with defaults
      const looksLikeEvent = (obj) => {
        if (!obj || typeof obj !== 'object') return false;
        if (typeof obj.preventDefault === 'function') return true; // synthetic/native event
        if (obj.nativeEvent) return true; // React synthetic event has nativeEvent
        if (obj.currentTarget || obj.target) return true; // DOM event / element
        return false;
      };

      if (looksLikeEvent(productId)) {
        // called as plain handler: use defaults
        productId = id;
        qty = quantity;
      }

  const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }

      const res = await axios.post(
        'http://localhost:5000/api/cart/add',
        { productId: productId, quantity: qty },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log('Cart response:', res.data);
      window.dispatchEvent(new Event('cart:updated'));

      // Show the cart popup
      setShowCartPopup(true);

      // Hide the popup after 5 seconds
      setTimeout(() => {
        setShowCartPopup(false);
      }, 5000);
    } catch (err) {
      const msg = err?.response?.data?.error || err.message;
      alert(`Add to cart failed: ${msg}`);
      console.error('Add to cart failed:', err?.response?.data || err.message);
    }
  };

  const toggleWishlist = () => {
    setIsWishlisted(!isWishlisted);
  };

  const scrollThumbs = (direction) => {
    const container = document.querySelector(`.${styles.thumbnailRow}`);
    if (!container) return;
    
    const scrollAmount = 100;
    if (direction === 'left') {
      container.scrollLeft -= scrollAmount;
    } else {
      container.scrollLeft += scrollAmount;
    }
  };

  const handleViewCart = () => {
    // Open the cart sidebar
    window.dispatchEvent(new Event('cart:open'));
    setShowCartPopup(false);
  };

  const handleCheckout = () => {
    // Redirect to checkout page
    window.location.href = '/checkout';
  };

  const handleContinueShopping = () => {
    setShowCartPopup(false);
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p>Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className={styles.errorContainer}>
        <p>Product not found</p>
      </div>
    );
  }

  return (
    <>
      <Navbar />
  <div className={`${styles.container} ${styles.appointmentTheme}`}>
        <div className={styles.productLayout}>
          {/* Image Gallery Column */}
          <div className={styles.imageColumn}>
            <div className={styles.mainImageContainer}>
              {getImageUrl(images[selectedImage]) ? (
                <img 
                  src={getImageUrl(images[selectedImage])} 
                  alt={product.name}
                  className={styles.mainImage}
                />
              ) : (
                <div className={styles.noImagePlaceholder}></div>
              )}
            </div>
            
            <div className={styles.thumbnailSlider}>
              {images.length > 4 && (
                <button 
                  className={styles.sliderArrowLeft}
                  onClick={() => scrollThumbs('left')}
                >
                  <FiChevronLeft />
                </button>
              )}
              
              <div className={styles.thumbnailRow}>
                {images.map((img, index) => (
                  <div 
                    key={index}
                    className={`${styles.thumbnail} ${selectedImage === index ? styles.activeThumbnail : ''}`}
                    onClick={() => setSelectedImage(index)}
                  >
                    <img src={getImageUrl(img)} alt={`Thumbnail ${index + 1}`} />
                  </div>
                ))}
              </div>
              
              {images.length > 4 && (
                <button 
                  className={styles.sliderArrowRight}
                  onClick={() => scrollThumbs('right')}
                >
                  <FiChevronRight />
                </button>
              )}
            </div>
          </div>

          {/* Product Info Column */}
          <div className={styles.detailsColumn}>
            <h1 className={styles.productTitle} style={{ textAlign: 'left', marginBottom: '1rem' }}>{product.name}</h1>
            
            <div className={styles.ratingSection}>
              <div className={styles.stars}>
                {[...Array(5)].map((_, i) => (
                  <FiStar key={i} className={styles.star} />
                ))}
              </div>
              <span className={styles.reviewCount}>12 reviews</span>
            </div>

            <div className={styles.brandSection}>
              {/* Show Store link instead of Brand. If vendorInfo available use shop name (firstName+lastName fallback). */}
              {product.vendorId ? (
                (() => {
                  const raw = product.vendorId;
                  const vid = (typeof raw === 'object') ? (raw._id || raw) : raw;
                  return (
                    <Link to={`/wedding/store/${vid}`} className={styles.storeLink}>
                      <span className={styles.storeLabel}>Visit Our Store:</span>
                      {vendorInfo ? (vendorInfo.shopName || `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim()) : 'Store'}
                    </Link>
                  );
                })()
              ) : (
                <span>Store: Unknown</span>
              )}
            </div>

            <div className={styles.priceSection}>
              <div className={styles.currentPrice}>Rs. {formatPrice(product.price)}</div>
              {product.deliveryFee && (
                <div className={styles.deliveryFee}>+ Rs. {product.deliveryFee} delivery fee</div>
              )}
            </div>

            <div className={styles.description}>
              <p>{product.description}</p>
            </div>

            <div className={styles.quantitySection}>
              <label>Quantity:</label>
              <div className={styles.quantityControls}>
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  -
                </button>
                <span>{quantity}</span>
                <button 
                  onClick={() => setQuantity(quantity + 1)}
                  disabled={quantity >= product.stock}
                >
                  +
                </button>
              </div>
            </div>

            <div className={styles.actionButtons}>
              <motion.button 
                className={styles.addToCartButton}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleAddToCart}
              >
                <FiShoppingCart /> Add to Cart
              </motion.button>
              
              <motion.button 
                className={styles.buyNowButton}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Buy Now
              </motion.button>

              <button 
                className={`${styles.wishlistButton} ${isWishlisted ? styles.wishlistActive : ''}`}
                onClick={toggleWishlist}
                aria-pressed={isWishlisted}
              >
                <FiHeart className={isWishlisted ? styles.wishlisted : ''} />
              </button>
            </div>
          </div>

          {/* Delivery Info Column */}
          <div className={styles.deliveryColumn}>
            <div className={styles.deliveryCard}>
              <h3>Delivery Information</h3>
              
              <div className={styles.deliveryAddress}>
                <span>Deliver to {product.location}</span>
                <button className={styles.changeButton}>Change</button>
              </div>
              
              <div className={styles.deliveryOption}>
                <span>Standard Delivery</span>
                <span>Estimated by {new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}</span>
                <span>Rs. {product.deliveryFee || 150}</span>
              </div>

              <div className={styles.freeShipping}>
                Free shipping on orders over Rs. 2000
              </div>

              <div className={styles.codBadge}>
                Cash on Delivery Available
              </div>
            </div>

            <div className={styles.returnCard}>
              <h3>Return Policy</h3>
              <p>14 days easy return policy</p>
              <p>Warranty: {product.warranty || 'Not specified'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Related products (same category) */}
      {relatedProducts && relatedProducts.length > 0 && (
        <div className="container" style={{ paddingTop: 30, paddingBottom: 30 }}>
          <div className={styles.apptHeader}>
            <h2 className={styles.apptSectionTitle}>More in {product?.category}</h2>
          </div>
          <div className={prodStyle.productsGrid}>
            {relatedProducts.map((item) => (
              <div key={item._id} className={`${prodStyle.productCard} ${prodStyle.hoverEffect}`}>
                <button
                  type="button"
                  className={`${prodStyle.wishlistBtn}`}
                  onClick={() => {
                    // placeholder wishlist toggling for related items
                    window.alert('Wishlist toggled (implement persistent wishlist if needed)');
                  }}
                >
                  <FiHeart />
                </button>

                <div className={prodStyle.productImageWrapper}>
                  <img
                    src={item.image || 'https://via.placeholder.com/400x300?text=No+Image'}
                    alt={item.name}
                    className={prodStyle.productImage}
                    loading="lazy"
                    onError={(e) => { e.target.onerror = null; e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Available'; }}
                  />
                  <div className={prodStyle.quickViewOverlay}>
                    <button className={prodStyle.quickViewBtn} onClick={() => handleQuickView(item)}>
                      <FaEye /> Quick View
                    </button>
                  </div>
                </div>

                <div className={prodStyle.productInfo}>
                  <h4 className={prodStyle.productTitle}>{item.name}</h4>
                  <div className={prodStyle.priceWrapper}>
                    <div className={prodStyle.priceRow}>
                      <span className={prodStyle.currentPrice}>Rs.{Math.round((Number(item.price) || 0) * 0.8)}</span>
                      <span className={prodStyle.originalPrice}>Rs.{Number(item.price) || 0}</span>
                    </div>
                    <span className={prodStyle.discountBadge}>20% OFF</span>
                  </div>
                  <div className={prodStyle.ratingWrapper}>
                    <span className={prodStyle.locationInline}><FaMapMarkerAlt className={prodStyle.locationIcon} /> {item.location || '—'}</span>
                    <span className={prodStyle.inlineDivider}></span>
                    <div className={prodStyle.starRating}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span key={i} className={i < (item.rating ? Math.floor(item.rating) : 4) ? prodStyle.filledStar : prodStyle.emptyStar}>★</span>
                      ))}
                    </div>
                    <span className={prodStyle.reviewCount}>(120)</span>
                  </div>
                  <div className={prodStyle.cartBtnContainer}>
                    <button className={prodStyle.addToCartBtn} onClick={() => handleAddToCart(item._id, 1)}>
                      <FiShoppingCart style={{ marginRight: 6 }} /> Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cart Popup Modal */}
      <PopUpAddToCart
        isOpen={showCartPopup}
        onClose={() => setShowCartPopup(false)}
        product={product}
        quantity={quantity}
        onViewCart={handleViewCart}
        onCheckout={handleCheckout}
        onContinueShopping={handleContinueShopping}
        getImageUrl={getImageUrl}
      />

      {/* Fixed cart sidebar trigger/panel on right center */}
  <AppointmentsSidebar />
  <CartSidebar />
  <RentalSidebar />
  <CustomizeSidebar />
      <Footer />
    </>
  );

  return (
    <>
  <Navbar />
      <div className={styles.container}>
        <div className={styles.productLayout}>
          {/* Image Gallery Column */}
          <div className={styles.imageColumn}>
            <div className={styles.mainImageContainer}>
              {getImageUrl(images[selectedImage]) ? (
                <img 
                  src={getImageUrl(images[selectedImage])} 
                  alt={product.name}
                  className={styles.mainImage}
                />
              ) : (
                <div className={styles.noImagePlaceholder}></div>
              )}
            </div>
            
            <div className={styles.thumbnailSlider}>
              {images.length > 4 && (
                <button 
                  className={styles.sliderArrowLeft}
                  onClick={() => scrollThumbs('left')}
                >
                  <FiChevronLeft />
                </button>
              )}
              
              <div className={styles.thumbnailRow}>
                {images.map((img, index) => (
                  <div 
                    key={index}
                    className={`${styles.thumbnail} ${selectedImage === index ? styles.activeThumbnail : ''}`}
                    onClick={() => setSelectedImage(index)}
                  >
                    <img src={getImageUrl(img)} alt={`Thumbnail ${index + 1}`} />
                  </div>
                ))}
              </div>
              
              {images.length > 4 && (
                <button 
                  className={styles.sliderArrowRight}
                  onClick={() => scrollThumbs('right')}
                >
                  <FiChevronRight />
                </button>
              )}
            </div>
          </div>

          {/* Product Info Column */}
          <div className={styles.detailsColumn}>
            <h1 className={styles.productTitle}>{product.name}</h1>
            
            <div className={styles.ratingSection}>
              <div className={styles.stars}>
                {[...Array(5)].map((_, i) => (
                  <FiStar key={i} className={styles.star} />
                ))}
              </div>
              <span className={styles.reviewCount}>12 reviews</span>
            </div>

            <div className={styles.brandSection}>
              <span>Brand: {product.brand || 'No Brand'}</span>
            </div>

            <div className={styles.priceSection}>
              <div className={styles.currentPrice}>Rs. {formatPrice(product.price)}</div>
              {product.deliveryFee && (
                <div className={styles.deliveryFee}>+ Rs. {product.deliveryFee} delivery fee</div>
              )}
            </div>

            <div className={styles.description}>
              <p>{product.description}</p>
            </div>

            <div className={styles.quantitySection}>
              <label>Quantity:</label>
              <div className={styles.quantityControls}>
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  -
                </button>
                <span>{quantity}</span>
                <button 
                  onClick={() => setQuantity(quantity + 1)}
                  disabled={quantity >= product.stock}
                >
                  +
                </button>
              </div>
            </div>

            <div className={styles.actionButtons}>
              <motion.button 
                className={styles.addToCartButton}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleAddToCart}
              >
                <FiShoppingCart /> Add to Cart
              </motion.button>
              
              <motion.button 
                className={styles.buyNowButton}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Buy Now
              </motion.button>

              <button 
                className={`${styles.wishlistButton} ${isWishlisted ? styles.wishlistActive : ''}`}
                onClick={toggleWishlist}
                aria-pressed={isWishlisted}
              >
                <FiHeart className={isWishlisted ? styles.wishlisted : ''} />
              </button>
            </div>
          </div>

          {/* Delivery Info Column */}
          <div className={styles.deliveryColumn}>
            <div className={styles.deliveryCard}>
              <h3>Delivery Information</h3>
              
              <div className={styles.deliveryAddress}>
                <span>Deliver to {product.location}</span>
                <button className={styles.changeButton}>Change</button>
              </div>
              
              <div className={styles.deliveryOption}>
                <span>Standard Delivery</span>
                <span>Estimated by {new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}</span>
                <span>Rs. {product.deliveryFee || 150}</span>
              </div>

              <div className={styles.freeShipping}>
                Free shipping on orders over Rs. 2000
              </div>

              <div className={styles.codBadge}>
                Cash on Delivery Available
              </div>
            </div>

            <div className={styles.returnCard}>
              <h3>Return Policy</h3>
              <p>14 days easy return policy</p>
              <p>Warranty: {product.warranty || 'Not specified'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Cart Popup Modal */}
      <PopUpAddToCart
        isOpen={showCartPopup}
        onClose={() => setShowCartPopup(false)}
        product={product}
        quantity={quantity}
        onViewCart={handleViewCart}
        onCheckout={handleCheckout}
        onContinueShopping={handleContinueShopping}
        getImageUrl={getImageUrl}
      />

      {/* Fixed cart sidebar trigger/panel on right center */}
      <CartSidebar />
  <Footer />
    </>
  );
};

export default ViewProductDetails;