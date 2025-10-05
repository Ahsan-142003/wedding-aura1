import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import styles from './Weddingstore.module.css';
import { AppNavbar as Navbar } from '../MainPage/Navbar';
import { Footer } from '../MainPage/Footer';
import CartSidebar from '../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../ParlorSide/appointment/AppointmentsSidebar';

const Weddingstore = ({ vendor = null, products = [], onViewProduct }) => {
  const { vendorId } = useParams();
  const [fetchedVendor, setFetchedVendor] = useState(null);
  const [fetchedProducts, setFetchedProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('theme');
      return saved === 'dark';
    } catch (e) {
      return false;
    }
  });
  const [wishlistItems, setWishlistItems] = useState(new Set());

  // Toggle follow status
  const toggleFollow = () => {
    setIsFollowing(prev => !prev);
  };

  // Toggle wishlist item
  const toggleWishlist = (productId) => {
    setWishlistItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(productId)) {
        newSet.delete(productId);
      } else {
        newSet.add(productId);
      }
      return newSet;
    });
  };

  // Listen for global theme change events dispatched by Navbar
  useEffect(() => {
    const handler = (e) => {
      try {
        // Support both shapes: { detail: { dark: boolean } } (used in Home)
        // and { detail: { theme: 'dark'|'light' } } (older/alternate shape)
        if (e && e.detail) {
          if (typeof e.detail.dark === 'boolean') {
            setDarkMode(e.detail.dark);
            return;
          }
          if (typeof e.detail.theme === 'string') {
            setDarkMode(e.detail.theme === 'dark');
            return;
          }
        }
        // Fallback to localStorage
        const saved = localStorage.getItem('theme');
        setDarkMode(saved === 'dark');
      } catch (err) {
        // ignore
      }
    };

    window.addEventListener('themeChange', handler);
    return () => window.removeEventListener('themeChange', handler);
  }, []);

  // Helper to convert backend image paths to full URL
  const toImageUrl = (path) => {
    if (!path) return '';
    const raw = String(path);
    if (/^https?:\/\//i.test(raw)) return raw;
    let normalized = raw.replace(/\\/g, '/').replace(/^backend\//i, '');
    if (!normalized.startsWith('/')) normalized = '/' + normalized;
    return `http://localhost:5000${normalized}`;
  };

  // Fetch vendor and products data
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
          const vendorRes = await axios.get(`http://localhost:5000/api/vendor/${vendorId}`);
          vendorData = vendorRes.data?.vendor || vendorRes.data;
        } catch (err) {
          if (err.response?.status === 404) {
            try {
              const detailsRes = await axios.get(`http://localhost:5000/api/vendor/details/id/${vendorId}`);
              vendorData = detailsRes.data?.vendor || detailsRes.data;
            } catch (err2) {
              console.warn('Vendor not found by id:', err2?.response?.status || err2.message);
            }
          } else {
            console.error('Failed loading vendor:', err.message || err);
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

        // If no products found and we have vendor email, try alternative approach
        if (productsData.length === 0 && vendorData?.email) {
          try {
            const vendorByEmailRes = await axios.get(`http://localhost:5000/api/vendor/email/${encodeURIComponent(vendorData.email)}`);
            const vendorRecord = vendorByEmailRes.data?.vendor || vendorByEmailRes.data;
            if (vendorRecord?._id) {
              const productsRes2 = await axios.get(`http://localhost:5000/api/products?vendorId=${vendorRecord._id}`);
              productsData = Array.isArray(productsRes2.data) ? productsRes2.data : [];
            }
          } catch (err) {
            console.warn('Fallback fetch by vendor email failed:', err?.response?.status || err.message);
          }
        }

        // Normalize image URLs for products
        const normalizedProducts = productsData.map(p => ({
          ...p,
          image: toImageUrl(p.image)
        }));

        if (mounted) {
          setFetchedVendor(vendorData);
          setFetchedProducts(normalizedProducts);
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

  // Use passed props or fetched data
  const effectiveVendor = vendor || fetchedVendor;
  const effectiveProducts = (products && products.length > 0) ? products : fetchedProducts;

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

  // Get cover and profile images
  const profileImage = displayVendor ? (displayVendor.imageUrls?.profilePicture || displayVendor.profilePicture || toImageUrl(displayVendor.profilePicture)) : '/images/store-avatar-placeholder.png';
  const shopName = displayVendor ? formatShopName(displayVendor.shopName || `${displayVendor.firstName || ''} ${displayVendor.lastName || ''}`.trim()) : 'Wedding Store';

  // Safe derived values
  const vendorCity = displayVendor?.city || displayVendor?.address || 'Lahore, Pakistan';
  const vendorDescription = displayVendor?.description || 'Your trusted partner for all wedding needs. We provide exceptional quality and service to make your special day unforgettable.';

  // Sample testimonials
  const testimonials = [
    {
      id: 1,
      text: "The quality of their products is exceptional! My wedding decor was absolutely stunning thanks to their team.",
      author: "Aisha Khan",
      role: "Bride",
      avatar: "/images/avatar1.jpg"
    },
    {
      id: 2,
      text: "Professional service and beautiful products. They made our wedding planning so much easier!",
      author: "Ali Ahmed",
      role: "Groom",
      avatar: "/images/avatar2.jpg"
    },
    {
      id: 3,
      text: "Best wedding store in town! Their attention to detail and customer service is outstanding.",
      author: "Fatima Raza",
      role: "Event Planner",
      avatar: "/images/avatar3.jpg"
    }
  ];

  // Get badge type based on index
  const getBadgeType = (index) => {
    const types = ['Popular', 'New', 'Featured', 'Best Seller'];
    return types[index % types.length];
  };

  // Loading state
  if (loading && !effectiveVendor && displayProducts.length === 0) {
    return (
      <div className={`${styles.weddingStoreContainer} ${darkMode ? styles.darkMode : ''}`}>
        <Navbar />
        <div className={styles.loadingState}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading store...</p>
        </div>
        <Footer />
      </div>
    );
  }

  // Error state
  if (error && !effectiveVendor) {
    return (
      <div className={`${styles.weddingStoreContainer} ${darkMode ? styles.darkMode : ''}`}>
        <Navbar />
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>⚠️</div>
          <h3 className={styles.emptyTitle}>Something went wrong</h3>
          <p className={styles.emptyDescription}>{error}</p>
          <button 
            className={styles.primaryButton} 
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
    <div className={`${styles.weddingStoreContainer} ${darkMode ? styles.darkMode : ''}`}>
      <Navbar />
      
      {/* Modern Hero Section */}
      <section className={styles.storeHero}>
        <div className={styles.heroContent}>
          <img 
            className={styles.storeAvatar} 
            src={profileImage} 
            alt={shopName} 
          />
          <div className={styles.storeInfo}>
            <h1 className={styles.storeTitle}>{shopName}</h1>
            <p className={styles.storeTagline}>Premium Wedding Solutions</p>
            <p className={styles.storeDescription}>
              {vendorDescription}
            </p>
            
            <div className={styles.storeStats}>
              <div className={styles.statItem}>
                <div className={styles.statNumber}>{displayProducts.length}+</div>
                <p className={styles.statLabel}>Products</p>
              </div>
              <div className={styles.statItem}>
                <div className={styles.statNumber}>4.8★</div>
                <p className={styles.statLabel}>Rating</p>
              </div>
              <div className={styles.statItem}>
                <div className={styles.statNumber}>5+</div>
                <p className={styles.statLabel}>Years</p>
              </div>
            </div>
            
            <div className={styles.storeActions}>
              <button className={styles.primaryButton}>
                📞 Contact Now
              </button>
              <button 
                className={styles.secondaryButton}
                onClick={toggleFollow}
              >
                {isFollowing ? '✓ Following' : '+ Follow Store'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className={styles.storeMain}>
        
        {/* Products Section */}
        <section className={styles.productsSection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Our Collection</h2>
            <p className={styles.sectionSubtitle}>
              Discover our exquisite range of wedding products curated to make your special day unforgettable
            </p>
          </div>
          
          {displayProducts.length > 0 ? (
            <div className={styles.productsGrid}>
              {displayProducts.map((product, index) => (
                <article key={product._id} className={styles.productCard}>
                  <div className={styles.productImageWrapper}>
                    <img 
                      className={styles.productImage} 
                      src={product.image || '/images/product-placeholder.jpg'} 
                      alt={product.name} 
                    />
                    <div className={styles.productBadge}>
                      {getBadgeType(index)}
                    </div>
                    <div className={styles.productActions}>
                      <button 
                        className={styles.actionBtn}
                        onClick={() => alert(`Quick view: ${product.name}`)}
                      >
                        👁️
                      </button>
                      <button 
                        className={styles.actionBtn}
                        onClick={() => toggleWishlist(product._id)}
                      >
                        {wishlistItems.has(product._id) ? '❤️' : '🤍'}
                      </button>
                    </div>
                  </div>
                  
                  <div className={styles.productDetails}>
                    <div className={styles.productHeader}>
                      <h3 className={styles.productName}>{product.name}</h3>
                      <div className={styles.productPrice}>
                        Rs {typeof product.price === 'number' ? product.price.toLocaleString() : product.price}
                      </div>
                    </div>
                    
                    <div className={styles.productLocation}>
                      📍 {product.location || 'Lahore'}
                    </div>
                    
                    <div className={styles.productRating}>
                      <div className={styles.stars}>
                        ★★★★★
                      </div>
                      <span className={styles.ratingText}>4.8 (124 reviews)</span>
                    </div>
                    
                    <div className={styles.productFooter}>
                      <button 
                        className={styles.addToCartBtn}
                        onClick={() => alert(`Added to cart: ${product.name}`)}
                      >
                        🛒 Add to Cart
                      </button>
                      <button 
                        className={`${styles.wishlistBtn} ${wishlistItems.has(product._id) ? styles.active : ''}`}
                        onClick={() => toggleWishlist(product._id)}
                      >
                        {wishlistItems.has(product._id) ? '❤️' : '🤍'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📦</div>
              <h3 className={styles.emptyTitle}>No Products Available</h3>
              <p className={styles.emptyDescription}>
                This store hasn't added any products yet. Check back later for updates.
              </p>
            </div>
          )}
        </section>

        {/* Features Section */}
        <section className={styles.featuresSection}>
          <h2 className={styles.featuresTitle}>Why Choose Us?</h2>
          <p>We're committed to making your wedding day perfect</p>
          
          <div className={styles.featuresGrid}>
            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>🚚</div>
              <h3 className={styles.featureTitle}>Free Delivery</h3>
              <p className={styles.featureDescription}>
                Free delivery across the city for all orders above Rs. 10,000
              </p>
            </div>
            
            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>⭐</div>
              <h3 className={styles.featureTitle}>Premium Quality</h3>
              <p className={styles.featureDescription}>
                All our products are carefully curated and quality checked
              </p>
            </div>
            
            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>💝</div>
              <h3 className={styles.featureTitle}>Customization</h3>
              <p className={styles.featureDescription}>
                Customize products to match your wedding theme perfectly
              </p>
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className={styles.testimonialsSection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Happy Customers</h2>
            <p className={styles.sectionSubtitle}>
              Don't just take our word for it - hear from our satisfied customers
            </p>
          </div>
          
          <div className={styles.testimonialsGrid}>
            {testimonials.map(testimonial => (
              <div key={testimonial.id} className={styles.testimonialCard}>
                <p className={styles.testimonialText}>"{testimonial.text}"</p>
                <div className={styles.testimonialAuthor}>
                  <div className={styles.authorAvatar}></div>
                  <div className={styles.authorInfo}>
                    <h4>{testimonial.author}</h4>
                    <p>{testimonial.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Global sidebars */}
      <AppointmentsSidebar />
      <CartSidebar />

      <Footer />
    </div>
  );
};

export default Weddingstore;