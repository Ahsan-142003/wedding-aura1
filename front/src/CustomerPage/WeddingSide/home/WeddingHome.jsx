import React, { useRef, useState } from 'react';
import { Container, Row, Col, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import WeddingFooter from './WeddingFooter';
import styles from './WeddingHome.module.css';
import Gigs from './Gigs';
import CartSidebar from '../cart sidebar/cartSidebar';


export const WeddingHome = () => {
  const scrollRef = useRef(null);
  const [wishlist, setWishlist] = useState([]);

  const weddingCategories = [
    {
      name: "Bridal Lehengas",
      subtitle: "Designer Lehengas",
      img: "https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      items: "120+"
    },
    {
      name: "Sarees",
      subtitle: "Traditional & Modern",
      img: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      items: "90+"
    },
    {
      name: "Groom Sherwanis",
      subtitle: "Royal Sherwanis",
      img: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      items: "80+"
    },
    {
      name: "Bridal Jewelry",
      subtitle: "Necklaces, Earrings & More",
      img: "https://images.unsplash.com/photo-1519125323398-675f0ddb6308?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      items: "200+"
    },
    {
      name: "Footwear",
      subtitle: "Heels & Juttis",
      img: "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      items: "70+"
    },
    {
      name: "Clutches & Bags",
      subtitle: "Wedding Accessories",
      img: "https://images.unsplash.com/photo-1519681393784-d120267933ba?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      items: "40+"
    },
    {
      name: "Wedding Gifts",
      subtitle: "Unique Favors",
      img: "https://images.unsplash.com/photo-1464983953574-0892a716854b?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      items: "60+"
    },
    {
      name: "Wedding Decor Items",
      subtitle: "Decorative Pieces",
      img: "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      items: "50+"
    },
    {
      name: "Wedding Cakes",
      subtitle: "Designer Cakes",
      img: "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      items: "25+"
    },
    {
      name: "Wedding Invitations",
      subtitle: "Creative Cards",
      img: "https://images.unsplash.com/photo-1519681393784-d120267933ba?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60",
      items: "35+"
    }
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
  <Navbar />
      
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
        <Container fluid className={styles.fullWidthContainer}>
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
                  <Link to={`/products/${encodeURIComponent(category.name)}`} className={styles.categoryLink}>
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
        <Container fluid className={styles.wide1400Container}>
          <div className={styles.sectionHeaderWithLink}>
            <div className={styles.collectionsHeader}>
              <h2 className={styles.collectionsTitle}>Featured Products</h2>
              <h3 className={styles.collectionsSubtitle}>Curated for your special day</h3>
              <div className={styles.headerDivider}></div>
            </div>
            
          </div>
          {/* Featured product cards from reusable Gigs component */}
          <Gigs />
        </Container>
      </section>

            <br />
            <br />
  <WeddingFooter />
  {/* Fixed cart sidebar trigger/panel on right center, like Parlor home */}
  <CartSidebar />
    </div>
  );
};

