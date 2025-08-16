import React from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faShoppingCart } from '@fortawesome/free-solid-svg-icons';
import { FaMapMarkerAlt } from 'react-icons/fa';
import styles from './Gigs.module.css';

// Self-contained grid of product cards for Wedding home (DB-backed)
const Gigs = () => {
  const [products, setProducts] = React.useState([]);
  const [wishlist, setWishlist] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const navigate = useNavigate();

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

  React.useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/products');
        setProducts(res.data || []);
      } catch (e) {
        console.error('Failed to load products', e);
        setError('Failed to load products');
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const handleAddToCart = (item) => console.log('Added to cart:', item);
  const handleQuickView = (item) => {
    if (!item?._id) return;
  navigate(`/wedding/view-product/${item._id}`);
  };
  const toggleWishlist = (id) => setWishlist((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  if (loading) return <div className={styles.loading}>Loading...</div>;
  if (error) return <div className={styles.error}>{error}</div>;

  return (
    <div className={styles.productsGrid}>
      {products.map((item) => (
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

            {/* Price Section with 20% OFF */}
            <div className={styles.priceWrapper}>
              {(() => {
                const original = Number(item.price) || 0;
                const discounted = Math.round(original * 0.8);
                return (
                  <>
                    <span className={styles.currentPrice}>Rs.{discounted}</span>
                    {original > 0 && (
                      <span className={styles.originalPrice}>Rs.{original}</span>
                    )}
                    <span className={styles.discountBadge}>20% OFF</span>
                  </>
                );
              })()}
            </div>

            {/* Location + Rating */}
            <div className={styles.ratingWrapper}>
              <span className={styles.locationInline}>
                <FaMapMarkerAlt className={styles.locationIcon} /> {item.location || '—'}
              </span>
              <span className={styles.inlineDivider}></span>
              <div className={styles.starRating}>
                {[...Array(5)].map((_, i) => (
                  <span key={i} className={styles.emptyStar}>★</span>
                ))}
              </div>
              <span className={styles.reviewCount}>(0)</span>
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
      ))}
    </div>
  );
};

export default Gigs;