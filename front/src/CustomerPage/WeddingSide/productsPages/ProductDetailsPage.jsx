import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { FaMapMarkerAlt } from 'react-icons/fa';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye, faShoppingCart, faHeart } from '@fortawesome/free-solid-svg-icons';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import styles from './ProductDetailsPage.module.css';
// default image removed — leave banner empty when no image available

import CartSidebar from '../cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import PopUpAddToCart from '../pop up add  to cart/PopUpAddToCart';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';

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
  const [image, setImage] = useState('');
  const location = useLocation();
  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const quantity = 1;
  const navigate = useNavigate();

  // helper to normalize backend-relative paths into absolute URLs
  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `${API_BASE}${path.startsWith('/') ? path : '/' + path}`;
  };

  useEffect(() => {
    // Pehle check karo ki navigation state se image mil rahi hai ya nahi
    const passedImage = location?.state?.categoryImage;
    const passedCategoryName = location?.state?.categoryName;
    
  console.log('Navigation State:', location.state);
  console.log('Passed Image:', passedImage);
  console.log('Passed Category Name:', passedCategoryName);

    if (passedImage) {
      // Agar navigation state se image milti hai to wahi use karo
      setImage(getImageUrl(passedImage));
      console.log('Using image from navigation state:', passedImage);
    }

    // Fetch products for the category
    const controller = new AbortController();
    let mounted = true;

    const fetchProducts = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/products/category/${encodeURIComponent(category)}`, { signal: controller.signal });
        if (!mounted) return [];
        const data = await res.json();
        if (mounted) setProducts(data || []);
        return data || [];
      } catch (err) {
        if (err.name === 'AbortError') return [];
        console.error('Failed to fetch products:', err);
        return [];
      }
    };

    const pickBanner = async (fetchedProducts) => {
      // 1) Pehle navigation state check karo (already upar handle ho gaya)
      // 2) Agar navigation state mein image nahi hai, tabhi fallback methods use karo
      
      if (!passedImage) {
        try {
          const base = API_BASE;
          const endpoint = `${base}/api/category/public/product-categories-with-count`;
          const res = await fetch(endpoint);
          const cats = await res.json();

          const catNameRaw = decodeURIComponent(category || '');
          const catName = (catNameRaw || '').toString().trim();

          const normalize = s => (s || '').toString().replace(/[^a-z0-9]/gi, '').toLowerCase();
          const catNorm = normalize(catName);

          let found = null;
          found = (cats || []).find(c => (c.name || '').toString().trim().toLowerCase() === catName.toLowerCase());
          if (!found) found = (cats || []).find(c => (c.subtitle || '').toString().trim().toLowerCase() === catName.toLowerCase());
          if (!found) found = (cats || []).find(c => normalize(c.name) === catNorm || normalize(c.subtitle) === catNorm);
          if (!found) found = (cats || []).find(c => (c.name || '').toString().toLowerCase().includes(catName.toLowerCase()));
          
          if (found) {
            const imgPath = found.imageUrl || found.image || '';
            if (imgPath) {
              const resolved = imgPath.startsWith('http') ? imgPath : getImageUrl(imgPath);
              setImage(resolved);
              console.log('Using image from category lookup:', resolved);
              return;
            }
          }

          // 3) fallback: use first product image
          if (fetchedProducts && fetchedProducts.length) {
            const pimg = fetchedProducts[0].image || fetchedProducts[0].imageUrl || '';
            if (pimg) {
              setImage(getImageUrl(pimg));
              console.log('Using image from first product:', pimg);
              return;
            }
          }

          // 4) no fallback image — leave banner empty
          setImage('');
          console.log('No category image found, leaving banner empty');
        } catch (err) {
          console.warn('Could not resolve category image from backend');
          setImage('');
        }
      }
    };

    (async () => {
      const prods = await fetchProducts();
      if (mounted) await pickBanner(prods);
    })();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [category, location.state]); // location.state ko dependency mein add karo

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

  const handleQuickView = (product) => {
    if (!product?._id) return;
    navigate(`/wedding/view-product/${product._id}`);
  };

  const handleAddToCart = async (product) => {
    try {
      const token = sessionStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }
      await axios.post(
        `${API_BASE}/api/cart/add`,
        { productId: product._id, quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );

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

  const toggleWishlist = (id) => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
      window.dispatchEvent(new Event('wishlistUpdated'));
      return;
    }
    axios.post(`${API_BASE}/api/whishlist/toggle`, { itemId: id, itemType: 'Product' }, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        if (res.data && res.data.action === 'added') setWishlist(prev => prev.includes(id) ? prev : [...prev, id]);
        else if (res.data && res.data.action === 'removed') setWishlist(prev => prev.filter(x => x !== id));
        window.dispatchEvent(new Event('wishlistUpdated'));
      })
      .catch(err => console.warn('Wishlist toggle failed:', err.response?.data || err.message || err));
  };

  return (
    <div className={styles.productPage}>
      <Navbar />

      <section className={styles.heroBanner}>
        <div
          className={styles.heroBackground}
          style={image ? { backgroundImage: `url(${image})` } : undefined}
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
            {products.map((product) => (
              <div key={product._id} className={`${styles.productCard} ${styles.hoverEffect}`}>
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
                    <button type="button" className={styles.quickViewBtn} onClick={() => handleQuickView(product)}>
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
                          {original > 0 && <span className={styles.originalPrice}>Rs.{original}</span>}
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
                    <button type="button" className={styles.addToCartBtn} onClick={() => handleAddToCart(product)}>
                      <FontAwesomeIcon icon={faShoppingCart} style={{ marginRight: 6 }} /> Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
  <AppointmentsSidebar />
  <CartSidebar />
    <RentalSidebar />
    <CustomizeSidebar />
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