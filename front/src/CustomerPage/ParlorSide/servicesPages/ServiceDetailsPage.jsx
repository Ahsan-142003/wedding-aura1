import React, { useEffect, useState } from 'react';
import AppointmentsSidebar from '../appointment/AppointmentsSidebar';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { FaMapMarkerAlt, FaCalendarAlt } from 'react-icons/fa';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye, faShoppingCart, faHeart } from '@fortawesome/free-solid-svg-icons';
import { Navbar as MainNavbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import styles from './ServiceDetailsPage.module.css';
// default image removed — leave banner empty when no image available

const renderSimpleStars = (rating) => {
  const stars = [];
  for (let i = 1; i <= 5; i++) {
    stars.push(
      <span key={i} className={i <= Math.floor(rating) ? styles.filledStar : styles.emptyStar}>★</span>
    );
  }
  return stars;
};

const ServiceDetailsPage = () => {
  const { category } = useParams();
  const [gigsData, setGigsData] = useState([]);
  const [image, setImage] = useState('');
  const location = useLocation();
  const [wishlist, setWishlist] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/services/category/${category}`);
        const data = await res.json();
        setGigsData(data);
      } catch (err) {
        console.error('Failed to fetch services:', err);
      }
    };

    const pickBanner = async () => {
      // 1) prefer passed image from navigation state
      const passed = location?.state?.categoryImage;
      if (passed) {
        setImage(passed);
        return;
      }

      // 2) otherwise fetch service categories from backend and look up this category's image
      try {
        const base = 'http://localhost:5000';
        const res = await fetch(`${base}/api/category/categories/service`);
        if (!res.ok) throw new Error('Failed to fetch category list');
        const cats = await res.json();
        const catName = decodeURIComponent(category);
        const found = (cats || []).find(c => (c.name || c.title || '').toString() === catName.toString());
        if (found) {
          const imgPath = found.imageUrl || found.image || '';
          if (imgPath) {
            const resolved = imgPath.startsWith('http')
              ? imgPath
              : `${base}${imgPath.startsWith('/') ? '' : '/'}${encodeURI(imgPath)}`;
            setImage(resolved);
            return;
          }
        }
      } catch (err) {
        // ignore and fall back
        console.warn('Could not resolve category image from backend', err);
      }

  // 3) no fallback image — leave banner empty
  setImage('');
    };

    pickBanner();
    fetchServices();
  }, [category]);

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    // Encode spaces, single quotes, and special characters in the path
    let cleanPath = path.startsWith('/') ? path : '/' + path;
    cleanPath = cleanPath.replace(/'/g, '%27');
    const encodedPath = encodeURI(cleanPath);
    return `http://localhost:5000${encodedPath}`;
  };

  const handleBookClick = (gig) => {
    navigate(`/appointment/${gig._id}`, { state: { gig } });
  };

  const toggleWishlist = (id) => {
    setWishlist(prev => prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]);
  };

  return (
    <div>
  <MainNavbar />

      <section className={styles.heroBanner}>
  <div
    className={styles.heroBackground}
    style={{ backgroundImage: `url(${image})` }}
  >
    <div className={styles.heroOverlay}>
      <h1>{decodeURIComponent(category)}</h1>
      <p>Explore our premium {decodeURIComponent(category)} services</p>
    </div>
  </div>
</section>


      <section className={styles.gigsSection}>
        <div className={styles.container}>
          <div className={styles.productsGrid}>
            {gigsData.map(gig => (
              <div key={gig._id} className={styles.productCard + ' ' + styles.hoverEffect}>
                {/* Wishlist Button */}
                <button
                  type="button"
                  className={`${styles.wishlistBtn} ${wishlist.includes(gig._id) ? styles.activeWishlist : ''}`}
                  onClick={() => toggleWishlist(gig._id)}
                  aria-label="Add to wishlist"
                >
                  <FontAwesomeIcon icon={faHeart} />
                </button>
                <div className={styles.productImageWrapper}>
                  <img src={getImageUrl(gig.image)} alt={gig.name} className={styles.productImage} />
                  <div className={styles.quickViewOverlay}>
                    <button
                      type="button"
                      className={styles.quickViewBtn}
                      onClick={() => handleBookClick(gig)}
                    >
                      <FontAwesomeIcon icon={faEye} /> Quick View
                    </button>
                  </div>
                </div>
                <div className={styles.productInfo}>
                  <h4 className={styles.productTitle}>{gig.name}</h4>
                  <div className={styles.priceWrapper}>
                    {(() => {
                      const original = 3000; // dummy original
                      const discountPercent = 20;
                      const discounted = Math.round(original * (1 - discountPercent / 100));
                      return (
                        <>
                          <span className={styles.currentPrice}>Rs.{discounted}</span>
                          <span className={styles.originalPrice}>Rs.{original}</span>
                          <div className={styles.discountBadge}>{discountPercent}% OFF</div>
                        </>
                      );
                    })()}
                  </div>
                  <div className={styles.ratingWrapper}>
                    {gig.location && (
                      <>
                        <span className={styles.locationInline}>
                          <FaMapMarkerAlt className={styles.locationIcon} /> {gig.location}
                        </span>
                        <span className={styles.inlineDivider}></span>
                      </>
                    )}
                    <div className={styles.starRating}>{renderSimpleStars(gig.rating || 4.5)}</div>
                    <span className={styles.reviewCount}>({gig.ratedBy || 120})</span>
                  </div>
                  <div className={styles.cartBtnContainer}>
                    <button
                      type="button"
                      className={styles.addToCartBtn}
                      onClick={() => handleBookClick(gig)}
                    >
                      <FaCalendarAlt style={{ marginRight: 6 }} /> Book Appointment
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
    </div>
  );
};

export default ServiceDetailsPage;
