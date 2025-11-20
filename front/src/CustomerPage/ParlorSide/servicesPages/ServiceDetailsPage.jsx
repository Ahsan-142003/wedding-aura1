import React, { useEffect, useState } from 'react';
import axios from 'axios';
import AppointmentsSidebar from '../appointment/AppointmentsSidebar';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { FaMapMarkerAlt, FaCalendarAlt } from 'react-icons/fa';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye, faHeart } from '@fortawesome/free-solid-svg-icons';
import { Navbar as MainNavbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import styles from './ServiceDetailsPage.module.css';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';
import FilterNoCategory from '../../Filter/FilterNoCategory';
import homeStyles from '../../MainPage/Home.module.css';
// Added RentalSidebar per request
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
  const [filteredGigsData, setFilteredGigsData] = useState([]);
  const [image, setImage] = useState('');
  const location = useLocation();
  const [wishlist, setWishlist] = useState([]);
  const navigate = useNavigate();
  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';

  // Filter state
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState([]);
  const [currentFilters, setCurrentFilters] = useState({
    types: ['service'],
    category: decodeURIComponent(category),
    minPrice: '',
    maxPrice: '',
    location: '',
    minRating: 0,
    sortBy: 'relevance'
  });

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
  }, [category, location]);

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    // Encode spaces and special characters in the path
    const encodedPath = encodeURI(path.startsWith('/') ? path : '/' + path);
    return `http://localhost:5000${encodedPath}`;
  };

  const handleBookClick = (gig) => {
    navigate(`/appointment/${gig._id}`, { state: { gig } });
  };

  // Load wishlist from server if logged in
  useEffect(() => {
    const loadWishlist = async () => {
      try {
  const token = localStorage.getItem('token');
        if (!token) return;
        const res = await axios.get('http://localhost:5000/api/whishlist', { headers: { Authorization: `Bearer ${token}` } });
        const saved = Array.isArray(res.data) ? res.data.map(i => String(i.itemId)) : [];
        setWishlist(saved);
      } catch (err) {
        console.warn('Could not load wishlist:', err.message || err);
      }
    };
    loadWishlist();
  }, []);

  // Apply filters
  useEffect(() => {
    if (!gigsData || gigsData.length === 0) {
      setFilteredGigsData([]);
      return;
    }

    let filtered = [...gigsData];

    if (currentFilters) {
      // Price range
      if (currentFilters.minPrice !== null && currentFilters.minPrice !== '') {
        filtered = filtered.filter(item => Number(item.price) >= Number(currentFilters.minPrice));
      }
      if (currentFilters.maxPrice !== null && currentFilters.maxPrice !== '') {
        filtered = filtered.filter(item => Number(item.price) <= Number(currentFilters.maxPrice));
      }

      // Location
      if (currentFilters.location && currentFilters.location.trim()) {
        const locationLower = currentFilters.location.toLowerCase();
        filtered = filtered.filter(item => 
          item.location && item.location.toLowerCase().includes(locationLower)
        );
      }

      // Rating
      if (currentFilters.minRating && currentFilters.minRating > 0) {
        filtered = filtered.filter(item => (item.rating || 0) >= currentFilters.minRating);
      }

      // Sort
      switch (currentFilters.sortBy) {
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
          break;
      }
    }

    setFilteredGigsData(filtered);
  }, [gigsData, currentFilters]);

  const handleRemoveChip = (chipKey) => {
    let updatedFilters = { ...currentFilters };
    if (chipKey === 'minPrice') updatedFilters.minPrice = '';
    else if (chipKey === 'maxPrice') updatedFilters.maxPrice = '';
    else if (chipKey === 'location') updatedFilters.location = '';
    else if (chipKey === 'rating') updatedFilters.minRating = 0;
    else if (chipKey === 'sort') updatedFilters.sortBy = 'relevance';
    setCurrentFilters(updatedFilters);
    setActiveFilters(generateChipsFromFilters(updatedFilters));
  };

  const generateChipsFromFilters = (filters) => {
    const chips = [];
    if (filters.minPrice !== '' && filters.minPrice !== null) {
      chips.push({ key: 'minPrice', label: `Min: Rs.${filters.minPrice}`, remove: () => handleRemoveChip('minPrice') });
    }
    if (filters.maxPrice !== '' && filters.maxPrice !== null) {
      chips.push({ key: 'maxPrice', label: `Max: Rs.${filters.maxPrice}`, remove: () => handleRemoveChip('maxPrice') });
    }
    if (filters.location && filters.location.trim()) {
      chips.push({ key: 'location', label: filters.location, remove: () => handleRemoveChip('location') });
    }
    if (filters.minRating > 0) {
      chips.push({ key: 'rating', label: `${filters.minRating}⭐ & Up`, remove: () => handleRemoveChip('rating') });
    }
    if (filters.sortBy !== 'relevance') {
      const sortLabels = { price_low: 'Price: Low to High', price_high: 'Price: High to Low', rating: 'Top Rated', newest: 'Newest' };
      chips.push({ key: 'sort', label: sortLabels[filters.sortBy] || filters.sortBy, remove: () => handleRemoveChip('sort') });
    }
    return chips;
  };

  const toggleWishlist = (id) => {
  const token = localStorage.getItem('token');
    if (!token) {
      // fallback to local-only behavior for non-logged-in users
      setWishlist(prev => prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]);
      window.dispatchEvent(new Event('wishlistUpdated'));
      return;
    }

    axios.post('http://localhost:5000/api/whishlist/toggle', { itemId: id, itemType: 'Service' }, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        if (res.data && res.data.action === 'added') {
          setWishlist(prev => prev.includes(id) ? prev : [...prev, id]);
        } else if (res.data && res.data.action === 'removed') {
          setWishlist(prev => prev.filter(g => g !== id));
        }
        // notify other parts of the app (navbar, wishlist page) to refresh counts
        window.dispatchEvent(new Event('wishlistUpdated'));
      })
      .catch(err => console.warn('Wishlist toggle failed:', err.response?.data || err.message || err));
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
          {/* Filter Controls */}
          <div className={homeStyles.filterButtonWrapper}>
            <button className={homeStyles.filterButton} onClick={() => setFilterOpen(true)}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              FILTER
            </button>
            <select 
              className={homeStyles.sortBySelect}
              value={currentFilters.sortBy || 'relevance'}
              onChange={(e) => {
                const newSort = e.target.value;
                const updatedFilters = { ...currentFilters, sortBy: newSort };
                setCurrentFilters(updatedFilters);
                setActiveFilters(generateChipsFromFilters(updatedFilters));
              }}
            >
              <option value="relevance">Sort By: Relevance</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              <option value="rating">Rating</option>
              <option value="newest">Newest</option>
            </select>
          </div>

          {/* Active Filters */}
          {activeFilters.length > 0 && (
            <div className={homeStyles.activeFiltersSection}>
              <div className={homeStyles.activeFiltersChips}>
                {activeFilters.map(filter => (
                  <div key={filter.key} className={homeStyles.filterChip}>
                    <span>{filter.label}</span>
                    <button type="button" className={homeStyles.chipRemove} onClick={filter.remove}>×</button>
                  </div>
                ))}
              </div>
              <button type="button" className={homeStyles.removeAllLink} onClick={() => {
                setActiveFilters([]);
                setCurrentFilters({ types: ['service'], category: decodeURIComponent(category), minPrice: '', maxPrice: '', location: '', minRating: 0, sortBy: 'relevance' });
              }}>REMOVE ALL</button>
            </div>
          )}

          {/* Filter Drawer */}
          {filterOpen && (
            <>
              <div className={homeStyles.filterOverlay} onClick={() => setFilterOpen(false)} />
              <div className={homeStyles.filterDrawer}>
                <div className={homeStyles.filterDrawerHeader}>
                  <h3>Filter</h3>
                  <button className={homeStyles.closeBtn} onClick={() => setFilterOpen(false)}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                  </button>
                </div>
                <div className={homeStyles.filterDrawerContent}>
                  <FilterNoCategory
                    initialFilters={currentFilters}
                    onApply={(filters) => {
                      setCurrentFilters(filters);
                      setActiveFilters(generateChipsFromFilters(filters));
                      setFilterOpen(false);
                    }}
                    onReset={() => {
                      setActiveFilters([]);
                      setCurrentFilters({ types: ['service'], category: decodeURIComponent(category), minPrice: '', maxPrice: '', location: '', minRating: 0, sortBy: 'relevance' });
                    }}
                  />
                </div>
              </div>
            </>
          )}

          <div className={styles.productsGrid}>
            {filteredGigsData.length === 0 ? (
              <div className={styles.noResults}>No services found matching your filters</div>
            ) : (
              filteredGigsData.map((gig) => (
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
            ))
            )}
          </div>
        </div>
      </section>

  <Footer />
  <AppointmentsSidebar />
  <CartSidebar />
  <RentalSidebar />
  <CustomizeSidebar />
    </div>
  );
};

export default ServiceDetailsPage;
