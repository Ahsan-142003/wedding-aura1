import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faShoppingCart } from '@fortawesome/free-solid-svg-icons';
import { FaMapMarkerAlt } from 'react-icons/fa';
import axios from 'axios';
import styles from './Gigs.module.css';
import PopUpAddToCart from '../../WeddingSide/pop up add  to cart/PopUpAddToCart';

const CustomizeGigs = () => {
  const [items, setItems] = React.useState([]);
  const [wishlist, setWishlist] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [showCartPopup, setShowCartPopup] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const quantity = 1;
  const navigate = useNavigate();

  React.useEffect(() => {
    const loadWishlist = async () => {
      try {
        const token = sessionStorage.getItem('token');
        if (!token) return;
        const res = await axios.get('http://localhost:5000/api/whishlist', { headers: { Authorization: `Bearer ${token}` } });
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
  }, []);

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

  React.useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    const fetchItems = async () => {
      try {
        // fetch customization items from backend
        const res = await axios.get('http://localhost:5000/api/customize', { signal: controller.signal });
        if (!mounted) return;
        setItems(res.data || []);
      } catch (e) {
        if (e.name === 'CanceledError' || e.name === 'AbortError') return;
        console.error('Failed to load customizations', e);
        setError('Failed to load customizations');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchItems();
    return () => { mounted = false; controller.abort(); };
  }, []);

  const handleAddToCart = async (item) => {
    try {
      const token = sessionStorage.getItem('token');
      if (!token) { window.location.href = '/login'; return; }
      
      // Use customize cart API endpoint
      await axios.post(
        'http://localhost:5000/api/customize/cart/add', 
        { 
          customizeId: item._id, 
          quantity 
        }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      window.dispatchEvent(new Event('cart:updated'));
      setSelectedItem(item);
      setShowCartPopup(true);
      setTimeout(() => setShowCartPopup(false), 5000);
    } catch (err) {
      const msg = err?.response?.data?.error || err.message;
      alert(`Add to cart failed: ${msg}`);
      console.error('Add to cart failed:', err?.response?.data || err.message);
    }
  };

  const handleQuickView = (item) => {
    if (!item?._id) return;
    navigate(`/customize-details/${item._id}`);
  };

  const toggleWishlist = (id) => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      setWishlist((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
      window.dispatchEvent(new Event('wishlistUpdated'));
      return;
    }
    axios.post('http://localhost:5000/api/whishlist/toggle', { itemId: id, itemType: 'Customization' }, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        if (res.data && res.data.action === 'added') setWishlist(prev => prev.includes(id) ? prev : [...prev, id]);
        else if (res.data && res.data.action === 'removed') setWishlist(prev => prev.filter(x => x !== id));
        window.dispatchEvent(new Event('wishlistUpdated'));
      })
      .catch(err => console.warn('Wishlist toggle failed:', err.response?.data || err.message || err));
  };

  if (loading) return <div className={styles.loading}>Loading customizations...</div>;
  if (error) return <div className={styles.error}>{error}</div>;

  return (
    <div className="container">
      <div className={styles.productsGrid}>
        {items.map((item) => (
          <div key={item._id} className={`${styles.productCard} ${styles.hoverEffect}`}>
            <button type="button" className={`${styles.wishlistBtn} ${wishlist.includes(item._id) ? styles.activeWishlist : ''}`} onClick={() => toggleWishlist(item._id)}>
              <FontAwesomeIcon icon={faHeart} />
            </button>

            <div className={styles.productImageWrapper}>
              <img src={getImageUrl(item.image)} alt={item.name} className={styles.productImage} loading="lazy" />
              <div className={styles.quickViewOverlay}>
                <Button variant="light" className={styles.quickViewBtn} onClick={() => handleQuickView(item)}>
                  <FontAwesomeIcon icon={faEye} /> Quick View
                </Button>
              </div>
            </div>

            <div className={styles.productInfo}>
              <h4 className={styles.productTitle}>{item.name}</h4>
              <div className={styles.priceWrapper}>
                {(() => {
                  const original = Number(item.price || item.basePrice) || 0;
                  const discounted = Math.round(original * 0.95);
                  return (
                    <>
                      <div className={styles.priceRow}>
                        <span className={`${styles.currentPrice} ${String(discounted).length > 7 ? styles.longPrice : ''}`}>Rs.{discounted}</span>
                        {original > 0 && (
                          <span className={`${styles.originalPrice} ${String(original).length > 7 ? styles.longPrice : ''}`}>Rs.{original}</span>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>

              <div className={styles.ratingWrapper}>
                <span className={styles.locationInline}><FaMapMarkerAlt className={styles.locationIcon} /> {item.location || '—'}</span>
                <span className={styles.inlineDivider}></span>
                <div className={styles.starRating}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className={i < 4 ? styles.filledStar : styles.emptyStar}>★</span>
                  ))}
                </div>
                <span className={styles.reviewCount}>(120)</span>
              </div>

              <div className={styles.cartBtnContainer}>
                <Button variant="primary" className={styles.addToCartBtn} onClick={() => handleAddToCart(item)}>
                  <FontAwesomeIcon icon={faShoppingCart} /> Customize Now
                </Button>
              </div>
            </div>
          </div>
        ))}

        <PopUpAddToCart
          isOpen={showCartPopup}
          onClose={() => setShowCartPopup(false)}
          product={selectedItem || {}}
          itemType={'Customization'}
          quantity={quantity}
          onViewCart={() => { window.dispatchEvent(new Event('cart:open')); setShowCartPopup(false); }}
          onCheckout={() => { setShowCartPopup(false); navigate('/checkout'); }}
          onContinueShopping={() => setShowCartPopup(false)}
          getImageUrl={getImageUrl}
        />
      </div>
    </div>
  );
};

export default CustomizeGigs;
