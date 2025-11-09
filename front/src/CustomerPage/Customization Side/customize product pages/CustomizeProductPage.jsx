import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import styles from './CustomizeProductPage.module.css';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import PopUpAddToCart from '../../WeddingSide/pop up add  to cart/PopUpAddToCart';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../customize sidebar/CustomizeSidebar';
import { FaMapMarkerAlt } from 'react-icons/fa';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye, faShoppingCart, faHeart } from '@fortawesome/free-solid-svg-icons';

const CustomizeProductPage = () => {
  const { category } = useParams();
  const [customizations, setCustomizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [image, setImage] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const quantity = 1;

  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `${API_BASE}${path.startsWith('/') ? path : '/' + path}`;
  };

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    const fetchCustomizations = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_BASE}/api/customize`, { signal: controller.signal });
        if (!mounted) return;
        
        // Filter by category
        const filtered = (res.data || []).filter(item => 
          item.category && item.category.toLowerCase() === decodeURIComponent(category).toLowerCase()
        );
        setCustomizations(filtered);

        // banner image from navigation state if provided
        const passedImage = location?.state?.categoryImage;
        if (passedImage) setImage(getImageUrl(passedImage));
        else if (filtered.length) {
          const pimg = filtered[0].image || '';
          if (pimg) setImage(getImageUrl(pimg));
        }
      } catch (err) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        console.error('Failed to load customizations for category', err);
        setError('Failed to load customizations');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchCustomizations();
    return () => { mounted = false; controller.abort(); };
  }, [category, location, API_BASE]);

  // load wishlist from server if logged in
  useEffect(() => {
    const loadWishlist = async () => {
      try {
        const token = sessionStorage.getItem('token');
        if (!token) return;
        const res = await axios.get(`${API_BASE}/api/whishlist`, { headers: { Authorization: `Bearer ${token}` } });
        const saved = Array.isArray(res.data) ? res.data.map(i => String(i.itemId)) : [];
        setWishlist(saved);
      } catch (err) {
        console.warn('Could not load wishlist:', err.message || err);
      }
    };
    loadWishlist();
    const onUpdated = () => loadWishlist();
    window.addEventListener('wishlistUpdated', onUpdated);
    return () => window.removeEventListener('wishlistUpdated', onUpdated);
  }, [API_BASE]);

  const handleAddToCart = async (item) => {
    try {
      const token = sessionStorage.getItem('token');
      if (!token) { window.location.href = '/login'; return; }
      await axios.post(`${API_BASE}/api/cart/add`, { productId: item._id, quantity }, { headers: { Authorization: `Bearer ${token}` } });
      window.dispatchEvent(new Event('cart:updated'));
      setSelectedItem(item);
      setShowCartPopup(true);
      setTimeout(() => setShowCartPopup(false), 5000);
    } catch (err) {
      alert('Add to cart failed');
      console.error(err);
    }
  };

  if (loading) return <div style={{padding:40}}>Loading...</div>;
  if (error) return <div style={{padding:40}}>{error}</div>;

  const handleQuickView = (item) => {
    if (!item?._id) return;
    navigate(`/customize/view/${item._id}`);
  };

  const toggleWishlist = (id) => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
      window.dispatchEvent(new Event('wishlistUpdated'));
      return;
    }
    axios.post(`${API_BASE}/api/whishlist/toggle`, { itemId: id, itemType: 'Customize' }, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        if (res.data && res.data.action === 'added') setWishlist(prev => prev.includes(id) ? prev : [...prev, id]);
        else if (res.data && res.data.action === 'removed') setWishlist(prev => prev.filter(x => x !== id));
        window.dispatchEvent(new Event('wishlistUpdated'));
      })
      .catch(err => console.warn('Wishlist toggle failed:', err.response?.data || err.message || err));
  };

  return (
    <div>
      <Navbar />
      <section
        className={styles.heroBanner}
        style={image ? { backgroundImage: `url(${image})` } : undefined}
      >
        <div className={styles.heroOverlay}>
          <div className={styles.heroText}>
            <h1 className={styles.heroTitle}>{decodeURIComponent(category)}</h1>
            <p className={styles.heroSubtitle}>Explore customizations in {decodeURIComponent(category)}</p>
          </div>
        </div>
      </section>

      <main className={styles.main}>
        <div className={styles.containerGrid}>
          <div className={styles.productsGrid}>
          {customizations.map((item) => (
            <div key={item._id} className={`${styles.productCard} ${styles.hoverEffect}`}>
              <button
                type="button"
                className={`${styles.wishlistBtn || ''} ${wishlist.includes(item._id) ? styles.activeWishlist || '' : ''}`}
                onClick={() => toggleWishlist(item._id)}
                aria-label="Add to wishlist"
              >
                <FontAwesomeIcon icon={faHeart} />
              </button>

              <div className={styles.productImageWrapper}>
                <img src={getImageUrl(item.image)} alt={item.name} className={styles.productImage} />
                <div className={styles.quickViewOverlay || ''}>
                  <button type="button" className={styles.quickViewBtn || ''} onClick={() => handleQuickView(item)}>
                    <FontAwesomeIcon icon={faEye} /> Quick View
                  </button>
                </div>
              </div>

              <div className={styles.productInfo}>
                <h4 className={styles.productTitle}>{item.name}</h4>
                <div className={styles.priceWrapper || ''}>
                  {(() => {
                    const original = Number(item.price) || 0;
                    const discounted = Math.round(original * 0.85);
                    return (
                      <>
                        <div className={styles.priceRow || ''}>
                          <span className={`${styles.currentPrice || ''} ${String(discounted).length > 7 ? styles.longPrice || '' : ''}`}>Rs.{discounted}</span>
                          {original > 0 && (
                            <span className={`${styles.originalPrice || ''} ${String(original).length > 7 ? styles.longPrice || '' : ''}`}>Rs.{original}</span>
                          )}
                        </div>
                        <span className={styles.discountBadge || ''}>15% OFF</span>
                      </>
                    );
                  })()}
                </div>

                <div className={styles.ratingWrapper || ''}>
                  <span className={styles.locationInline || ''}><FaMapMarkerAlt className={styles.locationIcon || ''} /> {item.location || '—'}</span>
                  <span className={styles.inlineDivider || ''}></span>
                  <div className={styles.starRating || ''}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span key={i} className={i < 4 ? styles.filledStar || '' : styles.emptyStar || ''}>★</span>
                    ))}
                  </div>
                  <span className={styles.reviewCount || ''}>(120)</span>
                </div>

                <div className={styles.cartBtnContainer || ''}>
                  <button type="button" className={styles.addToCartBtn} onClick={() => handleAddToCart(item)}>
                    <FontAwesomeIcon icon={faShoppingCart} style={{ marginRight: 6 }} /> Add to Cart
                  </button>
                </div>
              </div>
            </div>
          ))}
          </div>
        </div>
      </main>

      <Footer />
      <AppointmentsSidebar />
      <CartSidebar />
      <RentalSidebar />
      <CustomizeSidebar />
      <PopUpAddToCart isOpen={showCartPopup} onClose={() => setShowCartPopup(false)} product={selectedItem || {}} quantity={quantity} getImageUrl={(p)=>p} />
    </div>
  );
};

export default CustomizeProductPage;
