// Home.jsx
import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Button, Carousel } from 'react-bootstrap';
import { Navbar } from './Navbar';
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
  
  // Sample data for products and services
  const products = [
    {
      _id: 1,
      name: "Premium Facial Kit",
      price: 2500,
      image: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8ZmFjaWFsJTIwa2l0fGVufDB8fDB8fHww&auto=format&fit=crop&w=500&q=60",
      location: "Lahore"
    },
    {
      _id: 2,
      name: "Hair Care Package",
      price: 3500,
      image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8aGFpcmNhcmV8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Karachi"
    },
    {
      _id: 3,
      name: "Bridal Makeover",
      price: 15342342000,
      image: "https://images.unsplash.com/photo-1519014816548-bf5fe059798b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8YnJpZGFsJTIwbWFrZW92ZXJ8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Islamabad"
    },
    {
      _id: 4,
      name: "Spa Treatment Package",
      price: 5000,
      image: "https://images.unsplash.com/photo-1544164350-19d3309757a6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8c3BhJTIwdHJlYXRtZW50fGVufDB8fDB8fHww&auto=format&fit=crop&w=500&q=60",
      location: "Rawalpindi"
    },
    {
      _id: 5,
      name: "Professional Haircut",
      price: 1200,
      image: "https://images.unsplash.com/photo-1562322140-8baeececf3df?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8aGFpcmN1dHxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=500&q=60",
      location: "Faisalabad"
    },
    {
      _id: 6,
      name: "Manicure & Pedicure Set",
      price: 2800,
      image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bWFuaWN1cmV8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Multan"
    },
    {
      _id: 7,
      name: "Luxury Facial Treatment",
      price: 4500,
      image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTF8fGZhY2lhbCUyMHRyZWF0bWVudHxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=500&q=60",
      location: "Lahore"
    },
    {
      _id: 8,
      name: "Hair Coloring Service",
      price: 3200,
      image: "https://images.unsplash.com/photo-1536599424079-6d48d236f7cc?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8aGFpciUyMGNvbG9yaW5nfGVufDB8fDB8fHww&auto=format&fit=crop&w=500&q=60",
      location: "Karachi"
    },
    {
      _id: 9,
      name: "Makeup Consultation",
      price: 2000,
      image: "https://images.unsplash.com/photo-1596466596120-2a8e4b5d1a51?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bWFrZXVwJTIwY29uc3VsdGF0aW9ufGVufDB8fDB8fHww&auto=format&fit=crop&w=500&q=60",
      location: "Islamabad"
    },
    {
      _id: 10,
      name: "Full Body Massage",
      price: 4000,
      image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bWFzc2FnZXxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=500&q=60",
      location: "Rawalpindi"
    }
  ];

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

  const categories = [
    { id: 1, name: "Skincare", image: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8c2tpbmNhcmV8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60" },
    { id: 2, name: "Haircare", image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8aGFpcmNhcmV8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60" },
    { id: 3, name: "Makeup", image: "https://images.unsplash.com/photo-1519014816548-bf5fe059798b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bWFrZXVwfGVufDB8fDB8fHww&auto=format&fit=crop&w=500&q=60" },
    { id: 4, name: "Spa", image: "https://images.unsplash.com/photo-1544164350-19d3309757a6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8c3BhfGVufDB8fDB8fHww&auto=format&fit=crop&w=500&q=60" },
    { id: 5, name: "Nails", image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bmFpbCUyMGNhcmV8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60" },
    { id: 4, name: "Spa", image: "https://images.unsplash.com/photo-1544164350-19d3309757a6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8c3BhfGVufDB8fDB8fHww&auto=format&fit=crop&w=500&q=60" },
    { id: 5, name: "Nails", image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bmFpbCUyMGNhcmV8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60" },
  { id: 4, name: "Spa", image: "https://images.unsplash.com/photo-1544164350-19d3309757a6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8c3BhfGVufDB8fDB8fHww&auto=format&fit=crop&w=500&q=60" },
    { id: 5, name: "Nails", image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bmFpbCUyMGNhcmV8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60" }
  
  ];

  const toggleWishlist = (id) => {
    if (wishlist.includes(id)) {
      setWishlist(wishlist.filter(item => item !== id));
    } else {
      setWishlist([...wishlist, id]);
    }
  };

  const getImageUrl = (url) => {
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
          <Row className={styles.categoriesRow}>
            {categories.map(category => (
              <Col xs={6} sm={4} md={3} lg={2} key={category.id} className={styles.categoryCol}>
                <div className={styles.categoryCard}>
                  <div className={styles.categoryImage}>
                    <img src={category.image} alt={category.name} />
                  </div>
                  <h4 className={styles.categoryName}>{category.name}</h4>
                </div>
              </Col>
            ))}
          </Row>
        </div>
      </section>

      {/* Products & Services Section */}
      <section className={styles.productsSection}>
        <Container>
          <h2 className={styles.sectionTitle}>Products & Services</h2>
          <div className={styles.productsGrid}>
            {products.map((item) => (
              <div key={item._id} className={`${styles.productCard} ${styles.hoverEffect}`}>
                {/* Wishlist Button */}
                <button
                  type="button"
                  className={`${styles.wishlistBtn} ${wishlist.includes(item._id) ? styles.activeWishlist : ''}`}
                  onClick={() => toggleWishlist(item._id)}
                >
                  <i className="fas fa-heart"></i>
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
                    >
                      <i className="fas fa-eye"></i> Quick View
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

                  {/* Add to Cart Button */}
                  <div className={styles.cartBtnContainer}>
                    <Button
                      variant="primary"
                      className={styles.addToCartBtn}
                    >
                      <i className="fas fa-shopping-cart"></i> Add to Cart
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <Container>
          <Row>
            <Col md={4}>
              <h5>BeautyPlus</h5>
              <p>Your one-stop destination for beauty products and services</p>
            </Col>
            <Col md={2}>
              <h6>Quick Links</h6>
              <ul>
                <li><a href="#">About Us</a></li>
                <li><a href="#">Contact</a></li>
                <li><a href="#">FAQs</a></li>
              </ul>
            </Col>
            <Col md={3}>
              <h6>Categories</h6>
              <ul>
                <li><a href="#">Skincare</a></li>
                <li><a href="#">Haircare</a></li>
                <li><a href="#">Makeup</a></li>
              </ul>
            </Col>
            <Col md={3}>
              <h6>Connect With Us</h6>
              <div className={styles.socialIcons}>
                <a href="#"><i className="fab fa-facebook"></i></a>
                <a href="#"><i className="fab fa-instagram"></i></a>
                <a href="#"><i className="fab fa-twitter"></i></a>
              </div>
            </Col>
          </Row>
          <div className={styles.footerBottom}>
            <p>&copy; {new Date().getFullYear()} BeautyPlus. All rights reserved.</p>
          </div>
        </Container>
      </footer>
    </div>
    </>
  );
};

export default Home;