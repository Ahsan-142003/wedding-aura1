import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import styles from './CustomizationHome.module.css';
import parlorStyles from '../../ParlorSide/home/ParlorHome.module.css';
import CustomizeGigs from './CustomizeGigs';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';

const CustomizationHome = () => {
  const scrollRef = useRef(null);
  const [wishlist, setWishlist] = useState([]);

  // Dynamic customization categories
  const [customCategories, setCustomCategories] = useState([]); // { name, subtitle, imageUrl, count }
  const [catLoading, setCatLoading] = useState(true);
  const [catError, setCatError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setCatLoading(true); setCatError('');
        const res = await axios.get('http://localhost:5000/api/category/public/customization-categories-with-count');
        const list = res.data || [];
        const normalized = list.map(c => ({
          name: c.name,
          subtitle: c.subtitle,
          img: c.imageUrl && c.imageUrl.startsWith('http') ? c.imageUrl : `http://localhost:5000${c.imageUrl}`,
          items: (c.count || 0) + '+'
        }));
        setCustomCategories(normalized);
      } catch (err) {
        console.error('Failed to load customization categories', err);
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
    console.log('Added to cart:', item);
  };

  const handleQuickView = (item) => {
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
    <div className={styles.customizationHomeWrapper}>
      <Navbar />

      <section className={`${parlorStyles['hero-main']} ${styles.customHero}`}>
        <div className={styles.bannerOverlay}>
          <Container>
            <div className={styles.bannerContent}>
              <h1 className={styles.bannerHeading}>Design Your Perfect Custom Piece</h1>
              <p className={styles.bannerText}>Bespoke designs for every style and budget</p>
              <div className={styles.bannerButtons}>
                <Button className={`${parlorStyles['cta-button']} ${styles.mainActionButton}`}>Start Customizing</Button>
                <Button className={styles.secondaryActionButton}>Browse Templates</Button>
              </div>
            </div>
          </Container>
        </div>
      </section>

      <section className={styles.customCollections}>
        <Container fluid className={styles.fullWidthContainer}>
          <div className={styles.collectionsHeader}>
            <h2 className={styles.collectionsTitle}>Customization Categories</h2>
            <h3 className={styles.collectionsSubtitle}>Choose a base to begin your design</h3>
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
              ) : customCategories.length === 0 ? (
                <div className={styles.emptyPlaceholder}>No categories found</div>
              ) : (
                customCategories.map((category, index) => (
                  <div key={index} className={styles.categoryItem}>
                    <Link
                      to={`/customize/${encodeURIComponent(category.name)}`}
                      state={{ categoryImage: category.img }}
                      className={styles.categoryLink}
                    >
                      <div className={styles.categoryImageBox}>
                        <img 
                          src={category.img} 
                          alt={category.name} 
                          className={styles.categoryImage}
                          loading="lazy"
                          onError={(e)=>{ e.currentTarget.src='http://localhost:5000/uploads/customize/default-placeholder.png'; e.currentTarget.onerror=null; }}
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

      <section className={styles.featuredSection}>
        <Container fluid className={styles.wide1400Container}>
          <div className={styles.sectionHeaderWithLink}>
            <div className={styles.collectionsHeader}>
              <h2 className={styles.collectionsTitle}>Featured Customizations</h2>
              <h3 className={styles.collectionsSubtitle}>Popular and curated custom pieces</h3>
              <div className={styles.headerDivider}></div>
            </div>
          </div>
          <CustomizeGigs />
        </Container>
      </section>

      <br />
      <br />
      <Footer />
      <AppointmentsSidebar />
      <CartSidebar />
    </div>
  );
};

export default CustomizationHome;