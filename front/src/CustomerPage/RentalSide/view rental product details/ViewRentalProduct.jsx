import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { FiHeart, FiShoppingCart, FiStar, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { FaEye, FaMapMarkerAlt, FaCalendarAlt } from 'react-icons/fa';
import { motion } from 'framer-motion';
import styles from './ViewRentalProduct.module.css';
import prodStyle from '../../WeddingSide/home/Gigs.module.css';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import PopUpAddToCart from '../../WeddingSide/pop up add  to cart/PopUpAddToCart';

const ViewRentalProduct = () => {
  const { id } = useParams();
  const [rental, setRental] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [vendorInfo, setVendorInfo] = useState(null);
  const [thumbOffset, setThumbOffset] = useState(0);
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [relatedRentals, setRelatedRentals] = useState([]);
  const isLoggedIn = Boolean(localStorage.getItem('token'));
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRental = async () => {
      try {
        const response = await axios.get(`http://localhost:5000/api/rentals/${id}`);
        setRental(response.data);
      } catch (err) {
        console.error('Error fetching rental:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRental();
  }, [id]);

  // Fetch vendor summary when rental loads
  useEffect(() => {
    if (!rental?.vendorId) return;
    let mounted = true;
    const fetchVendor = async () => {
      try {
        const raw = rental.vendorId;
        const vendorId = (typeof raw === 'object') ? (raw._id || raw) : raw;
        let vendorBasic = null;
        try {
          const res = await axios.get(`http://localhost:5000/api/vendor/${vendorId}`);
          vendorBasic = res.data && res.data.vendor ? res.data.vendor : res.data;
        } catch (err) {
          if (err.response && err.response.status === 404) {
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
          throw err;
        }
        if (!mounted) return;
        if (vendorBasic) {
          if (vendorBasic?.email) {
            try {
              const dRes = await axios.get(`http://localhost:5000/api/vendor/details/${encodeURIComponent(vendorBasic.email)}`);
              const details = dRes.data && dRes.data.vendor ? dRes.data.vendor : dRes.data;
              if (!mounted) return;
              setVendorInfo(details || vendorBasic);
              return;
            } catch (err) {
              if (!mounted) return;
              setVendorInfo(vendorBasic);
              return;
            }
          }
          setVendorInfo(vendorBasic);
        }
      } catch (err) {
        console.error('Failed to fetch vendor info for rental:', err?.response?.status, err?.message || err);
      }
    };
    fetchVendor();
    return () => { mounted = false; };
  }, [rental]);

  // Fetch related rentals once main rental is loaded
  useEffect(() => {
    if (!rental) return;
    let mounted = true;
    const controller = new AbortController();
    const fetchRelated = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/rentals', { signal: controller.signal });
        const data = await res.json();
        if (!mounted) return;
        let related = (Array.isArray(data) ? data : [])
          .filter(p => p.category === rental.category && p._id !== rental._id)
          .map(p => {
            if (p.image) p.image = getImageUrl(p.image);
            if (p.gallery && Array.isArray(p.gallery)) p.gallery = p.gallery.map(img => getImageUrl(img));
            return p;
          });

        for (let i = related.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [related[i], related[j]] = [related[j], related[i]];
        }

        setRelatedRentals(related);
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error('Failed to fetch related rentals:', err);
      }
    };

    fetchRelated();
    return () => { mounted = false; controller.abort(); };
  }, [rental]);

  const handleQuickView = (item) => {
    if (!item?._id) return;
    navigate(`/rental/view-product/${item._id}`);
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
    const cover = rental?.image ? [rental.image] : [];
    const gallery = Array.isArray(rental?.gallery) ? rental.gallery : [];
    return [...cover, ...gallery];
  }, [rental]);

  const handleAddToCart = async (productId = id, qty = quantity) => {
    try {
      const looksLikeEvent = (obj) => {
        if (!obj || typeof obj !== 'object') return false;
        if (typeof obj.preventDefault === 'function') return true;
        if (obj.nativeEvent) return true;
        if (obj.currentTarget || obj.target) return true;
        return false;
      };

      if (looksLikeEvent(productId)) {
        productId = id;
        qty = quantity;
      }

      const token = localStorage.getItem('token');
      if (!token) { window.location.href = '/login'; return; }

      const res = await axios.post('http://localhost:5000/api/cart/add', { productId: productId, quantity: qty }, { headers: { Authorization: `Bearer ${token}` } });
      window.dispatchEvent(new Event('cart:updated'));
      setShowCartPopup(true);
      setTimeout(() => setShowCartPopup(false), 5000);
    } catch (err) {
      const msg = err?.response?.data?.error || err.message;
      alert(`Add to cart failed: ${msg}`);
      console.error('Add to cart failed:', err?.response?.data || err.message);
    }
  };

  const toggleWishlist = () => setIsWishlisted(v => !v);

  const scrollThumbs = (direction) => {
    const container = document.querySelector(`.${styles.thumbnailRow}`);
    if (!container) return;
    const scrollAmount = 100;
    if (direction === 'left') container.scrollLeft -= scrollAmount;
    else container.scrollLeft += scrollAmount;
  };

  const handleViewCart = () => { window.dispatchEvent(new Event('cart:open')); setShowCartPopup(false); };
  const handleCheckout = () => { window.location.href = '/checkout'; };
  const handleContinueShopping = () => { setShowCartPopup(false); };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p>Loading rental details...</p>
      </div>
    );
  }

  if (!rental) {
    return (
      <div className={styles.errorContainer}>
        <p>Rental not found</p>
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
                <img src={getImageUrl(images[selectedImage])} alt={rental.name} className={styles.mainImage} />
              ) : (
                <div className={styles.noImagePlaceholder}></div>
              )}
            </div>

            <div className={styles.thumbnailSlider}>
              {images.length > 4 && (
                <button className={styles.sliderArrowLeft} onClick={() => scrollThumbs('left')}><FiChevronLeft /></button>
              )}

              <div className={styles.thumbnailRow}>
                {images.map((img, index) => (
                  <div key={index} className={`${styles.thumbnail} ${selectedImage === index ? styles.activeThumbnail : ''}`} onClick={() => setSelectedImage(index)}>
                    <img src={getImageUrl(img)} alt={`Thumbnail ${index + 1}`} />
                  </div>
                ))}
              </div>

              {images.length > 4 && (
                <button className={styles.sliderArrowRight} onClick={() => scrollThumbs('right')}><FiChevronRight /></button>
              )}
            </div>
          </div>

          {/* Details Column */}
          <div className={styles.detailsColumn}>
            <h1 className={styles.productTitle} style={{ textAlign: 'left', marginBottom: '1rem' }}>{rental.name}</h1>

            <div className={styles.ratingSection}>
              <div className={styles.stars}>{[...Array(5)].map((_, i) => (<FiStar key={i} className={styles.star} />))}</div>
              <span className={styles.reviewCount}>12 reviews</span>
            </div>

            <div className={styles.brandSection}>
              {rental.vendorId ? (
                (() => {
                  const raw = rental.vendorId;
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
              <div className={styles.currentPrice}>Rs. {rental.price?.toLocaleString()}</div>
              {rental.deliveryFee && (<div className={styles.deliveryFee}>+ Rs. {rental.deliveryFee} delivery fee</div>)}
            </div>

            <div className={styles.description}><p>{rental.description}</p></div>

            <div className={styles.quantitySection}>
              <label>Quantity:</label>
              <div className={styles.quantityControls}>
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} disabled={quantity <= 1}>-</button>
                <span>{quantity}</span>
                <button onClick={() => setQuantity(quantity + 1)} disabled={quantity >= rental.stock}>+</button>
              </div>
            </div>

            <div className={styles.actionButtons}>
              <motion.button className={styles.addToCartButton} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleAddToCart}><FiShoppingCart /> Add to Cart</motion.button>
              <motion.button className={styles.buyNowButton} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>Rent Now</motion.button>
              <button className={`${styles.wishlistButton} ${isWishlisted ? styles.wishlistActive : ''}`} onClick={toggleWishlist} aria-pressed={isWishlisted}><FiHeart className={isWishlisted ? styles.wishlisted : ''} /></button>
            </div>
          </div>

          {/* Delivery/Rental Info Column */}
          <div className={styles.deliveryColumn}>
            <div className={styles.deliveryCard}>
              <h3>Rental Information</h3>

              <div className={styles.deliveryAddress}>
                <span>Available from {rental.availableFrom ? new Date(rental.availableFrom).toLocaleDateString() : '—'}</span>
              </div>

              <div className={styles.deliveryOption}>
                <span>Contact vendor for pickup/delivery options</span>
              </div>

              <div className={styles.freeShipping}>Contact vendor for pickup/delivery options</div>
            </div>

            <div className={styles.returnCard}>
              <h3>Return Policy</h3>
              <p>Check vendor policy for rentals</p>
            </div>
          </div>
        </div>
      </div>

      {/* Related rentals (same category) */}
      {relatedRentals && relatedRentals.length > 0 && (
        <div className="container" style={{ paddingTop: 30, paddingBottom: 30 }}>
          <div className={styles.apptHeader}><h2 className={styles.apptSectionTitle}>More in {rental?.category} Products</h2></div>
          <div className={prodStyle.productsGrid}>
            {relatedRentals.map((item) => (
              <div key={item._id} className={`${prodStyle.productCard} ${prodStyle.hoverEffect}`}>
                <button type="button" className={`${prodStyle.wishlistBtn}`} onClick={() => window.alert('Wishlist toggled')}><FiHeart /></button>

                <div className={prodStyle.productImageWrapper}>
                  <img src={item.image || 'https://via.placeholder.com/400x300?text=No+Image'} alt={item.name} className={prodStyle.productImage} loading="lazy" onError={(e) => { e.target.onerror = null; e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Available'; }} />
                  <div className={prodStyle.quickViewOverlay}><button className={prodStyle.quickViewBtn} onClick={() => handleQuickView(item)}><FaEye /> Quick View</button></div>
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
                    <div className={prodStyle.starRating}>{Array.from({ length: 5 }).map((_, i) => (<span key={i} className={i < (item.rating ? Math.floor(item.rating) : 4) ? prodStyle.filledStar : prodStyle.emptyStar}>★</span>))}</div>
                    <span className={prodStyle.reviewCount}>(120)</span>
                  </div>
                  <div className={prodStyle.cartBtnContainer}><button className={prodStyle.addToCartBtn} onClick={() => handleAddToCart(item._id, 1)}><FiShoppingCart style={{ marginRight: 6 }} /> Book Now</button></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

  <PopUpAddToCart isOpen={showCartPopup} onClose={() => setShowCartPopup(false)} product={rental} itemType={'Rental'} quantity={quantity} onViewCart={handleViewCart} onCheckout={handleCheckout} onContinueShopping={handleContinueShopping} getImageUrl={getImageUrl} />

      <AppointmentsSidebar />
      <CartSidebar />
      <Footer />
    </>
  );
};

export default ViewRentalProduct;
