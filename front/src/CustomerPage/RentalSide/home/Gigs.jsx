import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faShoppingCart } from '@fortawesome/free-solid-svg-icons';
import { FaMapMarkerAlt } from 'react-icons/fa';
import axios from 'axios';
import styles from './Gigs.module.css';
import PopUpAddToCart from '../../WeddingSide/pop up add  to cart/PopUpAddToCart';

const Gigs = ({ filters }) => {
  const [rentals, setRentals] = React.useState([]);
  const [filteredRentals, setFilteredRentals] = React.useState([]);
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
    const fetchRentals = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/rentals', { signal: controller.signal });
        if (!mounted) return;
        setRentals(res.data || []);
      } catch (e) {
        if (e.name === 'CanceledError' || e.name === 'AbortError') return;
        console.error('Failed to load rentals', e);
        setError('Failed to load rentals');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchRentals();
    return () => { mounted = false; controller.abort(); };
  }, []);

  // Apply filters to rental data
  React.useEffect(() => {
    if (!rentals || rentals.length === 0) {
      setFilteredRentals([]);
      return;
    }

    let filtered = [...rentals];

    // Apply filters
    if (filters) {
      // Category filter
      if (filters.category && filters.category.trim()) {
        filtered = filtered.filter(rental => 
          rental.category && rental.category.toLowerCase() === filters.category.toLowerCase()
        );
      }

      // Price range filter
      if (filters.minPrice !== null && filters.minPrice !== '') {
        filtered = filtered.filter(rental => 
          Number(rental.price) >= Number(filters.minPrice)
        );
      }
      if (filters.maxPrice !== null && filters.maxPrice !== '') {
        filtered = filtered.filter(rental => 
          Number(rental.price) <= Number(filters.maxPrice)
        );
      }

      // Location filter
      if (filters.location && filters.location.trim()) {
        const locationLower = filters.location.toLowerCase();
        filtered = filtered.filter(rental => 
          rental.location && rental.location.toLowerCase().includes(locationLower)
        );
      }

      // Rating filter
      if (filters.minRating && filters.minRating > 0) {
        filtered = filtered.filter(rental => 
          (rental.rating || 0) >= filters.minRating
        );
      }

      // Sort
      if (filters.sortBy) {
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
            // relevance - keep original order
            break;
        }
      }
    }

    setFilteredRentals(filtered);
  }, [rentals, filters]);

  const handleAddToCart = async (item) => {
    try {
  const token = localStorage.getItem('token');
      if (!token) { window.location.href = '/login'; return; }
      await axios.post('http://localhost:5000/api/cart/add', { productId: item._id, quantity }, { headers: { Authorization: `Bearer ${token}` } });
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
    navigate(`/rental/view-product/${item._id}`);
  };

  const toggleWishlist = (id) => {
  const token = localStorage.getItem('token');
    if (!token) {
      setWishlist((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
      window.dispatchEvent(new Event('wishlistUpdated'));
      return;
    }
    axios.post('http://localhost:5000/api/whishlist/toggle', { itemId: id, itemType: 'Rental' }, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        if (res.data && res.data.action === 'added') setWishlist(prev => prev.includes(id) ? prev : [...prev, id]);
        else if (res.data && res.data.action === 'removed') setWishlist(prev => prev.filter(x => x !== id));
        window.dispatchEvent(new Event('wishlistUpdated'));
      })
      .catch(err => console.warn('Wishlist toggle failed:', err.response?.data || err.message || err));
  };

  if (loading) return <div className={styles.loading}>Loading rentals...</div>;
  if (error) return <div className={styles.error}>{error}</div>;

  return (
    <div className={styles.productsGrid}>
        {filteredRentals.length === 0 ? (
          <div className={styles.noResults}>
            <p>No rentals found matching your filters</p>
          </div>
        ) : (
          filteredRentals.map((item) => (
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
                {item.isOnSale && item.salePercentage > 0 ? (
                  <>
                    <span style={{textDecoration: 'line-through', color: '#999', marginRight: '8px'}}>
                      Rs.{Number(item.price) || 0}
                    </span>
                    <span className={styles.currentPrice} style={{color: '#e63946', fontWeight: 'bold'}}>
                      Rs.{Math.round(Number(item.price) - (Number(item.price) * item.salePercentage / 100))}
                    </span>
                    <span style={{marginLeft: '8px', background: '#e63946', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '0.85rem'}}>
                      {item.salePercentage}% OFF
                    </span>
                  </>
                ) : (
                  <span className={styles.currentPrice}>Rs.{Number(item.price) || 0}</span>
                )}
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
                  <FontAwesomeIcon icon={faShoppingCart} /> Book Now
                </Button>
              </div>
            </div>
          </div>
        ))
        )}

        <PopUpAddToCart
          isOpen={showCartPopup}
          onClose={() => setShowCartPopup(false)}
          product={selectedItem || {}}
          itemType={'Rental'}
          quantity={quantity}
          onViewCart={() => { window.dispatchEvent(new Event('cart:open')); setShowCartPopup(false); }}
          onCheckout={() => { setShowCartPopup(false); navigate('/checkout'); }}
          onContinueShopping={() => setShowCartPopup(false)}
          getImageUrl={getImageUrl}
        />
      </div>
  );
};

export default Gigs;
