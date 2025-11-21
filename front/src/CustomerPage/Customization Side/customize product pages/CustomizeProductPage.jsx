import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import styles from './CustomizeProductPage.module.css';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
// Removed PopUpAddToCart; customize flows navigate directly to details page
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../customize sidebar/CustomizeSidebar';
import { FaMapMarkerAlt } from 'react-icons/fa';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye, faShoppingCart, faHeart } from '@fortawesome/free-solid-svg-icons';
import FilterNoCategory from '../../Filter/FilterNoCategory';
import homeStyles from '../../MainPage/Home.module.css';
import filterStyle from '../../Filter/Filter.module.css';

const CustomizeProductPage = () => {
  const { category } = useParams();
  const [customizations, setCustomizations] = useState([]);
  const [filteredCustomizations, setFilteredCustomizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [image, setImage] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const [wishlist, setWishlist] = useState([]);

  // Filter state
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState([]);
  const [currentFilters, setCurrentFilters] = useState({
    types: ['customize'],
    category: decodeURIComponent(category),
    minPrice: '',
    maxPrice: '',
    location: '',
    minRating: 0,
    sortBy: 'relevance'
  });

  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';

  const getImageUrl = useCallback((path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `${API_BASE}${path.startsWith('/') ? path : '/' + path}`;
  }, [API_BASE]);

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    const fetchCustomizations = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_BASE}/api/customize`, { signal: controller.signal });
        if (!mounted) return;
        
        // Filter by category
        const filtered = (res.data || []).filter(item => 
          item.category && item.category.toLowerCase() === decodeURIComponent(category).toLowerCase()
        );
        setCustomizations(filtered);

        // banner image from navigation state if provided
        const passedImage = location?.state?.categoryImage;
        if (passedImage) setImage(getImageUrl(passedImage));
        else if (filtered.length) {
          const pimg = filtered[0].image || '';
          if (pimg) setImage(getImageUrl(pimg));
        }
      } catch (err) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        console.error('Failed to load customizations for category', err);
        setError('Failed to load customizations');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchCustomizations();
    return () => { mounted = false; controller.abort(); };
  }, [category, location, API_BASE, getImageUrl]);

  // load wishlist from server if logged in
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
  }, [API_BASE]);

  // Apply filters
  useEffect(() => {
    if (!customizations || customizations.length === 0) {
      setFilteredCustomizations([]);
      return;
    }

    let filtered = [...customizations];
    const getPrice = (item) => Number(item.price || item.basePrice) || 0;

    if (currentFilters) {
      // Price range
      if (currentFilters.minPrice !== null && currentFilters.minPrice !== '') {
        filtered = filtered.filter(item => getPrice(item) >= Number(currentFilters.minPrice));
      }
      if (currentFilters.maxPrice !== null && currentFilters.maxPrice !== '') {
        filtered = filtered.filter(item => getPrice(item) <= Number(currentFilters.maxPrice));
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
          filtered.sort((a, b) => getPrice(a) - getPrice(b));
          break;
        case 'price_high':
          filtered.sort((a, b) => getPrice(b) - getPrice(a));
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

    setFilteredCustomizations(filtered);
  }, [customizations, currentFilters]);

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

  // No add-to-cart from category grid; navigate to details instead

  if (loading) return <div style={{padding:40}}>Loading...</div>;
  if (error) return <div style={{padding:40}}>{error}</div>;

  const handleQuickView = (item) => {
    if (!item?._id) return;
    navigate(`/customize-details/${item._id}`);
  };

  const toggleWishlist = (id) => {
    // Convert id to string for consistent comparison
    const itemIdStr = String(id);
    
  const token = localStorage.getItem('token');
    if (!token) {
      setWishlist((prev) => (prev.includes(itemIdStr) ? prev.filter((x) => x !== itemIdStr) : [...prev, itemIdStr]));
      window.dispatchEvent(new Event('wishlistUpdated'));
      return;
    }
    
    // Optimistically update UI first
    const wasInWishlist = wishlist.includes(itemIdStr);
    setWishlist(prev => wasInWishlist ? prev.filter(x => x !== itemIdStr) : [...prev, itemIdStr]);
    
    axios.post(`${API_BASE}/api/whishlist/toggle`, { itemId: id, itemType: 'Customization' }, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        // Server confirmed the action
        if (res.data && res.data.action === 'added') {
          setWishlist(prev => prev.includes(itemIdStr) ? prev : [...prev, itemIdStr]);
        } else if (res.data && res.data.action === 'removed') {
          setWishlist(prev => prev.filter(x => x !== itemIdStr));
        }
        window.dispatchEvent(new Event('wishlistUpdated'));
      })
      .catch(err => {
        console.warn('Wishlist toggle failed:', err.response?.data || err.message || err);
        // Revert optimistic update on error
        setWishlist(prev => wasInWishlist ? [...prev, itemIdStr] : prev.filter(x => x !== itemIdStr));
      });
  };

  return (
    <div>
      <Navbar />
      <section
        className={styles.heroBanner}
        style={image ? { backgroundImage: `url(${image})` } : undefined}
      >
        <div className={styles.heroOverlay}>
          <div className={styles.heroText}>
            <h1 className={styles.heroTitle}>{decodeURIComponent(category)}</h1>
            <p className={styles.heroSubtitle}>Explore customizations in {decodeURIComponent(category)}</p>
          </div>
        </div>
      </section>

      <main className={styles.main}>
        <div className={styles.containerGrid}>
          {/* Filter Controls */}
          <div className={homeStyles.filterButtonWrapper}>
            <button className={homeStyles.filterButton} onClick={() => setFilterOpen(true)}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              FILTERS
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
                setCurrentFilters({ types: ['customize'], category: decodeURIComponent(category), minPrice: '', maxPrice: '', location: '', minRating: 0, sortBy: 'relevance' });
              }}>REMOVE ALL</button>
            </div>
          )}

          {/* Filter Drawer */}
          {filterOpen && (
            <>
              <div className={homeStyles.filterOverlay} onClick={() => setFilterOpen(false)} />
              <div className={homeStyles.filterDrawer}>
                <div className={filterStyle.filterStyleHeader}>
                  <h3 className={filterStyle.filterStyleHeaderTitle}>Filters</h3>
                  <button className={filterStyle.filterStyleHeaderCloseBtn} onClick={() => setFilterOpen(false)}>×</button>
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
                      setCurrentFilters({ types: ['customize'], category: decodeURIComponent(category), minPrice: '', maxPrice: '', location: '', minRating: 0, sortBy: 'relevance' });
                    }}
                  />
                </div>
              </div>
            </>
          )}

          <div className={styles.productsGrid}>
          {filteredCustomizations.length === 0 ? (
            <div className={styles.noResults}>No customizations found matching your filters</div>
          ) : (
            filteredCustomizations.map((item) => (
            <div key={item._id} className={`${styles.productCard} ${styles.hoverEffect}`}>
              <button
                type="button"
                className={`${styles.wishlistBtn || ''} ${wishlist.includes(item._id) ? styles.activeWishlist || '' : ''}`}
                onClick={() => toggleWishlist(item._id)}
                aria-label="Add to wishlist"
              >
                <FontAwesomeIcon icon={faHeart} />
              </button>

              <div className={styles.productImageWrapper}>
                <img src={getImageUrl(item.image)} alt={item.name} className={styles.productImage} />
                <div className={styles.quickViewOverlay || ''}>
                  <button type="button" className={styles.quickViewBtn || ''} onClick={() => handleQuickView(item)}>
                    <FontAwesomeIcon icon={faEye} /> Quick View
                  </button>
                </div>
              </div>

              <div className={styles.productInfo}>
                <h4 className={styles.productTitle}>{item.name}</h4>
                <div className={styles.priceWrapper || ''}>
                  {(() => {
                    const original = Number(item.price || item.basePrice) || 0;
                    const isOnSale = !!item.isOnSale;
                    const salePercent = Number(item.salePercentage) || 0;
                    const discounted = (isOnSale && salePercent > 0) ? Math.round(original * (1 - salePercent / 100)) : Math.round(original * 0.85);
                    return (
                      <>
                        <div className={styles.priceRow || ''}>
                          <span className={`${styles.currentPrice || ''} ${String(discounted).length > 7 ? styles.longPrice || '' : ''}`}>Rs.{discounted}</span>
                          {original > 0 && discounted < original && (
                            <span className={`${styles.originalPrice || ''} ${String(original).length > 7 ? styles.longPrice || '' : ''}`}>Rs.{original}</span>
                          )}
                        </div>
                        {isOnSale && salePercent > 0 ? (
                          <span className={styles.discountBadge || ''}>{salePercent}% OFF</span>
                        ) : (
                          <span className={styles.discountBadge || ''}>15% OFF</span>
                        )}
                      </>
                    );
                  })()}
                </div>

                <div className={styles.ratingWrapper || ''}>
                  <span className={styles.locationInline || ''}><FaMapMarkerAlt className={styles.locationIcon || ''} /> {item.location || '—'}</span>
                  <span className={styles.inlineDivider || ''}></span>
                  <div className={styles.starRating || ''}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span key={i} className={i < 4 ? styles.filledStar || '' : styles.emptyStar || ''}>★</span>
                    ))}
                  </div>
                  <span className={styles.reviewCount || ''}>(120)</span>
                </div>

                <div className={styles.cartBtnContainer || ''}>
                  <button type="button" className={styles.addToCartBtn} onClick={() => handleQuickView(item)}>
                    <FontAwesomeIcon icon={faShoppingCart} style={{ marginRight: 6 }} /> Customize Now
                  </button>
                </div>
              </div>
            </div>
          ))
          )}
          </div>
        </div>
      </main>

      <Footer />
      <AppointmentsSidebar />
      <CartSidebar />
      <RentalSidebar />
      <CustomizeSidebar />
  {/* Removed cart popup; customization actions now route to details directly */}
    </div>
  );
};

export default CustomizeProductPage;
