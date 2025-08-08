import React, { useRef, useState } from 'react';
import { Container, Row, Col, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { WeddingNavbar } from './WeddingNavbar';
import WeddingFooter from './WeddingFooter';
import styles from './WeddingHome.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faShoppingCart } from '@fortawesome/free-solid-svg-icons';

export const WeddingHome = () => {
  const scrollRef = useRef(null);
  const [wishlist, setWishlist] = useState([]);

  const weddingCategories = [
    { 
      name: "Bridal Lehengas", 
      subtitle: "Exquisite Designs", 
      img: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      items: "120+"
    },
    // Add other categories...
  ];

  const featuredItems = [
    {
      id: 1,
      title: "Zari Embroidered Lehenga",
      price: 1599,
      originalPrice: 1999,
      img: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      tag: "Bestseller",
      rating: 4.9,
      reviews: 142
    },
    // Add other products...
  ];

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -320, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 320, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (item) => {
    // Add to cart logic
    console.log('Added to cart:', item);
  };

  const handleQuickView = (item) => {
    // Quick view logic
    console.log('Quick view:', item);
  };

  const toggleWishlist = (id) => {
    setWishlist(prev => 
      prev.includes(id) 
        ? prev.filter(itemId => itemId !== id)
        : [...prev, id]
    );
  };

  return (
    <div className={styles.royalWeddingMart}>
      <WeddingNavbar />
      
      {/* Main Banner */}
      <section className={styles.grandBanner}>
        <div className={styles.bannerOverlay}>
          <Container>
            <div className={styles.bannerContent}>
              <h2 className={styles.bannerHeading}>Elevate Your Wedding Style</h2>
              <p className={styles.bannerText}>Exclusive collections for the modern bride and groom</p>
              <div className={styles.bannerButtons}>
                <Button className={styles.mainActionButton}>Shop Bridal</Button>
                <Button className={styles.secondaryActionButton}>Shop Groom</Button>
              </div>
            </div>
          </Container>
        </div>
      </section>

      {/* Category Showcase */}
      <section className={styles.weddingCollections}>
        <Container>
          <div className={styles.collectionsHeader}>
            <h2 className={styles.collectionsTitle}>Wedding Collections</h2>
            <h3 className={styles.collectionsSubtitle}>Everything for your perfect day</h3>
            <div className={styles.headerDivider}></div>
          </div>
          
          <div className={styles.carouselContainer}>
            <button 
              className={`${styles.scrollButton} ${styles.scrollLeft}`} 
              onClick={scrollLeft}
            >
              &lt;
            </button>
            
            <div className={styles.categoriesScroll} ref={scrollRef}>
              {weddingCategories.map((category, index) => (
                <div key={index} className={styles.categoryItem}>
                  <Link to={`/category/${encodeURIComponent(category.name)}`} className={styles.categoryLink}>
                    <div className={styles.categoryImageBox}>
                      <img 
                        src={category.img} 
                        alt={category.name} 
                        className={styles.categoryImage}
                        loading="lazy"
                      />
                      <span className={styles.itemsBadge}>{category.items}</span>
                    </div>
                    <div className={styles.categoryContent}>
                      <h4 className={styles.categoryName}>{category.name}</h4>
                      <p className={styles.categorySubtitle}>{category.subtitle}</p>
                      <div className={styles.categoryDivider}></div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
            
            <button 
              className={`${styles.scrollButton} ${styles.scrollRight}`} 
              onClick={scrollRight}
            >
              &gt;
            </button>
          </div>
        </Container>
      </section>

      {/* Featured Products */}
      <section className={styles.featuredProductsSection}>
        <Container>
          <div className={styles.sectionHeaderWithLink}>
            <div className={styles.collectionsHeader}>
              <h2 className={styles.collectionsTitle}>Featured Products</h2>
              <h3 className={styles.collectionsSubtitle}>Curated for your special day</h3>
              <div className={styles.headerDivider}></div>
            </div>
            <Button variant="link" className={styles.viewAllLink}>View All</Button>
          </div>
          <Row>
            {featuredItems.map((item) => (
              <Col lg={3} md={6} key={item.id} className="mb-4">
                <div className={`${styles.productCard} ${styles.hoverEffect}`}>
                  {/* Wishlist Button */}
                  <button 
                    className={`${styles.wishlistBtn} ${wishlist.includes(item.id) ? styles.activeWishlist : ''}`}
                    onClick={() => toggleWishlist(item.id)}
                  >
                    <FontAwesomeIcon icon={faHeart} />
                  </button>
                  
                  {/* Product Tag */}
                  {item.tag && (
                    <div className={styles.productTag}>
                      <span>{item.tag}</span>
                      <div className={styles.tagTriangle}></div>
                    </div>
                  )}
                  
                  {/* Product Image */}
                  <div className={styles.productImageWrapper}>
                    <img 
                      src={item.img} 
                      alt={item.title} 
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
                    <h4 className={styles.productTitle}>{item.title}</h4>
                    
                    {/* Price Section */}
                    <div className={styles.priceWrapper}>
                      <span className={styles.currentPrice}>${item.price.toFixed(2)}</span>
                      {item.originalPrice && (
                        <span className={styles.originalPrice}>${item.originalPrice.toFixed(2)}</span>
                      )}
                      <div className={styles.discountBadge}>
                        {item.originalPrice && (
                          `${Math.round((1 - item.price/item.originalPrice)*100)}% OFF`
                        )}
                      </div>
                    </div>
                    
                    {/* Rating */}
                    <div className={styles.ratingWrapper}>
                      <div className={styles.starRating}>
                        {[...Array(5)].map((_, i) => (
                          <span 
                            key={i} 
                            className={i < Math.floor(item.rating) ? styles.filledStar : styles.emptyStar}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                      <span className={styles.reviewCount}>({item.reviews})</span>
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
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      {/* Special Offer Banner */}
      <section className={styles.specialOfferBanner}>
        <Container>
          <Row className="align-items-center">
            <Col md={6}>
              <h3 className={styles.offerTitle}>End of Season Sale</h3>
              <p className={styles.offerText}>Up to 40% off premium collections</p>
              <Button className={styles.offerButton}>Shop the Sale</Button>
            </Col>
            <Col md={6} className="text-center">
              <div className={styles.discountCircle}>
                <span className={styles.discountText}>Up to</span>
                <span className={styles.discountAmount}>40% OFF</span>
              </div>
            </Col>
          </Row>
        </Container>
      </section>

      <WeddingFooter />
    </div>
  );
};

