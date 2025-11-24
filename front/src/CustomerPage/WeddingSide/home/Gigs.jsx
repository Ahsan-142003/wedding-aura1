import React from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faShoppingCart } from '@fortawesome/free-solid-svg-icons';
import { FaMapMarkerAlt } from 'react-icons/fa';
import axios from 'axios';
import styles from './Gigs.module.css';
import PopUpAddToCart from '../pop up add  to cart/PopUpAddToCart';


// Self-contained grid of product cards for Wedding home (DB-backed)
const Gigs = ({ filters }) => {
  const [products, setProducts] = React.useState([]);
  const [filteredProducts, setFilteredProducts] = React.useState([]);
  const [wishlist, setWishlist] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [showCartPopup, setShowCartPopup] = React.useState(false);
  const [selectedProduct, setSelectedProduct] = React.useState(null);
  const quantity = 1;
  const navigate = useNavigate();
  
  // load wishlist from server if token present and keep sync
  const loadWishlist = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const res = await axios.get('http://localhost:5000/api/whishlist', { headers: { Authorization: `Bearer ${token}` } });
      const saved = Array.isArray(res.data) ? res.data.map(i => String(i.itemId)) : [];
      setWishlist(saved);
    } catch (err) {
      console.warn('Could not load wishlist:', err.message || err);
    }
  };
  
  React.useEffect(() => {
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
    const fetchProducts = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/products', { signal: controller.signal });
        if (!mounted) return;
        setProducts(res.data || []);
      } catch (e) {
        if (e.name === 'CanceledError' || e.name === 'AbortError') return;
        console.error('Failed to load products', e);
        setError('Failed to load products');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchProducts();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  // Apply filters
  React.useEffect(() => {
    if (!products || products.length === 0) {
      setFilteredProducts([]);
      return;
    }

    let filtered = [...products];

    if (filters) {
      // Category filter
      if (filters.category && filters.category.trim()) {
        filtered = filtered.filter(item => 
          item.category && item.category.toLowerCase() === filters.category.toLowerCase()
        );
      }

      // Price range
      if (filters.minPrice !== null && filters.minPrice !== '') {
        filtered = filtered.filter(item => Number(item.price) >= Number(filters.minPrice));
      }
      if (filters.maxPrice !== null && filters.maxPrice !== '') {
        filtered = filtered.filter(item => Number(item.price) <= Number(filters.maxPrice));
      }

      // Location
      if (filters.location && filters.location.trim()) {
        const locationLower = filters.location.toLowerCase();
        filtered = filtered.filter(item => 
          item.location && item.location.toLowerCase().includes(locationLower)
        );
      }

      // Rating
      if (filters.minRating && filters.minRating > 0) {
        filtered = filtered.filter(item => (item.rating || 0) >= filters.minRating);
      }

      // Sort
      switch (filters.sortBy) {
        case 'price_low':
          filtered.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
          break;
        case 'price_high':
          filtered.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
          break;
        case 'rating':
          filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
          break;
        case 'newest':
          filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
          break;
        default:
          break;
      }
    }

    setFilteredProducts(filtered);
  }, [products, filters]);

  const handleAddToCart = async (item) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }
      await axios.post(
        'http://localhost:5000/api/cart/add',
        { productId: item._id, quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Refresh cart UI globally and show popup
      window.dispatchEvent(new Event('cart:updated'));
      setSelectedProduct(item);
      setShowCartPopup(true);

      // Auto-hide after 5s
      setTimeout(() => setShowCartPopup(false), 5000);
    } catch (err) {
      const msg = err?.response?.data?.error || err.message;
      alert(`Add to cart failed: ${msg}`);
      console.error('Add to cart failed:', err?.response?.data || err.message);
    }
  };
  const handleQuickView = (item) => {
    if (!item?._id) return;
  navigate(`/wedding/view-product/${item._id}`);
  };
  const toggleWishlist = (id) => {
    const token = localStorage.getItem('token');
    if (!token) {
      setWishlist((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
      window.dispatchEvent(new Event('wishlistUpdated'));
      return;
    }
    
  
    axios.post('http://localhost:5000/api/whishlist/toggle', { itemId: id, itemType: 'Product' }, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        if (res.data && res.data.action === 'added') setWishlist(prev => prev.includes(id) ? prev : [...prev, id]);
        else if (res.data && res.data.action === 'removed') setWishlist(prev => prev.filter(x => x !== id));
        window.dispatchEvent(new Event('wishlistUpdated'));
      })
      .catch(err => console.warn('Wishlist toggle failed:', err.response?.data || err.message || err));
  };

  if (loading) return <div className={styles.loading}>Loading...</div>;
  if (error) return <div className={styles.error}>{error}</div>;

  return (
  <div className={styles.productsGrid}>
      {filteredProducts.length === 0 ? (
        <div className={styles.noResults}>No products found matching your filters</div>
      ) : (
        filteredProducts.map((item) => (
        <div key={item._id} className={`${styles.productCard} ${styles.hoverEffect}`}>
          {/* Wishlist Button */}
          <button
            type="button"
            className={`${styles.wishlistBtn} ${wishlist.includes(item._id) ? styles.activeWishlist : ''}`}
            onClick={() => toggleWishlist(item._id)}
          >
            <FontAwesomeIcon icon={faHeart} />
          </button>

          {/* Product Image */}
          <div className={styles.productImageWrapper}>
            <img
              src={getImageUrl(item.image)}
              alt={item.name}
              className={styles.productImage}
              loading="lazy"
            />
            {/* Quick View Overlay */}
            <div className={styles.quickViewOverlay}>
              <Button
                variant="light"
                className={styles.quickViewBtn}
                onClick={() => handleQuickView(item)}
              >
                <FontAwesomeIcon icon={faEye} /> Quick View
              </Button>
            </div>
          </div>

          {/* Product Info */}
          <div className={styles.productInfo}>
            <h4 className={styles.productTitle}>{item.name}</h4>

            {/* Price Section (price row + badge on new line for consistent layout) */}
            <div className={styles.priceWrapper}>
              {(() => {
                  const original = Number(item.price) || 0;
                  const isOnSale = !!item.isOnSale;
                  const salePercent = Number(item.salePercentage) || 0;
                  const discounted = (isOnSale && salePercent > 0) ? Math.round(original * (1 - salePercent / 100)) : original;
                  return (
                    <>
                      <div className={styles.priceRow}>
                        <span className={`${styles.currentPrice} ${String(discounted).length > 7 ? styles.longPrice : ''}`}>Rs.{discounted}</span>
                        {original > 0 && discounted < original && (
                          <span className={`${styles.originalPrice} ${String(original).length > 7 ? styles.longPrice : ''}`}>Rs.{original}</span>
                        )}
                      </div>
                      {isOnSale && salePercent > 0 && (
                        <span className={styles.discountBadge}>{salePercent}% OFF</span>
                      )}
                    </>
                  );
                })()}
            </div>

            {/* Location + Rating (styled like reference) */}
            <div className={styles.ratingWrapper}>
              <span className={styles.locationInline}>
                <FaMapMarkerAlt className={styles.locationIcon} /> {item.location || '—'}
              </span>
              <span className={styles.inlineDivider}></span>
              <div className={styles.starRating}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className={i < 4 ? styles.filledStar : styles.emptyStar}>★</span>
                ))}
              </div>
              <span className={styles.reviewCount}>(120)</span>
            </div>

            {/* Add to Cart Button */}
            <div className={styles.cartBtnContainer}>
              <Button
                variant="primary"
                className={styles.addToCartBtn}
                onClick={() => handleAddToCart(item)}
              >
                <FontAwesomeIcon icon={faShoppingCart} /> Add to Cart
              </Button>
            </div>
          </div>
        </div>
      ))
      )}

      {/* Cart Popup Modal */}
      <PopUpAddToCart
        isOpen={showCartPopup}
        onClose={() => setShowCartPopup(false)}
        product={selectedProduct || {}}
        quantity={quantity}
        onViewCart={() => {
          window.dispatchEvent(new Event('cart:open'));
          setShowCartPopup(false);
        }}
        onCheckout={() => {
          setShowCartPopup(false);
          navigate('/checkout');
        }}
        onContinueShopping={() => setShowCartPopup(false)}
        getImageUrl={getImageUrl}
      />
      </div>
  );
};

export default Gigs;
