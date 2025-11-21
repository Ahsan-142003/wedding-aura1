import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faShoppingCart } from '@fortawesome/free-solid-svg-icons';
import { FaMapMarkerAlt } from 'react-icons/fa';
import axios from 'axios';
import styles from './Gigs.module.css';

const CustomizeGigs = ({ filters }) => {
  const [items, setItems] = React.useState([]);
  const [filteredItems, setFilteredItems] = React.useState([]);
  const [wishlist, setWishlist] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  // Removed cart popup and quantity state; Customize Now will navigate to details
  const navigate = useNavigate();

  React.useEffect(() => {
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

  // Apply filters to customization items
  React.useEffect(() => {
    if (!items || items.length === 0) {
      setFilteredItems([]);
      return;
    }

    let filtered = [...items];

    // Apply filters
    if (filters) {
      // Category filter
      if (filters.category && filters.category.trim()) {
        filtered = filtered.filter(item => 
          item.category && item.category.toLowerCase() === filters.category.toLowerCase()
        );
      }

      // Price range filter
      const getPrice = (item) => Number(item.price || item.basePrice) || 0;
      if (filters.minPrice !== null && filters.minPrice !== '') {
        filtered = filtered.filter(item => 
          getPrice(item) >= Number(filters.minPrice)
        );
      }
      if (filters.maxPrice !== null && filters.maxPrice !== '') {
        filtered = filtered.filter(item => 
          getPrice(item) <= Number(filters.maxPrice)
        );
      }

      // Location filter
      if (filters.location && filters.location.trim()) {
        const locationLower = filters.location.toLowerCase();
        filtered = filtered.filter(item => 
          item.location && item.location.toLowerCase().includes(locationLower)
        );
      }

      // Rating filter
      if (filters.minRating && filters.minRating > 0) {
        filtered = filtered.filter(item => 
          (item.rating || 0) >= filters.minRating
        );
      }

      // Sort
      if (filters.sortBy) {
        switch (filters.sortBy) {
          case 'price_low':
            filtered.sort((a, b) => getPrice(a) - getPrice(b));
            break;
          case 'price_high':
            filtered.sort((a, b) => getPrice(b) - getPrice(a));
            break;
          case 'rating':
            filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
            break;
          case 'newest':
            filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
            break;
          default:
            // relevance - keep original order
            break;
        }
      }
    }

    setFilteredItems(filtered);
  }, [items, filters]);

  // Removed legacy add-to-cart logic; direct navigation only

  const handleQuickView = (item) => {
    if (!item?._id) return;
    navigate(`/customize-details/${item._id}`);
  };

  const toggleWishlist = (id) => {
  const token = localStorage.getItem('token');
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
    <div className={styles.productsGrid}>
        {filteredItems.length === 0 ? (
          <div className={styles.noResults}>
            <p>No customizations found matching your filters</p>
          </div>
        ) : (
          filteredItems.map((item) => (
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
                <Button variant="primary" className={styles.addToCartBtn} onClick={() => handleQuickView(item)}>
                  <FontAwesomeIcon icon={faShoppingCart} /> Customize Now
                </Button>
              </div>
            </div>
          </div>
        ))
        )}

      </div>
  );
};

export default CustomizeGigs;
