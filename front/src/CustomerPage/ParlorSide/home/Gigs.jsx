import React, { useEffect, useState } from 'react';
import style from './Gigs.module.css';
import { Container } from 'react-bootstrap';
import { FaCalendarAlt, FaMapMarkerAlt } from 'react-icons/fa';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye } from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Gigs = ({ filters, filterButton, activeFiltersSection, filterDrawer }) => {
  const navigate = useNavigate();
  const [gigsData, setGigsData] = useState([]);
  const [filteredGigs, setFilteredGigs] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const fetchGigs = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/services');
        setGigsData(response.data);
      } catch (error) {
        console.error('Error fetching gigs:', error);
      }
    };

    fetchGigs();
    // load wishlist from server if token present
    const loadWishlist = async () => {
      try {
  const token = localStorage.getItem('token');
        if (!token) return; // not logged in
        const res = await axios.get('http://localhost:5000/api/whishlist', { headers: { Authorization: `Bearer ${token}` } });
        // server returns full wishlist entries; keep array of itemId strings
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

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

  const handleBookClick = (gig) => {
    navigate(`/appointment/${gig._id}`, { state: { gig } });
  };

  const toggleWishlist = (id) => {
    // optimistic update + server sync
  const token = localStorage.getItem('token');
    if (!token) {
      // fallback to local state for non-logged users
      setWishlist(prev => prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]);
      return;
    }

    // Ask server to toggle saved state for this item
    axios.post('http://localhost:5000/api/whishlist/toggle', { itemId: id, itemType: 'Service' }, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        if (res.data && res.data.action === 'added') {
          setWishlist(prev => [...prev, id]);
        } else if (res.data && res.data.action === 'removed') {
          setWishlist(prev => prev.filter(g => g !== id));
        }
        // keep other components in sync (navbar, details page, wishlist page)
        window.dispatchEvent(new Event('wishlistUpdated'));
      })
      .catch(err => console.warn('Wishlist toggle failed:', err.response?.data || err.message || err));
  };

  // Convert numeric rating to filled/empty star spans like WeddingHome
  const renderSimpleStars = (ratingVal) => {
    const starsArr = [];
    for (let i = 1; i <= 5; i++) {
      starsArr.push(
        <span key={i} className={i <= Math.floor(ratingVal) ? style.filledStar : style.emptyStar}>★</span>
      );
    }
    return starsArr;
  };

  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') setDarkMode(true);
    const handler = (e) => {
      if (e && e.detail && typeof e.detail.dark === 'boolean') setDarkMode(e.detail.dark);
    };
    window.addEventListener('themeChange', handler);
    return () => window.removeEventListener('themeChange', handler);
  }, []);

  // Apply filters to gigs data
  useEffect(() => {
    if (!gigsData || gigsData.length === 0) {
      setFilteredGigs([]);
      return;
    }

    let filtered = [...gigsData];

    // Apply filters
    if (filters) {
      // Category filter
      if (filters.category && filters.category.trim()) {
        filtered = filtered.filter(gig => 
          gig.category && gig.category.toLowerCase() === filters.category.toLowerCase()
        );
      }

      // Price range filter
      if (filters.minPrice !== null && filters.minPrice !== '') {
        filtered = filtered.filter(gig => 
          Number(gig.price) >= Number(filters.minPrice)
        );
      }
      if (filters.maxPrice !== null && filters.maxPrice !== '') {
        filtered = filtered.filter(gig => 
          Number(gig.price) <= Number(filters.maxPrice)
        );
      }

      // Location filter
      if (filters.location && filters.location.trim()) {
        const locationLower = filters.location.toLowerCase();
        filtered = filtered.filter(gig => 
          gig.location && gig.location.toLowerCase().includes(locationLower)
        );
      }

      // Rating filter
      if (filters.minRating && filters.minRating > 0) {
        filtered = filtered.filter(gig => 
          (gig.rating || 0) >= filters.minRating
        );
      }

      // Sort
      if (filters.sortBy) {
        switch (filters.sortBy) {
          case 'price_low':
            filtered.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
            break;
          case 'price_high':
            filtered.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
            break;
          case 'rating':
            filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
            break;
          case 'newest':
            filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
            break;
          default:
            // relevance - keep original order
            break;
        }
      }
    }

    setFilteredGigs(filtered);
  }, [gigsData, filters]);

  return (
    <section className={`${style.gigsSection} ${darkMode ? 'darkMode' : ''}`}>
      <Container>
        <h1 className={style.gigsMainTitle}>OUR LATEST SERVICES</h1>
        <h2 className={style.gigsSubTitle}>Check Our Premium Beauty</h2>
        <div className={style.headerDivider}></div>
        
        {/* Filter Controls */}
        {filterButton}
        {activeFiltersSection}
        
        <div className={style.productsGrid}>
          {filteredGigs.length === 0 ? (
            <div className={style.noResults}>
              <p>No services found matching your filters</p>
            </div>
          ) : (
            filteredGigs.map((gig) => (
            <div key={gig._id} className={style.productCard + ' ' + style.hoverEffect}>
              {/* Wishlist Button */}
              <button
                className={`${style.wishlistBtn} ${wishlist.includes(gig._id) ? style.activeWishlist : ''}`}
                onClick={() => toggleWishlist(gig._id)}
                type="button"
              >
                <FontAwesomeIcon icon={faHeart} />
              </button>

              {/* Removed product tag as requested */}

              <div className={style.productImageWrapper}>
                <img src={getImageUrl(gig.image)} alt={gig.name} className={style.productImage} />
                <div className={style.quickViewOverlay}>
                  <button
                    type="button"
                    className={style.quickViewBtn}
                    onClick={() => handleBookClick(gig)}
                  >
                    <FontAwesomeIcon icon={faEye} /> Quick View
                  </button>
                </div>
              </div>
              <div className={style.productInfo}>
                <h4 className={style.productTitle}>{gig.name}</h4>
                <div className={style.priceWrapper}>
                  {(() => {
                    const original = Number(gig.price || gig.basePrice) || 0;
                    const isOnSale = !!gig.isOnSale;
                    const salePercent = Number(gig.salePercentage) || 0;
                    const discounted = (isOnSale && salePercent > 0) ? Math.round(original * (1 - salePercent / 100)) : original;
                    return (
                      <>
                        <span className={style.currentPrice}>Rs.{discounted}</span>
                        {original > 0 && discounted < original && (
                          <span className={style.originalPrice}>Rs.{original}</span>
                        )}
                        {isOnSale && salePercent > 0 && (
                          <div className={style.discountBadge}>{salePercent}% OFF</div>
                        )}
                      </>
                    );
                  })()}
                </div>
                <div className={style.ratingWrapper}>
                  {gig.location && (
                    <>
                      <span className={style.locationInline}>
                        <FaMapMarkerAlt className={style.locationIcon} /> {gig.location}
                      </span>
                      <span className={style.inlineDivider}></span>
                    </>
                  )}
                  <div className={style.starRating}>{renderSimpleStars(gig.rating || 4.5)}</div>
                  <span className={style.reviewCount}>({gig.ratedBy || 120})</span>
                </div>
                <div className={style.cartBtnContainer}>
                  <button
                    type="button"
                    className={style.addToCartBtn}
                    onClick={() => handleBookClick(gig)}
                  >
                    <FaCalendarAlt style={{ marginRight: 6 }} /> Book Appointment
                  </button>
                </div>
              </div>
            </div>
          ))
          )}
        </div>
      </Container>
      
      {/* Filter Drawer */}
      {filterDrawer}
    </section>
  );
};

export default Gigs;