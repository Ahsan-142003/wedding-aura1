import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import styles from './WeddingStore.module.css';
import { AppNavbar as Navbar } from '../MainPage/Navbar';
import { Footer } from '../MainPage/Footer';
import CartSidebar from '../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../ParlorSide/appointment/AppointmentsSidebar';
import RentalSidebar from '../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../Customization Side/customize sidebar/CustomizeSidebar';
import { Button } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faShoppingCart, faPalette } from '@fortawesome/free-solid-svg-icons';
import { FaMapMarkerAlt } from 'react-icons/fa';
import PopUpAddToCart from '../WeddingSide/pop up add  to cart/PopUpAddToCart';

const Weddingstore = ({ vendor = null, products = [], onViewProduct }) => {
  const { vendorId } = useParams();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(false);
  const [fetchedVendor, setFetchedVendor] = useState(null);
  const [fetchedProducts, setFetchedProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const followingInitialized = useRef(false);
  const [wishlistItems, setWishlistItems] = useState(new Set());
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const quantity = 1;
  const [activeFilter, setActiveFilter] = useState('All');

  // Toggle follow status (optimistic UI) with loading guard
  const toggleFollow = async () => {
  const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }

    if (followLoading) return; // prevent duplicate clicks
    setFollowLoading(true);

    const prevFollowing = isFollowing;
    const oldCount = fetchedVendor?.followersCount ?? 0;
    const optimisticCount = oldCount + (prevFollowing ? -1 : 1);

    // Optimistic update
    setIsFollowing(!prevFollowing);
    if (fetchedVendor) setFetchedVendor(v => v ? { ...v, followersCount: optimisticCount } : v);

    try {
      const res = await axios.post(
        `http://localhost:5000/api/vendor/follow/${fetchedVendor?._id || vendorId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data && res.data.action) {
        // mark we initialized from a user action so initFollowing won't overwrite
        followingInitialized.current = true;
        setIsFollowing(res.data.action === 'followed');
        if (fetchedVendor) {
          setFetchedVendor(prev => prev ? { ...prev, followersCount: res.data.followersCount } : prev);
        }
      }
    } catch (err) {
      console.error('Follow toggle failed:', err?.response?.data || err.message || err);
      // Revert optimistic update
      setIsFollowing(prevFollowing);
      if (fetchedVendor) setFetchedVendor(v => v ? { ...v, followersCount: oldCount } : v);
      const serverMsg = err?.response?.data || err.message || String(err);
      alert('Could not update follow state: ' + (serverMsg.error || serverMsg.message || JSON.stringify(serverMsg)));
    } finally {
      setFollowLoading(false);
    }
  };

  // Helper to convert backend image paths to full URL
  const toImageUrl = (path) => {
    if (!path) return '';
    const raw = String(path);
    if (/^https?:\/\//i.test(raw)) return raw;
    let normalized = raw.replace(/\\/g, '/').replace(/^backend\//i, '');
    if (!normalized.startsWith('/')) normalized = '/' + normalized;
    return `http://localhost:5000${normalized}`;
  };

  // Load wishlist from server
  const loadWishlist = async () => {
    try {
  const token = localStorage.getItem('token');
      if (!token) return;
      const res = await axios.get('http://localhost:5000/api/whishlist', { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      const saved = Array.isArray(res.data) ? res.data.map(i => String(i.itemId)) : [];
      setWishlistItems(new Set(saved));
    } catch (err) {
      console.warn('Could not load wishlist:', err.message || err);
    }
  };

  // Toggle wishlist item (supports Product or Rental)
  const toggleWishlist = async (productId, itemType = 'Product') => {
    const idStr = String(productId);
  const token = localStorage.getItem('token');
    if (!token) {
      setWishlistItems(prev => {
        const newSet = new Set(prev);
        if (newSet.has(idStr)) {
          newSet.delete(idStr);
        } else {
          newSet.add(idStr);
        }
        return newSet;
      });
      window.dispatchEvent(new Event('wishlistUpdated'));
      return;
    }

    try {
      await axios.post('http://localhost:5000/api/whishlist/toggle', 
        { itemId: productId, itemType }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      loadWishlist(); // Reload wishlist from server
      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (err) {
      console.warn('Wishlist toggle failed:', err.response?.data || err.message || err);
    }
  };

  // Add to cart function
  const handleAddToCart = async (item) => {
    try {
  const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }
      await axios.post(
        'http://localhost:5000/api/cart/add',
        { productId: item._id, quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Refresh cart UI globally and show popup
      window.dispatchEvent(new Event('cart:updated'));
      setSelectedProduct(item);
      setShowCartPopup(true);

      // Auto-hide after 5s
      setTimeout(() => setShowCartPopup(false), 5000);
    } catch (err) {
      const msg = err?.response?.data?.error || err.message;
      alert(`Add to cart failed: ${msg}`);
      console.error('Add to cart failed:', err?.response?.data || err.message);
    }
  };

  // Quick view function
  const handleQuickView = (item) => {
    if (!item?._id) return;
    if (item.__itemType === 'Rental') {
      navigate(`/rental/view-product/${item._id}`);
      return;
    }
    if (item.__itemType === 'Customization') {
      navigate(`/customize-details/${item._id}`);
      return;
    }
    navigate(`/wedding/view-product/${item._id}`);
  };

  // Fetch vendor and products data
  useEffect(() => {
    let mounted = true;
    if (vendor || !vendorId) return;
    
    setLoading(true);
    setError(null);
    
    const fetchStore = async () => {
      try {
        // Fetch vendor data. Try VendorDetails by id first (URL may contain VendorDetails._id)
        let vendorData = null;
        try {
          const detailsRes = await axios.get(`http://localhost:5000/api/vendor/details/id/${vendorId}`);
          vendorData = detailsRes.data?.vendor || detailsRes.data;
        } catch (err) {
          if (err.response?.status === 404) {
            // Fallback: try Vendor document by id
            try {
              const vendorRes = await axios.get(`http://localhost:5000/api/vendor/${vendorId}`);
              vendorData = vendorRes.data?.vendor || vendorRes.data;
            } catch (err2) {
              console.warn('Vendor not found by id:', err2?.response?.status || err2.message);
            }
          } else {
            console.error('Failed loading vendor details:', err.message || err);
          }
        }

        // If we have vendor data with email, try to get more details
        if (vendorData?.email) {
          try {
            const detailsRes = await axios.get(`http://localhost:5000/api/vendor/details/${encodeURIComponent(vendorData.email)}`);
            const vendorDetails = detailsRes.data?.vendor || detailsRes.data;
            if (vendorDetails) {
              vendorData = { ...vendorData, ...vendorDetails };
            }
          } catch (err) {
            console.debug('Vendor details by email not found');
          }
        }

        // Fetch products
        let productsData = [];
        try {
          const productsRes = await axios.get(`http://localhost:5000/api/products?vendorId=${vendorId}`);
          productsData = Array.isArray(productsRes.data) ? productsRes.data : [];
        } catch (err) {
          console.warn('Error fetching products by vendorId:', err?.response?.status || err.message);
        }

        // Also fetch rentals created by this vendor and include them in the store listing
        let rentalsData = [];
        try {
          const rentalsRes = await axios.get(`http://localhost:5000/api/rentals?vendorId=${vendorId}`);
          rentalsData = Array.isArray(rentalsRes.data) ? rentalsRes.data : [];
        } catch (err) {
          // Not all vendors have rentals; don't treat as fatal
          console.debug('No rentals found or error fetching rentals:', err?.response?.status || err.message);
        }

        // Fetch customization items created by this vendor
        let customizeData = [];
        try {
          const customizeRes = await axios.get(`http://localhost:5000/api/customize?vendorId=${vendorId}`);
          customizeData = Array.isArray(customizeRes.data) ? customizeRes.data : [];
        } catch (err) {
          console.debug('No customization products found or error fetching customize items:', err?.response?.status || err.message);
        }

        // If no products found and we have vendor email, try alternative approach
        if (productsData.length === 0 && vendorData?.email) {
          try {
            const vendorByEmailRes = await axios.get(`http://localhost:5000/api/vendor/email/${encodeURIComponent(vendorData.email)}`);
            const vendorRecord = vendorByEmailRes.data?.vendor || vendorByEmailRes.data;
            if (vendorRecord?._id) {
              const productsRes2 = await axios.get(`http://localhost:5000/api/products?vendorId=${vendorRecord._id}`);
              productsData = Array.isArray(productsRes2.data) ? productsRes2.data : [];
              if (customizeData.length === 0) {
                try {
                  const customizeRes2 = await axios.get(`http://localhost:5000/api/customize?vendorId=${vendorRecord._id}`);
                  customizeData = Array.isArray(customizeRes2.data) ? customizeRes2.data : [];
                } catch (err) {
                  console.debug('Fallback fetch for customization items failed:', err?.response?.status || err.message);
                }
              }
            }
          } catch (err) {
            console.warn('Fallback fetch by vendor email failed:', err?.response?.status || err.message);
          }
        }

        // Normalize image URLs and tag type
        const normalizedProducts = productsData.map(p => ({
          ...p,
          __itemType: 'Product',
          image: toImageUrl(p.image)
        }));

        const normalizedRentals = rentalsData.map(r => ({
          ...r,
          __itemType: 'Rental',
          image: toImageUrl(r.image)
        }));

        const normalizedCustomize = customizeData.map(c => ({
          ...c,
          __itemType: 'Customization',
          image: toImageUrl(c.image)
        }));

        // Combine products + customization + rentals (show product items first)
        const combined = [...normalizedProducts, ...normalizedCustomize, ...normalizedRentals];

        if (mounted) {
          setFetchedVendor(vendorData);
          setFetchedProducts(combined);
        }
      } catch (err) {
        console.error('Failed to load store:', err);
        if (mounted) {
          setError('Failed to load store data. Please try again later.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchStore();
    return () => { mounted = false; };
  }, [vendor, vendorId]);

  // Load wishlist on component mount
  useEffect(() => {
    loadWishlist();
    const onUpdated = () => loadWishlist();
    window.addEventListener('wishlistUpdated', onUpdated);

    return () => window.removeEventListener('wishlistUpdated', onUpdated);
  }, []);

  // Theme sync with Navbar: listen for themeChange and read localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') setDarkMode(true);
    const handler = (e) => {
      if (e && e.detail && typeof e.detail.dark === 'boolean') {
        setDarkMode(e.detail.dark);
      } else {
        // fallback: if a plain Event('themeChange') is fired, read localStorage
        const s = localStorage.getItem('theme');
        setDarkMode(s === 'dark');
      }
    };
    window.addEventListener('themeChange', handler);
    return () => window.removeEventListener('themeChange', handler);
  }, []);

  // Use passed props or fetched data
  const effectiveVendor = vendor || fetchedVendor;
  const effectiveProducts = (products && products.length > 0) ? products : fetchedProducts;

  // Initialize isFollowing when vendor data becomes available
  useEffect(() => {
    const initFollowing = async () => {
      if (!effectiveVendor) return;
  const token = localStorage.getItem('token');
      // If vendor object already contains followers array or followersCount, derive
      if (!token) return; // not logged in
      try {
        // decode JWT payload to get user id (no extra network call)
        const parts = token.split('.');
        if (parts.length < 2) return;
        const payload = JSON.parse(atob(parts[1]));
        const uid = payload.id || payload?.userId || payload?.sub;
        if (!uid) return;

        if (followingInitialized.current) return; // don't overwrite after user action
        if (Array.isArray(effectiveVendor.followers)) {
          const isFollowingNow = effectiveVendor.followers.some(f => String(f) === String(uid));
          setIsFollowing(!!isFollowingNow);
          followingInitialized.current = true;
        } else if (typeof effectiveVendor.followersCount === 'number') {
          // we don't know if user follows if followers array isn't present; leave untouched
        }
      } catch (err) {
        // ignore decode errors
      }
    };
    initFollowing();
  }, [effectiveVendor]);

  // Format shop name professionally
  const formatShopName = (name) => {
    if (!name) return 'Wedding Store';
    const trimmed = String(name).trim();
    
    // Handle special cases like "drmian" -> "Dr. Mian"
    const drConcat = trimmed.match(/^\s*dr([A-Za-z].*)$/i);
    if (drConcat) {
      const rest = drConcat[1].replace(/([A-Z])/g, ' $1').trim();
      return 'Dr. ' + rest.split(/\s+/).map(w => 
        w[0].toUpperCase() + w.slice(1).toLowerCase()
      ).join(' ');
    }
    
    // Title case for regular names
    return trimmed.split(/\s+/).map(w => 
      w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
    ).join(' ');
  };

  // Use only fetched or passed data
  const displayVendor = effectiveVendor || null;
  const displayProducts = (effectiveProducts && effectiveProducts.length > 0) ? effectiveProducts : [];

  const categorizedProducts = useMemo(() => {
    const buckets = { Product: [], Rental: [], Customization: [] };
    displayProducts.forEach(item => {
      if (item.__itemType === 'Rental') buckets.Rental.push(item);
      else if (item.__itemType === 'Customization') buckets.Customization.push(item);
      else buckets.Product.push(item);
    });
    return buckets;
  }, [displayProducts]);

  const filteredProducts = useMemo(() => {
    switch (activeFilter) {
      case 'Products':
        return categorizedProducts.Product;
      case 'Rental':
        return categorizedProducts.Rental;
      case 'Customization':
        return categorizedProducts.Customization;
      default:
        return displayProducts;
    }
  }, [activeFilter, categorizedProducts, displayProducts]);

  const filterConfig = useMemo(() => ([
    { key: 'All', label: 'All', count: displayProducts.length },
    { key: 'Products', label: 'Products', count: categorizedProducts.Product.length },
    { key: 'Customization', label: 'Customize', count: categorizedProducts.Customization.length },
    { key: 'Rental', label: 'Rental', count: categorizedProducts.Rental.length }
  ]), [categorizedProducts, displayProducts]);

  // Get cover and profile images
  const profileImage = displayVendor ? (displayVendor.imageUrls?.profilePicture || displayVendor.profilePicture || toImageUrl(displayVendor.profilePicture)) : '/images/store-avatar-placeholder.png';
  const shopName = displayVendor ? formatShopName(displayVendor.shopName || `${displayVendor.firstName || ''} ${displayVendor.lastName || ''}`.trim()) : 'Wedding Store';

  // Safe derived values
  const vendorCity = displayVendor?.city || displayVendor?.address || 'Lahore, Pakistan';
  const vendorDescription = displayVendor?.description || 'Your trusted partner for all wedding needs. We provide exceptional quality and service to make your special day unforgettable.';

  // Derive followers count from vendor data (support different shapes)
  const followersCount = (() => {
    if (!displayVendor) return '—';
    if (typeof displayVendor.followersCount === 'number') return displayVendor.followersCount;
    if (typeof displayVendor.followers === 'number') return displayVendor.followers;
    if (Array.isArray(displayVendor.followers)) return displayVendor.followers.length;
    // fallback common keys
    const alt = displayVendor.followers_count || displayVendor.followersCount || displayVendor.followers;
    if (typeof alt === 'string' && /^\d+$/.test(alt)) return Number(alt);
    if (typeof alt === 'number') return alt;
    return '—';
  })();

  // Calculate discounted price (20% off)
  const calculateDiscountedPrice = (price) => {
    const original = Number(price) || 0;
    return Math.round(original * 0.8);
  };

  // Loading state
  if (loading && !effectiveVendor && displayProducts.length === 0) {
    return (
      <div className={styles.weddingStorePage}>
        <Navbar />
        <div className={styles.storeLoadingState}>
          <div className={styles.storeLoadingSpinner}></div>
          <p>Loading store...</p>
        </div>
        <Footer />
      </div>
    );
  }

  // Error state
  if (error && !effectiveVendor) {
    return (
      <div className={styles.weddingStorePage}>
        <Navbar />
        <div className={styles.storeEmptyState}>
          <div className={styles.storeEmptyIcon}>⚠️</div>
          <h3 className={styles.storeEmptyTitle}>Something went wrong</h3>
          <p className={styles.storeEmptyDescription}>{error}</p>
          <button 
            className={styles.primaryActionBtn} 
            onClick={() => window.location.reload()}
            style={{marginTop: '20px'}}
          >
            🔄 Try Again
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className={`${styles.weddingStorePage} ${darkMode ? styles.darkMode : ''}`}>
      <Navbar />
      
      {/* Modern Hero Section */}
      <section className={styles.storeHeroSection}>
        <div className={styles.heroPattern} />
        <div className={styles.heroContentWrapper}>
          <img 
            className={styles.vendorProfileImage} 
            src={profileImage} 
            alt={shopName} 
          />
          <div className={styles.vendorInfoContainer}>
            <h1 className={styles.storeMainTitle}>{shopName}</h1>
            <p className={styles.storeSubtitle}>Premium Wedding Solutions</p>
            <p className={styles.storeDescriptionText}>
              {vendorDescription}
            </p>
            
            <div className={styles.vendorStatsContainer}>
              <div className={styles.statItemBox}>
                <div className={styles.statNumberValue}>{displayProducts.length}+</div>
                <p className={styles.statLabelText}>Products</p>
              </div>
              <div className={styles.statItemBox}>
                <div className={styles.statNumberValue}>4.8★</div>
                <p className={styles.statLabelText}>Rating</p>
              </div>
              <div className={styles.statItemBox}>
                <div className={styles.statNumberValue}>{typeof followersCount === 'number' ? `${followersCount}+` : followersCount}</div>
                <p className={styles.statLabelText}>Followers</p>
              </div>
            </div>
            
            <div className={styles.storeActionButtons}>
              <button className={styles.primaryActionBtn}>
                📞 Contact Now
              </button>
              <button 
                className={styles.secondaryActionBtn}
                onClick={toggleFollow}
                disabled={followLoading}
              >
                {isFollowing ? 'Unfollow' : 'Follow'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className={styles.storeMainContent}>
        
        {/* Products Section */}
        <section className={styles.productsSectionWrapper}>
          <div className={styles.sectionHeaderContainer}>
            <h2 className={styles.sectionMainTitle}>Our Collection</h2>
            <p className={styles.sectionSubtitleText}>
              Discover our exquisite range of wedding products curated to make your special day unforgettable
            </p>
          </div>
          
          {displayProducts.length > 0 && (
            <div className={styles.storeFilterBar}>
              {filterConfig.map(filter => (
                <button
                  key={filter.key}
                  type="button"
                  className={`${styles.storeFilterButton} ${activeFilter === filter.key ? styles.storeFilterButtonActive : ''}`}
                  onClick={() => setActiveFilter(filter.key)}
                >
                  {filter.label}
                  <span className={styles.storeFilterCount}>({filter.count})</span>
                </button>
              ))}
            </div>
          )}

          {filteredProducts.length > 0 ? (
            <div className={styles.storeProductsGrid}>
              {filteredProducts.map((product) => (
                <div key={product._id} className={styles.storeProductCard}>
                  {/* Wishlist Button */}
                  <button
                    type="button"
                    className={`${styles.storeWishlistBtn} ${wishlistItems.has(String(product._id)) ? styles.storeWishlistActive : ''}`}
                    onClick={() => toggleWishlist(
                      product._id,
                      product.__itemType === 'Rental'
                        ? 'Rental'
                        : product.__itemType === 'Customization'
                          ? 'Customization'
                          : 'Product'
                    )}
                  >
                    <FontAwesomeIcon icon={faHeart} />
                  </button>

                  {/* Product Image */}
                  <div className={styles.storeProductImageWrapper}>
                    <img
                      src={product.image || '/images/product-placeholder.jpg'}
                      alt={product.name}
                      className={styles.storeProductImage}
                      loading="lazy"
                    />
                    {/* Quick View Overlay */}
                    <div className={styles.storeQuickViewOverlay}>
                      <button
                        className={styles.storeQuickViewBtn}
                        onClick={() => handleQuickView(product)}
                      >
                        <FontAwesomeIcon icon={faEye} /> Quick View
                      </button>
                    </div>
                  </div>

                  {/* Product Info */}
                  <div className={styles.storeProductInfo}>
                    <h4 className={styles.storeProductTitle}>{product.name}</h4>

                    {/* Price Section (handle Product / Rental / Customization) - use item sale fields when present */}
                    <div className={styles.storePriceWrapper}>
                      {product.__itemType === 'Rental' ? (
                        (() => {
                          const original = Number(product.price) || 0;
                          const isOnSale = !!product.isOnSale;
                          const salePercent = Number(product.salePercentage) || 0;
                          const discounted = (isOnSale && salePercent > 0) ? Math.round(original * (1 - salePercent / 100)) : original;
                          return (
                            <>
                              <div className={styles.storePriceRow}>
                                <span className={`${styles.storeCurrentPrice} ${String(discounted).length > 7 ? styles.storeLongPrice : ''}`}>Rs.{discounted}</span>
                                {original > 0 && discounted < original && (
                                  <span className={`${styles.storeOriginalPrice} ${String(original).length > 7 ? styles.storeLongPrice : ''}`}>Rs.{original}</span>
                                )}
                              </div>
                              {isOnSale && salePercent > 0 && (
                                <span className={styles.storeDiscountBadge}>{salePercent}% OFF</span>
                              )}
                            </>
                          );
                        })()
                      ) : product.__itemType === 'Customization' ? (
                        (() => {
                          const base = Number(product.price || product.basePrice) || 0;
                          const isOnSale = !!product.isOnSale;
                          const salePercent = Number(product.salePercentage) || 0;
                          const discounted = (isOnSale && salePercent > 0) ? Math.round(base * (1 - salePercent / 100)) : Math.round(base * 0.85);
                          return (
                            <>
                              <div className={styles.storePriceRow}>
                                <span className={`${styles.storeCurrentPrice} ${String(discounted).length > 7 ? styles.storeLongPrice : ''}`}>Rs.{discounted || base}</span>
                                {base > 0 && discounted < base && (
                                  <span className={`${styles.storeOriginalPrice} ${String(base).length > 7 ? styles.storeLongPrice : ''}`}>Rs.{base}</span>
                                )}
                              </div>
                              {isOnSale && salePercent > 0 ? (
                                <span className={styles.storeDiscountBadge}>{salePercent}% OFF</span>
                              ) : (base > 0 && discounted !== base && (
                                <span className={styles.storeDiscountBadge}>15% OFF</span>
                              ))}
                            </>
                          );
                        })()
                      ) : (
                        (() => {
                          const original = Number(product.price) || 0;
                          const isOnSale = !!product.isOnSale;
                          const salePercent = Number(product.salePercentage) || 0;
                          const discounted = (isOnSale && salePercent > 0) ? Math.round(original * (1 - salePercent / 100)) : original;
                          return (
                            <>
                              <div className={styles.storePriceRow}>
                                <span className={`${styles.storeCurrentPrice} ${String(discounted).length > 7 ? styles.storeLongPrice : ''}`}>Rs.{discounted}</span>
                                {original > 0 && discounted < original && (
                                  <span className={`${styles.storeOriginalPrice} ${String(original).length > 7 ? styles.storeLongPrice : ''}`}>Rs.{original}</span>
                                )}
                              </div>
                              {isOnSale && salePercent > 0 && (
                                <span className={styles.storeDiscountBadge}>{salePercent}% OFF</span>
                              )}
                            </>
                          );
                        })()
                      )}
                    </div>

                    {/* Location + Rating */}
                    <div className={styles.storeRatingWrapper}>
                      <span className={styles.storeLocationInline}>
                        <FaMapMarkerAlt /> {product.location || '—'}
                      </span>
                      <span className={styles.storeInlineDivider}></span>
                      <div className={styles.storeStarRating}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <span key={i} className={i < 4 ? styles.storeFilledStar : styles.storeEmptyStar}>★</span>
                        ))}
                      </div>
                      <span className={styles.storeReviewCount}>(120)</span>
                    </div>

                    {/* Action Button (Add to Cart / Book Now) */}
                    <div className={styles.storeCartBtnContainer}>
                      {product.__itemType === 'Rental' ? (
                        <button className={styles.storeAddToCartBtn} onClick={() => handleAddToCart(product)}>
                          <FontAwesomeIcon icon={faShoppingCart} /> Rent Now
                        </button>
                      ) : product.__itemType === 'Customization' ? (
                        <button className={styles.storeAddToCartBtn} onClick={() => navigate(`/customize-details/${product._id}`)}>
                          <FontAwesomeIcon icon={faPalette} /> Customize Now
                        </button>
                      ) : (
                        <button className={styles.storeAddToCartBtn} onClick={() => handleAddToCart(product)}>
                          <FontAwesomeIcon icon={faShoppingCart} /> Add to Cart
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.storeEmptyState}>
              <div className={styles.storeEmptyIcon}>📦</div>
              <h3 className={styles.storeEmptyTitle}>No Items Available</h3>
              <p className={styles.storeEmptyDescription}>
                {activeFilter === 'Products' && 'This store has not listed any standard products yet.'}
                {activeFilter === 'Customization' && 'No customization services are available from this store at the moment.'}
                {activeFilter === 'Rental' && 'Rental items are not available right now.'}
                {activeFilter === 'All' && 'This store has not added any items yet. Check back later for updates.'}
              </p>
            </div>
          )}
        </section>

       

       
      </main>

      {/* Cart Popup Modal */}
      <PopUpAddToCart
        isOpen={showCartPopup}
        onClose={() => setShowCartPopup(false)}
        product={selectedProduct || {}}
        itemType={selectedProduct?.__itemType}
        quantity={quantity}
        onViewCart={() => {
          window.dispatchEvent(new Event('cart:open'));
          setShowCartPopup(false);
        }}
        onCheckout={() => {
          setShowCartPopup(false);
          navigate('/checkout');
        }}
        onContinueShopping={() => setShowCartPopup(false)}
        getImageUrl={toImageUrl}
      />

      {/* Global sidebars */}
    <AppointmentsSidebar />
    <CartSidebar />
  <RentalSidebar />
  <CustomizeSidebar />

      <Footer />
    </div>
  );
};

export default Weddingstore;

