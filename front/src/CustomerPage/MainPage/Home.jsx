// Home.jsx
import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Button, Carousel } from 'react-bootstrap';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import styles from './Home.module.css';

const Home = () => {
  const [darkMode, setDarkMode] = useState(false);

  // Sync with Navbar dark mode via custom event (no global index.css changes)
  useEffect(() => {
    // initial load from localStorage (same key Navbar uses)
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
      setDarkMode(true);
    }
    const handler = (e) => {
      if (e && e.detail && typeof e.detail.dark === 'boolean') {
        setDarkMode(e.detail.dark);
      }
    };
    window.addEventListener('themeChange', handler);
    return () => window.removeEventListener('themeChange', handler);
  }, []);
  const [wishlist, setWishlist] = useState([]);
  
  // All products and services (randomized)
  const [items, setItems] = useState([]);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const base = 'http://localhost:5000';
        const [prodRes, servRes] = await Promise.all([
          fetch(`${base}/api/products`).then(r => r.json()),
          fetch(`${base}/api/services`).then(r => r.json())
        ]);
        // Add type to each
        const products = (prodRes || []).map(p => ({ ...p, _type: 'product' }));
        const services = (servRes || []).map(s => ({ ...s, _type: 'service' }));
        // Merge and shuffle
        const merged = [...products, ...services];
        for (let i = merged.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [merged[i], merged[j]] = [merged[j], merged[i]];
        }
        setItems(merged);
      } catch {
        setItems([]);
      }
    };
    fetchAll();
  }, []);

  // Special sale products with bigger discounts
  const saleProducts = [
    {
      _id: 11,
      name: "Luxury Spa Package",
      price: 8000,
      salePrice: 5000,
      discount: 38,
      image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTZ8fHNwYSUyMHBhY2thZ2V8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Islamabad",
      featured: true
    },
    {
      _id: 12,
      name: "Premium Hair Treatment",
      price: 6000,
      salePrice: 3600,
      discount: 40,
      image: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MjB8fGhhaXIlMjB0cmVhdG1lbnR8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Lahore",
      featured: true
    },
    {
      _id: 13,
      name: "Bridal Premium Package",
      price: 25000,
      salePrice: 17500,
      discount: 30,
      image: "https://images.unsplash.com/photo-1519415711931-702deacf5be2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGJyaWRhbCUyMHBhY2thZ2V8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Karachi",
      featured: true
    },
    {
      _id: 14,
      name: "Bridal Premium Package",
      price: 25000,
      salePrice: 17500,
      discount: 30,
      image: "https://images.unsplash.com/photo-1519415711931-702deacf5be2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGJyaWRhbCUyMHBhY2thZ2V8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Karachi",
      featured: true
    }
    ,
    {
      _id: 15,
      name: "Bridal Premium Package",
      price: 25000,
      salePrice: 17500,
      discount: 30,
      image: "https://images.unsplash.com/photo-1519415711931-702deacf5be2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGJyaWRhbCUyMHBhY2thZ2V8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Karachi",
      featured: true
    }

    
  ];


  // Fetch categories separately for services (parlor) and products (wedding)
  const [serviceCats, setServiceCats] = useState([]);
  const [productCats, setProductCats] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  useEffect(() => {
    const base = 'http://localhost:5000';
    setCategoriesLoading(true);
    setCategoriesError('');
    Promise.all([
      fetch(`${base}/api/category/categories/service`).then(r => {
        if (!r.ok) throw new Error(`Service categories fetch failed ${r.status}`);
        return r.json();
      }),
      fetch(`${base}/api/category/categories/product`).then(r => {
        if (!r.ok) throw new Error(`Product categories fetch failed ${r.status}`);
        return r.json();
      })
    ])
      .then(([services, products]) => {
        setServiceCats(Array.isArray(services) ? services : []);
        setProductCats(Array.isArray(products) ? products : []);
        setCategoriesLoading(false);
      })
      .catch(err => {
        console.error('Categories fetch error', err);
        setCategoriesError(String(err));
        setServiceCats([]);
        setProductCats([]);
        setCategoriesLoading(false);
      });
  }, []);

  const toggleWishlist = (id) => {
    if (wishlist.includes(id)) {
      setWishlist(wishlist.filter(item => item !== id));
    } else {
      setWishlist([...wishlist, id]);
    }
  };

  const getImageUrl = (url) => {
    // If url starts with '/', prepend backend host for dev
    if (url && url.startsWith('/')) {
      return `http://localhost:5000${url}`;
    }
    return url;
  };

  return (
  <>
  {/* Navbar */}
  <Navbar />
    <div className={`${styles.homePage} ${darkMode ? styles.darkMode : ''}`}>
  
  

      {/* Carousel Section */}
      <section className={styles.carouselSection}>
        <Container>
          <Carousel className={styles.customCarousel}>
            <Carousel.Item>
              <img
                className="d-block w-100"
                src="https://images.unsplash.com/photo-1560066984-138dadb4c035?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8YmVhdXR5JTIwc2Fsb258ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=1200&q=60"
                alt="First slide"
              />
              <Carousel.Caption className={styles.carouselCaption}>
                <h3>Premium Beauty Products</h3>
                <p>Get 20% off on your first order</p>
              </Carousel.Caption>
            </Carousel.Item>
            <Carousel.Item>
              <img
                className="d-block w-100"
                src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8aGFpciUyMHNhbG9ufGVufDB8fDB8fHww&auto=format&fit=crop&w=1200&q=60"
                alt="Second slide"
              />
              <Carousel.Caption className={styles.carouselCaption}>
                <h3>Professional Salon Services</h3>
                <p>Book your appointment now</p>
              </Carousel.Caption>
            </Carousel.Item>
            <Carousel.Item>
              <img
                className="d-block w-100"
                src="https://images.unsplash.com/photo-1519014816548-bf5fe059798b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8YnJpZGFsJTIwbWFrZXVwfGVufDB8fDB8fHww&auto=format&fit=crop&w=1200&q=60"
                alt="Third slide"
              />
              <Carousel.Caption className={styles.carouselCaption}>
                <h3>Special Bridal Packages</h3>
                <p>Look your best on your special day</p>
              </Carousel.Caption>
            </Carousel.Item>
          </Carousel>
        </Container>
      </section>

      {/* On Sale Products Section */}
      <section className={styles.saleSection}>
        <Container>
          <div className={styles.saleHeader}>
            <h2 className={styles.saleTitle}>On Sale Products</h2>
            <p className={styles.saleSubtitle}>Limited time offers - Don't miss out!</p>
          </div>
          
          <div className={styles.saleProductsGrid}>
            {saleProducts.map((item) => (
              <div key={item._id} className={`${styles.saleProductCard} ${styles.pulseAnimation}`}>
                  <div className={styles.saleRibbon}>
                    <span>{item.discount}% OFF</span>
                  </div>
                  
                  <div className={styles.saleProductImageWrapper}>
                    <img
                      src={getImageUrl(item.image)}
                      alt={item.name}
                      className={styles.saleProductImage}
                    />
                  </div>
                  
                  <div className={styles.saleProductInfo}>
                    <h4 className={styles.saleProductTitle}>{item.name}</h4>
                    
                    <div className={styles.salePriceWrapper}>
                      <span className={styles.saleCurrentPrice}>Rs.{item.salePrice}</span>
                      <span className={styles.saleOriginalPrice}>Rs.{item.price}</span>
                    </div>
                    
                    <div className={styles.saleCountdown}>
                      <div className={styles.countdownItem}>
                        <span className={styles.countdownValue}>02</span>
                        <span className={styles.countdownLabel}>Days</span>
                      </div>
                      <div className={styles.countdownItem}>
                        <span className={styles.countdownValue}>12</span>
                        <span className={styles.countdownLabel}>Hours</span>
                      </div>
                      <div className={styles.countdownItem}>
                        <span className={styles.countdownValue}>45</span>
                        <span className={styles.countdownLabel}>Mins</span>
                      </div>
                    </div>
                    
                    <button className={styles.saleProductBtn}>
                      <i className="fas fa-bolt"></i> Grab Deal Now
                    </button>
                  </div>
                </div>
            ))}
          </div>
          
          <div className={styles.showMoreContainer}>
            <button className={styles.showMoreBtn}>
              Show More Sale Products <i className="fas fa-arrow-right"></i>
            </button>
          </div>
        </Container>
      </section>

      {/* Categories Section */}
      <section className={styles.categoriesSection}>
        <div className={styles.categoriesFullWidth}>
          <h2 className={styles.sectionTitle}>Categories</h2>

          {/* Row 1: Parlor / Services (show 4 tiles: 1 Show All + 3 random service categories) */}
          <Row className={styles.categoriesRow} style={{ marginBottom: 16 }}>
            {categoriesLoading ? (
              <div style={{ padding: 16 }}>Loading categories...</div>
            ) : categoriesError ? (
              <div style={{ padding: 16, color: 'crimson' }}>Error loading categories: {categoriesError}</div>
            ) : serviceCats.length === 0 ? (
              <div style={{ padding: 16 }}>No parlor categories available</div>
            ) : (
              (() => {
                // pick up to 4 random service categories
                const copy = [...serviceCats];
                for (let i = copy.length - 1; i > 0; i--) {
                  const j = Math.floor(Math.random() * (i + 1));
                  [copy[i], copy[j]] = [copy[j], copy[i]];
                }
                const chosen = copy.slice(0, Math.min(4, copy.length));
                // First tile: Show all services (navigate to parlor categories page)
                const tiles = [
                  { special: 'showAll', title: 'Show all Parlor Categories', to: '/parlor/categories' },
                  ...chosen
                ];
                return tiles.map((category, idx) => (
                  <Col xs={6} sm={4} md={3} lg={2} key={category._id || `parlor-${idx}`} className={styles.categoryCol}>
                    <div
                      className={styles.categoryCard}
                      style={{ cursor: category.special ? 'pointer' : 'default' }}
                      onClick={() => {
                        if (category.special) window.location.href = category.to;
                      }}
                    >
                      <div className={styles.categoryImage}>
                        {category.special ? (
                          <img src={getImageUrl('/uploads/categories/show-all.png')}
                            alt={category.title} />
                        ) : (
                          (category.imageUrl || category.image) ? (
                            <img src={getImageUrl(category.imageUrl || category.image)} alt={category.name} />
                          ) : (
                            // fallback placeholder when image is missing
                            <div style={{
                              background: '#333',
                              color: '#fff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              height: '100%'
                            }}>{category.name}</div>
                          )
                        )}
                      </div>
                      <h4 className={styles.categoryName}>{category.special ? category.title : category.name}</h4>
                    </div>
                  </Col>
                ));
              })()
            )}
          </Row>

          {/* Row 2: Wedding / Products (show 4 tiles: 1 Show All + 3 random product categories) */}
          <Row className={styles.categoriesRow}>
            {categoriesLoading ? (
              <div style={{ padding: 16 }}>Loading categories...</div>
            ) : categoriesError ? (
              <div style={{ padding: 16, color: 'crimson' }}>Error loading categories: {categoriesError}</div>
            ) : productCats.length === 0 ? (
              <div style={{ padding: 16 }}>No wedding categories available</div>
            ) : (
              (() => {
                const copy = [...productCats];
                for (let i = copy.length - 1; i > 0; i--) {
                  const j = Math.floor(Math.random() * (i + 1));
                  [copy[i], copy[j]] = [copy[j], copy[i]];
                }
                const chosen = copy.slice(0, Math.min(4, copy.length));
                const tiles = [
                  { special: 'showAll', title: 'Show all Wedding Categories', to: '/wedding/categories' },
                  ...chosen
                ];
                return tiles.map((category, idx) => (
                  <Col xs={6} sm={4} md={3} lg={2} key={category._id || `wedding-${idx}`} className={styles.categoryCol}>
                    <div
                      className={styles.categoryCard}
                      style={{ cursor: category.special ? 'pointer' : 'default' }}
                      onClick={() => {
                        if (category.special) window.location.href = category.to;
                      }}
                    >
                      <div className={styles.categoryImage}>
                        {category.special ? (
                          <img src={getImageUrl('/uploads/categories/show-all-wedding.png')}
                            alt={category.title} />
                        ) : (
                          (category.imageUrl || category.image) ? (
                            <img src={getImageUrl(category.imageUrl || category.image)} alt={category.name} />
                          ) : (
                            <div style={{
                              background: '#333',
                              color: '#fff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              height: '100%'
                            }}>{category.name}</div>
                          )
                        )}
                      </div>
                      <h4 className={styles.categoryName}>{category.special ? category.title : category.name}</h4>
                    </div>
                  </Col>
                ));
              })()
            )}
          </Row>
        </div>
      </section>

      {/* Products & Services Section */}
      <section className={styles.productsSection}>
        <Container>
          <h2 className={styles.sectionTitle}>Products & Services</h2>
          <div className={styles.productsGrid}>
            {items.map((item) => (
              <div key={item._id} className={`${styles.productCard} ${styles.hoverEffect}`}>
                {/* Wishlist Button for products and services */}
                {(item._type === 'product' || item._type === 'service') && (
                  <button
                    type="button"
                    className={`${styles.wishlistBtn} ${wishlist.includes(item._id) ? styles.activeWishlist : ''}`}
                    onClick={() => toggleWishlist(item._id)}
                  >
                    <i className="fas fa-heart"></i>
                  </button>
                )}

                {/* Image */}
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
                    >
                      <i className="fas fa-eye"></i> Quick View
                    </Button>
                  </div>
                </div>

                {/* Info */}
                <div className={styles.productInfo}>
                  <h4 className={styles.productTitle}>{item.name}</h4>

                  {/* Price Section with 20% OFF for products, normal for services */}
                  <div className={styles.priceWrapper}>
                    {item._type === 'product' ? (
                      (() => {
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
                      })()
                    ) : (
                      <span className={styles.currentPrice}>Rs.{item.price}</span>
                    )}
                  </div>

                  {/* Location + Rating */}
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

                  {/* Action Button */}
                  <div className={styles.cartBtnContainer}>
                    {item._type === 'product' ? (
                      <Button
                        variant="primary"
                        className={styles.addToCartBtn}
                      >
                        <i className="fas fa-shopping-cart"></i> Add to Cart
                      </Button>
                    ) : (
                      <Button
                        variant="success"
                        className={styles.addToCartBtn}
                      >
                        <i className="fas fa-calendar-check"></i> Book Appointment
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>
      <br />
<br />
  {/* Footer */}
  <Footer />
    </div>
    </>
  );
};

export default Home;