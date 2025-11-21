import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import styles from './ParlorStore.module.css';
import { AppNavbar as Navbar } from '../MainPage/Navbar';
import { Footer } from '../MainPage/Footer';
import AppointmentsSidebar from '../ParlorSide/appointment/AppointmentsSidebar';
import CartSidebar from '../WeddingSide/cart sidebar/cartSidebar';
import CustomizeSidebar from '../Customization Side/customize sidebar/CustomizeSidebar';
// RentalSidebar removed on Parlor store (not relevant here)
import { Button } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faCalendarAlt } from '@fortawesome/free-solid-svg-icons';
import { FaMapMarkerAlt, FaStar } from 'react-icons/fa';

const ParlorStore = ({ vendor = null, services = [], onViewService }) => {
  const { vendorId } = useParams();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(false);
  const [fetchedVendor, setFetchedVendor] = useState(null);
  const [fetchedServices, setFetchedServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const followingInitialized = useRef(false);
  const [wishlistItems, setWishlistItems] = useState(new Set());
  const [showAppointmentPopup, setShowAppointmentPopup] = useState(false);
  const [selectedService, setSelectedService] = useState(null);

  
  // Toggle follow status (optimistic UI) with loading guard
  const toggleFollow = async () => {
  const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }

    if (followLoading) return;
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

  // Toggle wishlist item
  const toggleWishlist = async (serviceId) => {
  const token = localStorage.getItem('token');
    if (!token) {
      setWishlistItems(prev => {
        const newSet = new Set(prev);
        if (newSet.has(serviceId)) {
          newSet.delete(serviceId);
        } else {
          newSet.add(serviceId);
        }
        return newSet;
      });
      window.dispatchEvent(new Event('wishlistUpdated'));
      return;
    }

    try {
      await axios.post('http://localhost:5000/api/whishlist/toggle', 
        { itemId: serviceId, itemType: 'Service' }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      loadWishlist();
      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (err) {
      console.warn('Wishlist toggle failed:', err.response?.data || err.message || err);
    }
  };

  // Book appointment function — navigate to Appointment page
  const handleBookAppointment = (service) => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }

    if (!service || !service._id) return;
    navigate(`/appointment/${service._id}`);
  };

  // Quick view function
  const handleQuickView = (service) => {
    if (!service?._id) return;
    // Quick view should go to the appointment page where users can see details and book
    navigate(`/appointment/${service._id}`);
  };

  // Fetch vendor and services data
  useEffect(() => {
    let mounted = true;
    if (vendor || !vendorId) return;
    
    setLoading(true);
    setError(null);
    
    const fetchStore = async () => {
      try {
        // Fetch vendor data
        let vendorData = null;
        try {
          const detailsRes = await axios.get(`http://localhost:5000/api/vendor/details/id/${vendorId}`);
          vendorData = detailsRes.data?.vendor || detailsRes.data;
        } catch (err) {
          if (err.response?.status === 404) {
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

        // Fetch services
        let servicesData = [];
        try {
          const servicesRes = await axios.get(`http://localhost:5000/api/services?vendorId=${vendorId}`);
          servicesData = Array.isArray(servicesRes.data) ? servicesRes.data : [];
        } catch (err) {
          console.warn('Error fetching services by vendorId:', err?.response?.status || err.message);
        }

        // If no services found and we have vendor email, try alternative approach
        if (servicesData.length === 0 && vendorData?.email) {
          try {
            const vendorByEmailRes = await axios.get(`http://localhost:5000/api/vendor/email/${encodeURIComponent(vendorData.email)}`);
            const vendorRecord = vendorByEmailRes.data?.vendor || vendorByEmailRes.data;
            if (vendorRecord?._id) {
              const servicesRes2 = await axios.get(`http://localhost:5000/api/services?vendorId=${vendorRecord._id}`);
              servicesData = Array.isArray(servicesRes2.data) ? servicesRes2.data : [];
            }
          } catch (err) {
            console.warn('Fallback fetch by vendor email failed:', err?.response?.status || err.message);
          }
        }

        // Normalize image URLs for services
        const normalizedServices = servicesData.map(s => ({
          ...s,
          image: toImageUrl(s.image),
          duration: s.duration || '1 hour',
          category: s.category || 'Beauty Service'
        }));

        if (mounted) {
          setFetchedVendor(vendorData);
          setFetchedServices(normalizedServices);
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

  // Theme sync with Navbar
  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') setDarkMode(true);
    const handler = (e) => {
      if (e && e.detail && typeof e.detail.dark === 'boolean') {
        setDarkMode(e.detail.dark);
      } else {
        const s = localStorage.getItem('theme');
        setDarkMode(s === 'dark');
      }
    };
    window.addEventListener('themeChange', handler);
    return () => window.removeEventListener('themeChange', handler);
  }, []);

  // Use passed props or fetched data
  const effectiveVendor = vendor || fetchedVendor;
  const effectiveServices = (services && services.length > 0) ? services : fetchedServices;

  // Initialize isFollowing when vendor data becomes available
  useEffect(() => {
    const initFollowing = async () => {
      if (!effectiveVendor) return;
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
        const parts = token.split('.');
        if (parts.length < 2) return;
        const payload = JSON.parse(atob(parts[1]));
        const uid = payload.id || payload?.userId || payload?.sub;
        if (!uid) return;

        if (followingInitialized.current) return;
        if (Array.isArray(effectiveVendor.followers)) {
          const isFollowingNow = effectiveVendor.followers.some(f => String(f) === String(uid));
          setIsFollowing(!!isFollowingNow);
          followingInitialized.current = true;
        }
      } catch (err) {
        // ignore decode errors
      }
    };
    initFollowing();
  }, [effectiveVendor]);

  // Format shop name professionally
  const formatShopName = (name) => {
    if (!name) return 'Beauty Parlor';
    const trimmed = String(name).trim();
    
    // Handle special cases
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
  const displayServices = (effectiveServices && effectiveServices.length > 0) ? effectiveServices : [];

  // Get profile image and shop name
  const profileImage = displayVendor ? (displayVendor.imageUrls?.profilePicture || displayVendor.profilePicture || toImageUrl(displayVendor.profilePicture)) : '/images/parlor-avatar-placeholder.png';
  const shopName = displayVendor ? formatShopName(displayVendor.shopName || `${displayVendor.firstName || ''} ${displayVendor.lastName || ''}`.trim()) : 'Beauty Parlor';

  // Safe derived values
  const vendorCity = displayVendor?.city || displayVendor?.address || 'Lahore, Pakistan';
  const vendorDescription = displayVendor?.description || 'Your trusted beauty and wellness partner. We provide exceptional services to make you look and feel your best.';

  // Derive followers count from vendor data
  const followersCount = (() => {
    if (!displayVendor) return '—';
    if (typeof displayVendor.followersCount === 'number') return displayVendor.followersCount;
    if (typeof displayVendor.followers === 'number') return displayVendor.followers;
    if (Array.isArray(displayVendor.followers)) return displayVendor.followers.length;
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
  if (loading && !effectiveVendor && displayServices.length === 0) {
    return (
      <div className={styles.parlorStorePage}>
        <Navbar />
        <div className={styles.storeLoadingState}>
          <div className={styles.storeLoadingSpinner}></div>
          <p>Loading parlor...</p>
        </div>
        <Footer />
      </div>
    );
  }

  // Error state
  if (error && !effectiveVendor) {
    return (
      <div className={styles.parlorStorePage}>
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
    <div className={`${styles.parlorStorePage} ${darkMode ? styles.darkMode : ''}`}>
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
            <p className={styles.storeSubtitle}>Premium Beauty & Wellness</p>
            <p className={styles.storeDescriptionText}>
              {vendorDescription}
            </p>
            
            <div className={styles.vendorStatsContainer}>
              <div className={styles.statItemBox}>
                <div className={styles.statNumberValue}>{displayServices.length}+</div>
                <p className={styles.statLabelText}>Services</p>
              </div>
              <div className={styles.statItemBox}>
                <div className={styles.statNumberValue}>4.9★</div>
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
        
        {/* Services Section */}
        <section className={styles.servicesSectionWrapper}>
          <div className={styles.sectionHeaderContainer}>
            <h2 className={styles.sectionMainTitle}>Our Services</h2>
            <p className={styles.sectionSubtitleText}>
              Discover our exquisite range of beauty and wellness services curated to make you look and feel amazing
            </p>
          </div>
          
          {displayServices.length > 0 ? (
            <div className={styles.storeServicesGrid}>
              {displayServices.map((service) => (
                <div key={service._id} className={styles.storeServiceCard}>
                  {/* Wishlist Button */}
                  <button
                    type="button"
                    className={`${styles.storeWishlistBtn} ${wishlistItems.has(service._id) ? styles.storeWishlistActive : ''}`}
                    onClick={() => toggleWishlist(service._id)}
                  >
                    <FontAwesomeIcon icon={faHeart} />
                  </button>

                  {/* Service Image */}
                  <div className={styles.storeServiceImageWrapper}>
                    <img
                      src={service.image || '/images/service-placeholder.jpg'}
                      alt={service.name}
                      className={styles.storeServiceImage}
                      loading="lazy"
                    />
                    {/* Quick View Overlay */}
                    <div className={styles.storeQuickViewOverlay}>
                      <button
                        className={styles.storeQuickViewBtn}
                        onClick={() => handleQuickView(service)}
                      >
                        <FontAwesomeIcon icon={faEye} /> Quick View
                      </button>
                    </div>
                  </div>

                  {/* Service Info */}
                  <div className={styles.storeServiceInfo}>
                    <h4 className={styles.storeServiceTitle}>{service.name}</h4>
                   

                    {/* Price Section */}
                    <div className={styles.storePriceWrapper}>
                      {(() => {
                        const original = Number(service.price) || 0;
                        const isOnSale = !!service.isOnSale;
                        const salePercent = Number(service.salePercentage) || 0;
                        const discounted = (isOnSale && salePercent > 0) ? Math.round(original * (1 - salePercent / 100)) : original;
                        return (
                          <>
                            <div className={styles.storePriceRow}>
                              <span className={`${styles.storeCurrentPrice} ${String(discounted).length > 7 ? styles.storeLongPrice : ''}`}>
                                Rs.{discounted}
                              </span>
                              {original > 0 && discounted < original && (
                                <span className={`${styles.storeOriginalPrice} ${String(original).length > 7 ? styles.storeLongPrice : ''}`}>
                                  Rs.{original}
                                </span>
                              )}
                            </div>
                            {isOnSale && salePercent > 0 && (
                              <span className={styles.storeDiscountBadge}>{salePercent}% OFF</span>
                            )}
                          </>
                        );
                      })()}
                    </div>

                    {/* Location + Rating */}
                    <div className={styles.storeRatingWrapper}>
                      <span className={styles.storeLocationInline}>
                        <FaMapMarkerAlt /> {service.location || vendorCity}
                      </span>
                      <span className={styles.storeInlineDivider}></span>
                      <div className={styles.storeStarRating}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <span key={i} className={i < 4 ? styles.storeFilledStar : styles.storeEmptyStar}>★</span>
                        ))}
                      </div>
                      <span className={styles.storeReviewCount}>(98)</span>
                    </div>

                    {/* Book Appointment Button */}
                    <div className={styles.storeAppointmentBtnContainer}>
                      <button
                        className={styles.storeBookAppointmentBtn}
                        onClick={() => handleBookAppointment(service)}
                      >
                        <FontAwesomeIcon icon={faCalendarAlt} /> Book Appointment
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.storeEmptyState}>
              <div className={styles.storeEmptyIcon}>💅</div>
              <h3 className={styles.storeEmptyTitle}>No Services Available</h3>
              <p className={styles.storeEmptyDescription}>
                This parlor hasn't added any services yet. Check back later for updates.
              </p>
            </div>
          )}
        </section>

        

        
      </main>

      
  <AppointmentsSidebar />
  <CartSidebar />
  <CustomizeSidebar />

      <Footer />
    </div>
  );
};

export default ParlorStore;