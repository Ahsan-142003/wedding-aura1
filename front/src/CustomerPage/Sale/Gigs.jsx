import React from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faShoppingCart } from '@fortawesome/free-solid-svg-icons';
import { FaMapMarkerAlt } from 'react-icons/fa';
import axios from 'axios';
import styles from './Gigs.module.css';
import PopUpAddToCart from '../WeddingSide/pop up add  to cart/PopUpAddToCart';


// Self-contained grid of product cards for Wedding home (DB-backed)
const Gigs = ({ filters }) => {
  const [allItems, setAllItems] = React.useState([]);
  const [filteredItems, setFilteredItems] = React.useState([]);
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
    const fetchAllSaleItems = async () => {
      try {
        // Fetch all 4 categories with fallback
        const requests = [
          axios.get('http://localhost:5000/api/products', { signal: controller.signal }).catch(() => ({ data: [] })),
          axios.get('http://localhost:5000/api/services', { signal: controller.signal }).catch(() => ({ data: [] })),
          axios.get('http://localhost:5000/api/rentals', { signal: controller.signal }).catch(() => ({ data: [] })),
          axios.get('http://localhost:5000/api/customize', { signal: controller.signal }).catch(() => ({ data: [] }))
        ];
        
        const [productsRes, servicesRes, rentalsRes, customizeRes] = await Promise.all(requests);
        
        if (!mounted) return;
        
        // Combine all items with type identification and filter for sale items only
        const allItemsArray = [
          ...(productsRes.data || []).map(item => ({ ...item, _type: 'product' })),
          ...(servicesRes.data || []).map(item => ({ ...item, _type: 'service' })),
          ...(rentalsRes.data || []).map(item => ({ ...item, _type: 'rental' })),
          ...(customizeRes.data || []).map(item => ({ ...item, _type: 'customize' }))
        ];
        
        // Filter to show only items on sale
        const saleItems = allItemsArray.filter(item => 
          item.isOnSale === true || 
          item.salePercentage > 0 || 
          (item.originalPrice && item.price < item.originalPrice)
        );
        
        console.log('Total items:', allItemsArray.length, 'Sale items:', saleItems.length);
        setAllItems(saleItems);
      } catch (e) {
        if (e.name === 'CanceledError' || e.name === 'AbortError') return;
        console.error('Failed to load items', e);
        setError('Failed to load items');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchAllSaleItems();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  // Apply filters
  React.useEffect(() => {
    if (!allItems || allItems.length === 0) {
      setFilteredItems([]);
      return;
    }

    let filtered = [...allItems];

    if (filters) {
      // Type filter
      if (filters.types && filters.types.length > 0) {
        filtered = filtered.filter(item => filters.types.includes(item._type));
      }

      // Category filter
      if (filters.category && filters.category.trim()) {
        filtered = filtered.filter(item => 
          item.category && item.category.toLowerCase() === filters.category.toLowerCase()
        );
      }

      // Price range
      if (filters.minPrice !== null && filters.minPrice !== '') {
        filtered = filtered.filter(item => Number(item.price || item.basePrice) >= Number(filters.minPrice));
      }
      if (filters.maxPrice !== null && filters.maxPrice !== '') {
        filtered = filtered.filter(item => Number(item.price || item.basePrice) <= Number(filters.maxPrice));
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
          filtered.sort((a, b) => (Number(a.price || a.basePrice) || 0) - (Number(b.price || b.basePrice) || 0));
          break;
        case 'price_high':
          filtered.sort((a, b) => (Number(b.price || b.basePrice) || 0) - (Number(a.price || a.basePrice) || 0));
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

    setFilteredItems(filtered);
  }, [allItems, filters]);

  const handleAddToCart = async (item) => {
    // Only products can be added to cart
    if (item._type !== 'product') {
      return;
    }
    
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
    
    switch (item._type) {
      case 'product':
        navigate(`/wedding/view-product/${item._id}`);
        break;
      case 'service':
        navigate(`/appointment/${item._id}`, { state: { gig: item } });
        break;
      case 'rental':
        navigate(`/rental/view-product/${item._id}`);
        break;
      case 'customize':
        navigate(`/customize-details/${item._id}`);
        break;
      default:
        navigate(`/wedding/view-product/${item._id}`);
    }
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
      {filteredItems.length === 0 ? (
        <div className={styles.noResults}>No sale items found matching your filters</div>
      ) : (
        filteredItems.map((item) => (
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
                  const original = Number(item.originalPrice || item.price || item.basePrice) || 0;
                  const current = Number(item.price || item.salePrice || item.basePrice) || 0;
                  const isOnSale = !!item.isOnSale || item.salePercentage > 0 || (item.originalPrice && current < original);
                  const salePercent = Number(item.salePercentage) || (original > current ? Math.round((1 - current/original) * 100) : 0);
                  return (
                    <>
                      <div className={styles.priceRow}>
                        <span className={`${styles.currentPrice} ${String(current).length > 7 ? styles.longPrice : ''}`}>Rs.{Math.floor(current)}</span>
                        {isOnSale && original > current && (
                          <span className={`${styles.originalPrice} ${String(original).length > 7 ? styles.longPrice : ''}`}>Rs.{Math.floor(original)}</span>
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

            {/* Action Button based on item type */}
            <div className={styles.cartBtnContainer}>
              {item._type === 'product' ? (
                <Button
                  variant="primary"
                  className={styles.addToCartBtn}
                  onClick={() => handleAddToCart(item)}
                >
                  <FontAwesomeIcon icon={faShoppingCart} /> Add to Cart
                </Button>
              ) : item._type === 'service' ? (
                <Button
                  variant="success"
                  className={styles.addToCartBtn}
                  onClick={() => navigate(`/appointment/${item._id}`, { state: { gig: item } })}
                >
                  <i className="fas fa-calendar-check"></i> Book Appointment
                </Button>
              ) : item._type === 'rental' ? (
                <Button
                  variant="warning"
                  className={styles.addToCartBtn}
                  onClick={() => navigate(`/rental/view-product/${item._id}`)}
                >
                  <i className="fas fa-briefcase"></i> Rent Now
                </Button>
              ) : item._type === 'customize' ? (
                <Button
                  variant="info"
                  className={styles.addToCartBtn}
                  onClick={() => navigate(`/customize-details/${item._id}`)}
                >
                  <i className="fas fa-paint-brush"></i> Customize Now
                </Button>
              ) : null}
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
