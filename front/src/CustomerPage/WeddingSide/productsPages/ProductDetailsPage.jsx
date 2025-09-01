import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaMapMarkerAlt } from 'react-icons/fa';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye, faShoppingCart, faHeart } from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';
import { WeddingNavbar } from '../home/WeddingNavbar';
import WeddingFooter from '../home/WeddingFooter';
import styles from './ProductDetailsPage.module.css';
import defaultImage from '../assets/images/w7.png';
import CartSidebar from '../cart sidebar/cartSidebar';
import PopUpAddToCart from '../pop up add  to cart/PopUpAddToCart';

const renderSimpleStars = (rating) => {
  const stars = [];
  for (let i = 1; i <= 5; i++) {
    stars.push(
      <span key={i} className={i <= Math.floor(rating) ? styles.filledStar : styles.emptyStar}>★</span>
    );
  }
  return stars;
};

const ProductDetailsPage = () => {
  const { category } = useParams();
  const [products, setProducts] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [image, setImage] = useState(defaultImage);
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const quantity = 1;
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/products/category/${category}`);
        const data = await res.json();
        setProducts(data);
      } catch (err) {
        console.error('Failed to fetch products:', err);
      }
    };

    const bannerMap = {
      'Bridal Lehengas': require('../assets/images/w1.webp'),
      'Sarees': require('../assets/images/w2.webp'),
      'Groom Sherwanis': require('../assets/images/w3.webp'),
      'Bridal Jewelry': require('../assets/images/w8.png'),
      'Footwear': require('../assets/images/w7.png'),
      'Clutches & Bags': require('../assets/images/w2.webp'),
      'Wedding Gifts': require('../assets/images/w1.webp'),
      'Wedding Decor Items': require('../assets/images/w3.webp'),
      'Wedding Cakes': require('../assets/images/w7.png'),
      'Wedding Invitations': require('../assets/images/w8.png'),
    };
    setImage(bannerMap[decodeURIComponent(category)] || defaultImage);
    fetchProducts();
  }, [category]);

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

  const handleQuickView = (product) => {
    if (!product?._id) return;
  navigate(`/wedding/view-product/${product._id}`);
  };

  const handleAddToCart = async (product) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }
      await axios.post(
        'http://localhost:5000/api/cart/add',
        { productId: product._id, quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Notify cart and show popup
      window.dispatchEvent(new Event('cart:updated'));
      setSelectedProduct(product);
      setShowCartPopup(true);
      setTimeout(() => setShowCartPopup(false), 5000);
    } catch (err) {
      const msg = err?.response?.data?.error || err.message;
      alert(`Add to cart failed: ${msg}`);
      console.error('Add to cart failed:', err?.response?.data || err.message);
    }
  };

  const toggleWishlist = (id) =>
    setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div className={styles.productPage}>
  <WeddingNavbar />

<section className={styles.heroBanner}>
  <div
    className={styles.heroBackground}
    style={{ backgroundImage: `url(${image})` }}
    >
    <div className={styles.heroOverlay}>
      <h1>{decodeURIComponent(category)}</h1>
      <p>Explore our premium {decodeURIComponent(category)} products</p>
    </div>
  </div>
</section>


      <section className={styles.gigsSection}>
        <div className={styles.container}>
          <div className={styles.productsGrid}>
            {products.map(product => (
              <div key={product._id} className={styles.productCard + ' ' + styles.hoverEffect}>
                {/* Wishlist Button */}
                <button
                  type="button"
                  className={`${styles.wishlistBtn} ${wishlist.includes(product._id) ? styles.activeWishlist : ''}`}
                  onClick={() => toggleWishlist(product._id)}
                  aria-label="Add to wishlist"
                >
                  <FontAwesomeIcon icon={faHeart} />
                </button>
                <div className={styles.productImageWrapper}>
                  <img src={getImageUrl(product.image)} alt={product.name} className={styles.productImage} />
                  <div className={styles.quickViewOverlay}>
                    <button
                      type="button"
                      className={styles.quickViewBtn}
                      onClick={() => handleQuickView(product)}
                    >
                      <FontAwesomeIcon icon={faEye} /> Quick View
                    </button>
                  </div>
                </div>
                <div className={styles.productInfo}>
                  <h4 className={styles.productTitle}>{product.name}</h4>
                  <div className={styles.priceWrapper}>
                    {(() => {
                      const original = Number(product.price) || 0;
                      const discountPercent = 20;
                      const discounted = Math.round(original * (1 - discountPercent / 100));
                      return (
                        <>
                          <span className={styles.currentPrice}>Rs.{discounted}</span>
                          {original > 0 && (
                            <span className={styles.originalPrice}>Rs.{original}</span>
                          )}
                          <div className={styles.discountBadge}>{discountPercent}% OFF</div>
                        </>
                      );
                    })()}
                  </div>
                  <div className={styles.ratingWrapper}>
                    {product.location && (
                      <>
                        <span className={styles.locationInline}>
                          <FaMapMarkerAlt className={styles.locationIcon} /> {product.location}
                        </span>
                        <span className={styles.inlineDivider}></span>
                      </>
                    )}
                    <div className={styles.starRating}>{renderSimpleStars(product.rating || 4.5)}</div>
                    <span className={styles.reviewCount}>({product.ratedBy || 120})</span>
                  </div>
                  <div className={styles.cartBtnContainer}>
                    <button
                      type="button"
                      className={styles.addToCartBtn}
                      onClick={() => handleAddToCart(product)}
                    >
                      <FontAwesomeIcon icon={faShoppingCart} style={{ marginRight: 6 }} /> Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <WeddingFooter />
  {/* Fixed cart sidebar trigger/panel on right center */}
  <CartSidebar />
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

export default ProductDetailsPage;
