import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Container, Button } from 'react-bootstrap';
import axios from 'axios';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import styles from './Home.module.css';
import PopUpAddToCart from '../WeddingSide/pop up add  to cart/PopUpAddToCart';

const API_BASE = 'http://localhost:5000';

const useQuery = () => {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
};

const getImageUrl = (url) => {
  if (!url) return '';
  return url.startsWith('/') ? `${API_BASE}${url}` : url;
};

const SearchResults = () => {
  const q = useQuery();
  const navigate = useNavigate();
  const term = q.get('q') || '';

  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartQuantity] = useState(1);
  const [darkMode, setDarkMode] = useState(false);

  // Sync with Navbar theme like Home
  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') setDarkMode(true);
    const handler = (e) => {
      if (e && e.detail && typeof e.detail.dark === 'boolean') {
        setDarkMode(e.detail.dark);
      }
    };
    window.addEventListener('themeChange', handler);
    return () => window.removeEventListener('themeChange', handler);
  }, []);

  // Fetch search results
  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      if (!term) { setResults([]); return; }
      setLoading(true);
      try {
        // Use prefix mode so results start with the query (like suggestions)
        const res = await fetch(`${API_BASE}/api/search?q=${encodeURIComponent(term)}&limit=24&mode=suggest`, { signal: controller.signal });
        const data = await res.json();
        setResults(Array.isArray(data?.results) ? data.results : []);
      } catch (_) {
        setResults([]);
      } finally {
        setLoading(false);
      }
    };
    run();
    return () => controller.abort();
  }, [term]);

  const openItem = (item) => {
    if (item.type === 'product') {
      navigate(`/wedding/view-product/${item.id}`);
    } else if (item.type === 'service') {
      navigate(`/appointment/${item.id}`, { state: { gig: item } });
    } else if (item.type === 'rental') {
      navigate(`/rental/view-product/${item.id}`);
    } else {
      navigate(`/products/${encodeURIComponent(item.name)}`);
    }
  };

  const productLike = results.filter(r => ['product','service','rental','customize'].includes(r.type));
  const categories = results.filter(r => r.type === 'category');

  // Load wishlist
  useEffect(() => {
    const loadWishlist = async () => {
      try {
        const token = localStorage.getItem('token');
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
  }, []);

  // Toggle wishlist item by type
  const toggleWithType = (id, type) => {
    const itemIdStr = String(id);
    if (['service','product','rental','customize'].includes(type)) {
      const itemType = type === 'service' ? 'Service' : type === 'product' ? 'Product' : type === 'rental' ? 'Rental' : 'Customization';
      const token = localStorage.getItem('token');
      if (!token) {
        setWishlist(prev => prev.includes(itemIdStr) ? prev.filter(x => x !== itemIdStr) : [...prev, itemIdStr]);
        window.dispatchEvent(new Event('wishlistUpdated'));
        return;
      }
      const wasInWishlist = wishlist.includes(itemIdStr);
      setWishlist(prev => wasInWishlist ? prev.filter(x => x !== itemIdStr) : [...prev, itemIdStr]);
      axios.post(`${API_BASE}/api/whishlist/toggle`, { itemId: id, itemType }, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => {
          if (res.data && res.data.action === 'added') {
            setWishlist(prev => prev.includes(itemIdStr) ? prev : [...prev, itemIdStr]);
          } else if (res.data && res.data.action === 'removed') {
            setWishlist(prev => prev.filter(x => x !== itemIdStr));
          }
          window.dispatchEvent(new Event('wishlistUpdated'));
        })
        .catch(err => {
          console.warn('Wishlist toggle failed:', err.response?.data || err.message || err);
          setWishlist(prev => wasInWishlist ? [...prev, itemIdStr] : prev.filter(x => x !== itemIdStr));
        });
    } else {
      setWishlist(prev => prev.includes(itemIdStr) ? prev.filter(x => x !== itemIdStr) : [...prev, itemIdStr]);
    }
  };

  return (
    <>
      <Navbar />
      <div className={`${styles.homePage} ${darkMode ? styles.darkMode : ''}`} style={{ padding:'24px 0' }}>
        <Container>
          <h2 style={{ fontWeight:900, marginBottom:6 }}>Search results</h2>
          <div style={{ opacity:0.8, marginBottom:16 }}>for "{term}"</div>

          {loading ? (
            <div style={{ padding:'30px 0' }}>Searching…</div>
          ) : (
            <>
              {productLike.length > 0 && (
                <div style={{ marginBottom: 24 }}>
                  <h3 className={styles.sectionTitle} style={{ marginBottom: 16 }}>Products & Services</h3>
                  <div className={styles.productsGrid}>
                    {productLike.map((item, idx) => (
                      <div key={`${item.type}-${item.id}-${idx}`} className={`${styles.productCard} ${styles.hoverEffect}`}>
                        <button
                          type="button"
                          className={`${styles.wishlistBtn} ${wishlist.includes(String(item.id)) ? styles.activeWishlist : ''}`}
                          onClick={() => toggleWithType(item.id, item.type)}
                        >
                          <i className="fas fa-heart" />
                        </button>
                        <div className={styles.productImageWrapper}>
                          <img src={getImageUrl(item.image)} alt={item.name} className={styles.productImage} />
                          <div className={styles.quickViewOverlay}>
                            <Button
                              variant="light"
                              className={styles.quickViewBtn}
                              onClick={() => openItem(item)}
                            >
                              <i className="fas fa-eye"></i> Quick View
                            </Button>
                          </div>
                        </div>
                        <div className={styles.productInfo}>
                          <h4 className={styles.productTitle}>{item.name}</h4>
                          <div className={styles.priceWrapper}>
                            {item.type === 'product' ? (
                                (() => {
                                  const original = Number(item.price) || 0;
                                  const isOnSale = !!item.isOnSale;
                                  const salePercent = Number(item.salePercentage) || 0;
                                  const discounted = (isOnSale && salePercent > 0) ? Math.round(original * (1 - salePercent / 100)) : Math.round(original * 0.8);
                                  return (
                                    <>
                                      <span className={styles.currentPrice}>Rs.{discounted}</span>
                                      {original > 0 && discounted < original && (
                                        <span className={styles.originalPrice}>Rs.{original}</span>
                                      )}
                                      {isOnSale && salePercent > 0 ? (
                                        <span className={styles.discountBadge}>{salePercent}% OFF</span>
                                      ) : (
                                        <span className={styles.discountBadge}>20% OFF</span>
                                      )}
                                    </>
                                  );
                                })()
                              ) : (
                                <span className={styles.currentPrice}>Rs.{item.price || item.basePrice}</span>
                              )}
                          </div>
                          <div className={styles.ratingWrapper}>
                            <span className={styles.locationInline}>
                              <i className="fas fa-map-marker-alt"></i> {item.location || '—'}
                            </span>
                            <span className={styles.inlineDivider}></span>
                            <div className={styles.starRating}>
                              {[...Array(5)].map((_, i) => (
                                <span key={i} className={styles.emptyStar}>★</span>
                              ))}
                            </div>
                            <span className={styles.reviewCount}>(0)</span>
                          </div>
                          <div className={styles.cartBtnContainer}>
                            {item.type === 'product' ? (
                              <Button
                                variant="primary"
                                className={styles.addToCartBtn}
                                onClick={async () => {
                                  try {
                                    const token = localStorage.getItem('token');
                                    if (!token) { window.location.href = '/login'; return; }
                                    await axios.post(
                                      `${API_BASE}/api/cart/add`,
                                      { productId: item.id, quantity: cartQuantity },
                                      { headers: { Authorization: `Bearer ${token}` } }
                                    );
                                    window.dispatchEvent(new Event('cart:updated'));
                                    window.dispatchEvent(new Event('cart:open'));
                                    setSelectedProduct({ _id: item.id, name: item.name, image: item.image, price: item.price });
                                    setShowCartPopup(true);
                                    setTimeout(() => setShowCartPopup(false), 5000);
                                  } catch (err) {
                                    const msg = err?.response?.data?.error || err.message;
                                    alert(`Add to cart failed: ${msg}`);
                                  }
                                }}
                              >
                                <i className="fas fa-shopping-cart"></i> Add to Cart
                              </Button>
                            ) : item.type === 'service' ? (
                              <Button
                                variant="success"
                                className={styles.addToCartBtn}
                                onClick={() => navigate(`/appointment/${item.id}`, { state: { gig: item } })}
                              >
                                <i className="fas fa-calendar-check"></i> Book Appointment
                              </Button>
                            ) : item.type === 'rental' ? (
                              <Button
                                variant="warning"
                                className={styles.addToCartBtn}
                                onClick={() => navigate(`/rental/view-product/${item.id}`)}
                              >
                                <i className="fas fa-briefcase"></i> Rent Now
                              </Button>
                            ) : (
                              <Button
                                variant="info"
                                className={styles.addToCartBtn}
                                onClick={() => navigate(`/customize-details/${item.id}`)}
                              >
                                <i className="fas fa-paint-brush" /> Customize Now
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {categories.length > 0 && (
                <div>
                  <h3 className={styles.sectionTitle} style={{ marginBottom: 16 }}>Categories</h3>
                  {/* Use the same small card sizing as Home by reusing categorySlideItem wrapper and categoryCard */}
                  <div style={{ display:'flex', flexWrap:'wrap', gap:16 }}>
                    {categories.map((cat, idx) => (
                      <div key={`cat-${cat.id}-${idx}`} className={styles.categorySlideItem}>
                        <div
                          className={styles.categoryCard}
                          onClick={() => {
                            if (cat.categoryType === 'service') navigate(`/services/${encodeURIComponent(cat.name)}`);
                            else if (cat.categoryType === 'product') navigate(`/products/${encodeURIComponent(cat.name)}`);
                            else if (cat.categoryType === 'rental') navigate(`/rental/products/${encodeURIComponent(cat.name)}`);
                            else if (cat.categoryType === 'customize') navigate(`/customize-products/${encodeURIComponent(cat.name)}`);
                            else navigate(`/products/${encodeURIComponent(cat.name)}`);
                          }}
                        >
                          <div className={styles.categoryImage}>
                            {cat.image ? (
                              <img src={getImageUrl(cat.image)} alt={cat.name} />
                            ) : (
                              <div className={styles.categoryPlaceholder}>{cat.name?.[0] || '?'}</div>
                            )}
                          </div>
                          <h4 className={styles.categoryName}>{cat.name}</h4>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(!loading && results.length === 0) && (
                <div style={{ padding:'30px 0' }}>No results found.</div>
              )}
            </>
          )}
        </Container>
      </div>

      <PopUpAddToCart
        isOpen={showCartPopup}
        onClose={() => setShowCartPopup(false)}
        product={selectedProduct || {}}
        quantity={cartQuantity}
        onViewCart={() => { window.dispatchEvent(new Event('cart:open')); setShowCartPopup(false); }}
        onCheckout={() => { window.location.href = '/checkout'; }}
        onContinueShopping={() => setShowCartPopup(false)}
        getImageUrl={(u) => getImageUrl(u)}
      />

      <Footer />
    </>
  );
};

export default SearchResults;
