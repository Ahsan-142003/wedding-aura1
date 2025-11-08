import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Row, Col, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import styles from './WeddingHome.module.css';
import parlorStyles from '../../ParlorSide/home/ParlorHome.module.css';
import Gigs from './Gigs';
import CartSidebar from '../cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';


export const WeddingHome = () => {
  const scrollRef = useRef(null);
  const [wishlist, setWishlist] = useState([]);

  // Dynamic product (wedding) categories
  const [weddingCategories, setWeddingCategories] = useState([]); // { name, subtitle, imageUrl, count }
  const [catLoading, setCatLoading] = useState(true);
  const [catError, setCatError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setCatLoading(true); setCatError('');
        const res = await axios.get('http://localhost:5000/api/category/public/product-categories-with-count');
        const list = res.data || [];
        const normalized = list.map(c => ({
          name: c.name,
          subtitle: c.subtitle,
          img: c.imageUrl.startsWith('http') ? c.imageUrl : `http://localhost:5000${c.imageUrl}`,
          items: (c.count || 0) + '+'
        }));
        setWeddingCategories(normalized);
      } catch (err) {
        console.error('Failed to load product categories', err);
        setCatError('Failed to load categories');
      } finally {
        setCatLoading(false);
      }
    };
    load();
  }, []);

  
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
      
      {/* Main Banner - use Parlor hero styles for font/height/CTA while keeping wedding background */}
      <section className={`${parlorStyles['hero-main']} ${styles.grandBanner}`}>
        <div className={styles.bannerOverlay}>
          <Container>
            <div className={styles.bannerContent}>
              <h1 className={styles.bannerHeading}>Elevate Your Wedding Style</h1>
              <p className={styles.bannerText}>Exclusive collections for the modern bride and groom</p>
              <div className={styles.bannerButtons}>
                <Button className={`${parlorStyles['cta-button']} ${styles.mainActionButton}`}>Shop Bridal</Button>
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
              {catLoading ? (
                <div className={styles.loadingPlaceholder}>Loading categories...</div>
              ) : catError ? (
                <div className={styles.errorPlaceholder}>{catError}</div>
              ) : weddingCategories.length === 0 ? (
                <div className={styles.emptyPlaceholder}>No categories found</div>
              ) : (
                weddingCategories.map((category, index) => (
                  <div key={index} className={styles.categoryItem}>
                    <Link
                      to={`/products/${encodeURIComponent(category.name)}`}
                      state={{ categoryImage: category.img }}
                      className={styles.categoryLink}
                    >
                      <div className={styles.categoryImageBox}>
                        <img 
                          src={category.img} 
                          alt={category.name} 
                          className={styles.categoryImage}
                          loading="lazy"
                          onError={(e)=>{ e.currentTarget.src='http://localhost:5000/uploads/categories/default-placeholder.png'; e.currentTarget.onerror=null; }}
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
                ))
              )}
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
  <Footer />
  {/* Fixed cart sidebar trigger/panel on right center, like Parlor home */}
  <AppointmentsSidebar />
  <CartSidebar />
  <RentalSidebar />
  <CustomizeSidebar />
    </div>
  );
};

