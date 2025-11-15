import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import styles from './Wishlist.module.css';

import { FiHeart, FiTrash2, FiEye, FiCalendar, FiShoppingCart, FiPackage, FiScissors, FiGift } from 'react-icons/fi';
import { FaRegHeart, FaStar, FaShoppingBag } from 'react-icons/fa';
import { RiRulerLine } from 'react-icons/ri';
import AppointmentsSidebar from '../ParlorSide/appointment/AppointmentsSidebar';
import CartSidebar from '../WeddingSide/cart sidebar/cartSidebar';
import { AppNavbar as Navbar } from './Navbar';
import { Footer } from './Footer';
import PopUpAddToCart from '../WeddingSide/pop up add  to cart/PopUpAddToCart';
import RentalSidebar from '../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../Customization Side/customize sidebar/CustomizeSidebar';

const Wishlist = () => {
  const [items, setItems] = useState([]);
  const [isAuth, setIsAuth] = useState(Boolean(localStorage.getItem('token')));
  const [productDetails, setProductDetails] = useState([]);
  const [serviceDetails, setServiceDetails] = useState([]);
  const [rentalDetails, setRentalDetails] = useState([]);
  const [customizeDetails, setCustomizeDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cartPopupOpen, setCartPopupOpen] = useState(false);
  const [cartPopupProduct, setCartPopupProduct] = useState(null);
  const [cartPopupQty, setCartPopupQty] = useState(1);
  const [activeFilter, setActiveFilter] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    const loadWishlist = async () => {
      setLoading(true);
      try {
        const loadLocal = () => {
          const raw = localStorage.getItem('wishlist');
          try {
            const arr = raw ? JSON.parse(raw) : [];
            setItems(Array.isArray(arr) ? arr : []);
          } catch {
            setItems([]);
          }
        };

        const loadServer = async () => {
          try {
            const token = localStorage.getItem('token');
            if (!token) { loadLocal(); return; }
            const res = await axios.get('http://localhost:5000/api/whishlist', { 
              headers: { Authorization: `Bearer ${token}` } 
            });
            const itemsFromServer = Array.isArray(res.data) ? res.data : [];
            setItems(itemsFromServer.map(i => ({ id: String(i.itemId), type: i.itemType })));
          } catch (err) {
            console.warn('Failed to load server wishlist, falling back to local', err.message || err);
            loadLocal();
          }
        };

        if (isAuth) await loadServer(); 
        else loadLocal();
      } catch (error) {
        console.error('Error loading wishlist:', error);
      } finally {
        setLoading(false);
      }
    };

    loadWishlist();
  }, [isAuth]);

  // Auth state sync
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'token') setIsAuth(Boolean(e.newValue));
      if (e.key === 'wishlist') {
        try {
          const arr = e.newValue ? JSON.parse(e.newValue) : [];
          setItems(Array.isArray(arr) ? arr : []);
        } catch {
          setItems([]);
        }
      }
    };
    
  const onAuthChange = () => setIsAuth(Boolean(localStorage.getItem('token')));
    
    window.addEventListener('storage', onStorage);
    window.addEventListener('authChanged', onAuthChange);
    
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('authChanged', onAuthChange);
    };
  }, []);

  // Fetch item details
  useEffect(() => {
    let mounted = true;
    const fetchDetails = async () => {
      try {
        const prods = [];
        const servs = [];
        const rentals = [];
        const customizes = [];

        const normalized = items.map(it => 
          (typeof it === 'string' ? { id: it, type: null } : { id: it.id, type: it.type })
        );

        for (const it of normalized) {
          const id = it.id;
          const type = it.type;
          try {
            if (type === 'Product') {
              const r = await axios.get(`http://localhost:5000/api/products/${id}`);
              prods.push({ ...r.data, itemType: 'product' });
     const onAuthChange = () => setIsAuth(Boolean(localStorage.getItem('token')));
            }
            if (type === 'Service') {
              const r = await axios.get(`http://localhost:5000/api/services/${id}`);
              servs.push({ ...r.data, itemType: 'service' });
              continue;
            }
            if (type === 'Rental') {
              const r = await axios.get(`http://localhost:5000/api/rentals/${id}`);
              rentals.push({ ...r.data, itemType: 'rental' });
              continue;
            }
            if (type === 'Customization') {
              const r = await axios.get(`http://localhost:5000/api/customize/${id}`);
              customizes.push({ ...r.data, itemType: 'customize' });
              continue;
            }

            // Unknown type: try product then service then rental then customize
            try {
              const r = await axios.get(`http://localhost:5000/api/products/${id}`);
              prods.push({ ...r.data, itemType: 'product' });
            } catch (err) {
              try {
                const r2 = await axios.get(`http://localhost:5000/api/services/${id}`);
                servs.push({ ...r2.data, itemType: 'service' });
              } catch (err2) {
                try {
                  const r3 = await axios.get(`http://localhost:5000/api/rentals/${id}`);
                  rentals.push({ ...r3.data, itemType: 'rental' });
                } catch (err3) {
                  const r4 = await axios.get(`http://localhost:5000/api/customize/${id}`);
                  customizes.push({ ...r4.data, itemType: 'customize' });
                }
              }
            }
          } catch (err) {
            console.debug('Wishlist item not found', id);
          }
        }

        if (!mounted) return;
        setProductDetails(prods);
        setServiceDetails(servs);
        setRentalDetails(rentals);
        setCustomizeDetails(customizes);
      } catch (err) {
        console.error('Failed to fetch wishlist item details', err);
      }
    };
    
    if (items && items.length > 0) fetchDetails(); 
    else { 
      setProductDetails([]); 
      setServiceDetails([]); 
      setRentalDetails([]);
      setCustomizeDetails([]);
    }
    
    return () => { mounted = false; };
  }, [items]);

  const removeItem = async (id, type = null) => {
    if (isAuth) {
      try {
  const token = localStorage.getItem('token');
        await axios.post('http://localhost:5000/api/whishlist/toggle', 
          { itemId: id, itemType: type || 'Product' }, 
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const res = await axios.get('http://localhost:5000/api/whishlist', 
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const itemsFromServer = Array.isArray(res.data) ? res.data : [];
        setItems(itemsFromServer.map(i => ({ id: String(i.itemId), type: i.itemType })));
        window.dispatchEvent(new Event('wishlistUpdated'));
      } catch (err) {
        console.error('Failed to remove wishlist item', err?.response?.data || err.message || err);
        alert('Could not remove item from wishlist');
      }
      return;
    }

    const updated = items.filter(x => 
      (typeof x === 'string' ? x !== id : String(x.id) !== String(id))
    );
    setItems(updated);
    localStorage.setItem('wishlist', JSON.stringify(updated));
    window.dispatchEvent(new Event('wishlistUpdated'));
  };

  const clearAll = async () => {
    if (!window.confirm('Are you sure you want to clear your entire wishlist?')) return;

    if (isAuth) {
      try {
  const token = localStorage.getItem('token');
        const current = await axios.get('http://localhost:5000/api/whishlist', 
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const list = Array.isArray(current.data) ? current.data : [];
        for (const it of list) {
          await axios.post('http://localhost:5000/api/whishlist/toggle', 
            { itemId: it.itemId, itemType: it.itemType }, 
            { headers: { Authorization: `Bearer ${token}` } }
          );
        }
        setItems([]);
        window.dispatchEvent(new Event('wishlistUpdated'));
      } catch (err) {
        console.error('Failed to clear wishlist', err);
        const serverMsg = err?.response?.data?.message || err?.response?.data || err.message || String(err);
        const tryLocal = window.confirm(`Could not clear wishlist on server:\n${serverMsg}\n\nDo you want to clear your local wishlist instead?`);
        if (tryLocal) {
          setItems([]);
          localStorage.removeItem('wishlist');
          window.dispatchEvent(new Event('wishlistUpdated'));
        }
      }
      return;
    }

    setItems([]);
    localStorage.removeItem('wishlist');
    window.dispatchEvent(new Event('wishlistUpdated'));
  };

  const handleAddToCart = async (product) => {
    try {
  const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }
      await axios.post(
        'http://localhost:5000/api/cart/add',
        { productId: product._id, quantity: 1 },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      window.dispatchEvent(new Event('cart:updated'));
      setCartPopupProduct(product);
      setCartPopupQty(1);
      setCartPopupOpen(true);
    } catch (err) {
      alert(`Failed to add to cart: ${err?.response?.data?.error || err.message}`);
    }
  };

  const getImageUrlFromPath = (path) => {
    if (!path) return IMAGE_FALLBACK;
    if (/^https?:\/\//i.test(path) || /^data:/i.test(path)) return path;
    const clean = path.startsWith('/') ? path.slice(1) : path;
    return `http://localhost:5000/${clean}`;
  };

  const IMAGE_FALLBACK = '/logo192.png';
  const getImageUrl = (item) => {
    try {
      if (!item) return IMAGE_FALLBACK;
      const imgs = item.images || item.image || item.imagesPath || [];
      const first = Array.isArray(imgs) ? imgs[0] : imgs;
      if (!first) return IMAGE_FALLBACK;

      if (/^https?:\/\//i.test(first) || /^data:/i.test(first)) return first;

      const clean = first.startsWith('/') ? first.slice(1) : first;
      return `http://localhost:5000/${clean}`;
    } catch (err) {
      return IMAGE_FALLBACK;
    }
  };

  // Filter items based on active filter
  const filteredProductDetails = activeFilter === 'all' || activeFilter === 'products' ? productDetails : [];
  const filteredServiceDetails = activeFilter === 'all' || activeFilter === 'services' ? serviceDetails : [];
  const filteredRentalDetails = activeFilter === 'all' || activeFilter === 'rentals' ? rentalDetails : [];
  const filteredCustomizeDetails = activeFilter === 'all' || activeFilter === 'customizations' ? customizeDetails : [];

  const totalItems = productDetails.length + serviceDetails.length + rentalDetails.length + customizeDetails.length;

  if (loading) {
    return (
      <>
        <Navbar />
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading your wishlist...</p>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      
      <main className={styles.wishlistPage}>
        {/* Hero Section */}
        <section className={styles.heroSection}>
          <div className={styles.heroBackground}></div>
          <div className={styles.heroContent}>
            <div className={styles.heroIcon}>
              <FiHeart />
            </div>
            <h1 className={styles.heroTitle}>My Wishlist</h1>
            <p className={styles.heroSubtitle}>
              Curated collection of your favorite wedding essentials and beauty services
            </p>
            
            <div className={styles.wishlistStats}>
              <div className={styles.statItem}>
                <span className={styles.statNumber}>{totalItems}</span>
                <span className={styles.statLabel}>Total Items</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statNumber}>{productDetails.length}</span>
                <span className={styles.statLabel}>Products</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statNumber}>{serviceDetails.length}</span>
                <span className={styles.statLabel}>Services</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statNumber}>{rentalDetails.length}</span>
                <span className={styles.statLabel}>Rentals</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statNumber}>{customizeDetails.length}</span>
                <span className={styles.statLabel}>Custom</span>
              </div>
            </div>
          </div>
        </section>

        {!isAuth && (
          <div className={styles.authSection}>
            <div className={styles.authCard}>
              <div className={styles.authIcon}>🔒</div>
              <h3>Sign In to Access Your Wishlist</h3>
              <p>Please log in to view and manage your saved items across all devices</p>
              <div className={styles.authActions}>
                <button 
                  className={styles.primaryBtn}
                  onClick={() => navigate('/login')}
                >
                  Sign In
                </button>
                <button 
                  className={styles.secondaryBtn}
                  onClick={() => navigate('/signup')}
                >
                  Create Account
                </button>
              </div>
            </div>
          </div>
        )}

        <div className={styles.wishlistContainer}>
          {items.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>
                <FaRegHeart />
              </div>
              <h2 className={styles.emptyTitle}>Your Wishlist is Empty</h2>
              <p className={styles.emptyDescription}>
                Discover beautiful wedding products and premium beauty services to create your perfect day
              </p>
              <div className={styles.emptyActions}>
                <button 
                  className={styles.exploreBtn}
                  onClick={() => navigate('/wedding/home')}
                >
                  <FaShoppingBag /> Explore Wedding Store
                </button>
                <button 
                  className={styles.exploreBtn}
                  onClick={() => navigate('/parlor/home')}
                >
                  <FiScissors /> Discover Beauty Services
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Filter Tabs */}
              <div className={styles.filterTabs}>
                <button 
                  className={`${styles.filterTab} ${activeFilter === 'all' ? styles.active : ''}`}
                  onClick={() => setActiveFilter('all')}
                >
                  All Items ({totalItems})
                </button>
                <button 
                  className={`${styles.filterTab} ${activeFilter === 'products' ? styles.active : ''}`}
                  onClick={() => setActiveFilter('products')}
                >
                  <FiPackage /> Products ({productDetails.length})
                </button>
                <button 
                  className={`${styles.filterTab} ${activeFilter === 'services' ? styles.active : ''}`}
                  onClick={() => setActiveFilter('services')}
                >
                  <FiScissors /> Services ({serviceDetails.length})
                </button>
                <button 
                  className={`${styles.filterTab} ${activeFilter === 'rentals' ? styles.active : ''}`}
                  onClick={() => setActiveFilter('rentals')}
                >
                  <FiGift /> Rentals ({rentalDetails.length})
                </button>
                <button 
                  className={`${styles.filterTab} ${activeFilter === 'customizations' ? styles.active : ''}`}
                  onClick={() => setActiveFilter('customizations')}
                >
                  <RiRulerLine /> Custom ({customizeDetails.length})
                </button>
              </div>

              {/* Wedding Products Section */}
              {filteredProductDetails.length > 0 && (
                <section className={styles.section}>
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionIcon}>
                      <FiPackage />
                    </div>
                    <div className={styles.sectionTitleContainer}>
                      <h2 className={styles.sectionTitle}>Wedding Products</h2>
                      <p className={styles.sectionSubtitle}>Beautiful products for your special day</p>
                    </div>
                    <span className={styles.sectionCount}>{productDetails.length} items</span>
                  </div>
                  
                  <div className={styles.productsGrid}>
                    {filteredProductDetails.map(product => (
                      <div key={product._id} className={styles.productCard}>
                        <div className={styles.cardImageContainer}>
                          <img 
                            src={getImageUrl(product)} 
                            alt={product.name}
                            className={styles.cardImage}
                            onError={(e) => { e.target.src = IMAGE_FALLBACK; }}
                          />
                          <div className={styles.cardOverlay}>
                            <button 
                              className={styles.quickViewBtn}
                              onClick={() => navigate(`/wedding/view-product/${product._id}`)}
                            >
                              <FiEye /> Quick View
                            </button>
                            <button 
                              className={styles.addToCartOverlayBtn}
                              onClick={() => handleAddToCart(product)}
                            >
                              <FiShoppingCart /> Add to Cart
                            </button>
                          </div>
                          <button 
                            className={styles.removeItemBtn}
                            onClick={() => removeItem(product._id, 'Product')}
                            title="Remove from wishlist"
                          >
                            <FiTrash2 />
                          </button>
                          <div className={`${styles.itemBadge} ${styles.productBadge}`}>
                            Product
                          </div>
                        </div>
                        
                        <div className={styles.cardContent}>
                          <h3 className={styles.productName}>{product.name}</h3>
                          <p className={styles.productDescription}>
                            {product.description?.substring(0, 100)}...
                          </p>
                          
                          <div className={styles.productMeta}>
                            <div className={styles.rating}>
                              <FaStar className={styles.starIcon} />
                              <span>4.8</span>
                              <span className={styles.reviewCount}>(24)</span>
                            </div>
                            <div className={styles.priceContainer}>
                              <span className={styles.price}>Rs. {product.price}</span>
                              {product.originalPrice && (
                                <span className={styles.originalPrice}>Rs. {product.originalPrice}</span>
                              )}
                            </div>
                          </div>
                          
                          <div className={styles.cardActions}>
                            <button 
                              className={styles.addToCartBtn}
                              onClick={() => handleAddToCart(product)}
                            >
                              <FiShoppingCart /> Add to Cart
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Rental Products Section */}
              {filteredRentalDetails.length > 0 && (
                <section className={styles.section}>
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionIcon}>
                      <FiGift />
                    </div>
                    <div className={styles.sectionTitleContainer}>
                      <h2 className={styles.sectionTitle}>Rental Items</h2>
                      <p className={styles.sectionSubtitle}>Premium items available for rent</p>
                    </div>
                    <span className={styles.sectionCount}>{rentalDetails.length} items</span>
                  </div>
                  
                  <div className={styles.productsGrid}>
                    {filteredRentalDetails.map(rental => (
                      <div key={rental._id} className={styles.productCard}>
                        <div className={styles.cardImageContainer}>
                          <img 
                            src={getImageUrl(rental)} 
                            alt={rental.name}
                            className={styles.cardImage}
                            onError={(e) => { e.target.src = IMAGE_FALLBACK; }}
                          />
                          <div className={styles.cardOverlay}>
                            <button 
                              className={styles.quickViewBtn}
                              onClick={() => navigate(`/rental/view-product/${rental._id}`)}
                            >
                              <FiEye /> Quick View
                            </button>
                          </div>
                          <button 
                            className={styles.removeItemBtn}
                            onClick={() => removeItem(rental._id, 'Rental')}
                            title="Remove from wishlist"
                          >
                            <FiTrash2 />
                          </button>
                          <div className={`${styles.itemBadge} ${styles.rentalBadge}`}>
                            Rental
                          </div>
                        </div>
                        
                        <div className={styles.cardContent}>
                          <h3 className={styles.productName}>{rental.name}</h3>
                          <p className={styles.productDescription}>
                            {rental.description?.substring(0, 100)}...
                          </p>
                          
                          <div className={styles.productMeta}>
                            <div className={styles.rating}>
                              <FaStar className={styles.starIcon} />
                              <span>4.7</span>
                              <span className={styles.reviewCount}>(18)</span>
                            </div>
                            <div className={styles.priceContainer}>
                              <span className={styles.price}>Rs. {rental.price}/day</span>
                            </div>
                          </div>
                          
                          <div className={styles.cardActions}>
                            <button 
                              className={styles.rentNowBtn}
                              onClick={() => navigate(`/rental/view-product/${rental._id}`)}
                            >
                              <FiGift /> Rent Now
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Customization Products Section */}
              {filteredCustomizeDetails.length > 0 && (
                <section className={styles.section}>
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionIcon}>
                      <RiRulerLine />
                    </div>
                    <div className={styles.sectionTitleContainer}>
                      <h2 className={styles.sectionTitle}>Custom Items</h2>
                      <p className={styles.sectionSubtitle}>Personalized creations just for you</p>
                    </div>
                    <span className={styles.sectionCount}>{customizeDetails.length} items</span>
                  </div>
                  
                  <div className={styles.productsGrid}>
                    {filteredCustomizeDetails.map(customize => (
                      <div key={customize._id} className={styles.productCard}>
                        <div className={styles.cardImageContainer}>
                          <img 
                            src={getImageUrl(customize)} 
                            alt={customize.name}
                            className={styles.cardImage}
                            onError={(e) => { e.target.src = IMAGE_FALLBACK; }}
                          />
                          <div className={styles.cardOverlay}>
                            <button 
                              className={styles.quickViewBtn}
                              onClick={() => navigate(`/customize-details/${customize._id}`)}
                            >
                              <FiEye /> Quick View
                            </button>
                          </div>
                          <button 
                            className={styles.removeItemBtn}
                            onClick={() => removeItem(customize._id, 'Customization')}
                            title="Remove from wishlist"
                          >
                            <FiTrash2 />
                          </button>
                          <div className={`${styles.itemBadge} ${styles.customizeBadge}`}>
                            Custom
                          </div>
                        </div>
                        
                        <div className={styles.cardContent}>
                          <h3 className={styles.productName}>{customize.name}</h3>
                          <p className={styles.productDescription}>
                            {customize.description?.substring(0, 100)}...
                          </p>
                          
                          <div className={styles.productMeta}>
                            <div className={styles.rating}>
                              <FaStar className={styles.starIcon} />
                              <span>4.9</span>
                              <span className={styles.reviewCount}>(32)</span>
                            </div>
                            <div className={styles.priceContainer}>
                              <span className={styles.price}>Rs. {customize.price}</span>
                            </div>
                          </div>
                          
                          <div className={styles.cardActions}>
                            <button 
                              className={styles.customizeNowBtn}
                              onClick={() => navigate(`/customize-details/${customize._id}`)}
                            >
                              <RiRulerLine /> Customize
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Parlor Services Section */}
              {filteredServiceDetails.length > 0 && (
                <section className={styles.section}>
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionIcon}>
                      <FiScissors />
                    </div>
                    <div className={styles.sectionTitleContainer}>
                      <h2 className={styles.sectionTitle}>Beauty Services</h2>
                      <p className={styles.sectionSubtitle}>Professional services for your special look</p>
                    </div>
                    <span className={styles.sectionCount}>{serviceDetails.length} items</span>
                  </div>
                  
                  <div className={styles.servicesGrid}>
                    {filteredServiceDetails.map(service => (
                      <div key={service._id} className={styles.serviceCard}>
                        <div className={styles.cardImageContainer}>
                          <img 
                            src={getImageUrl(service)} 
                            alt={service.name}
                            className={styles.cardImage}
                            onError={(e) => { e.target.src = IMAGE_FALLBACK; }}
                          />
                          <div className={styles.cardOverlay}>
                            <button 
                              className={styles.quickViewBtn}
                              onClick={() => navigate(`/appointment/${service._id}`)}
                            >
                              <FiEye /> Details
                            </button>
                          </div>
                          <button 
                            className={styles.removeItemBtn}
                            onClick={() => removeItem(service._id, 'Service')}
                            title="Remove from wishlist"
                          >
                            <FiTrash2 />
                          </button>
                          <div className={`${styles.itemBadge} ${styles.serviceBadge}`}>
                            Service
                          </div>
                        </div>
                        
                        <div className={styles.cardContent}>
                          <h3 className={styles.serviceName}>{service.name}</h3>
                          <p className={styles.serviceDescription}>
                            {service.description?.substring(0, 100)}...
                          </p>
                          
                          <div className={styles.serviceMeta}>
                            <div className={styles.duration}>
                              ⏱️ {service.duration || '1 hour'}
                            </div>
                            <div className={styles.rating}>
                              <FaStar className={styles.starIcon} />
                              <span>4.9</span>
                              <span className={styles.reviewCount}>(18)</span>
                            </div>
                            <div className={styles.priceContainer}>
                              <span className={styles.price}>Rs. {service.price}</span>
                            </div>
                          </div>
                          
                          <div className={styles.cardActions}>
                            <button 
                              className={styles.bookAppointmentBtn}
                              onClick={() => navigate(`/appointment/${service._id}`)}
                            >
                              <FiCalendar /> Book Now
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Clear All Button */}
              {(filteredProductDetails.length > 0 || filteredServiceDetails.length > 0 || filteredRentalDetails.length > 0 || filteredCustomizeDetails.length > 0) && (
                <div className={styles.clearSection}>
                  <button 
                    onClick={clearAll}
                    className={styles.clearAllBtn}
                  >
                    <FiTrash2 /> Clear Entire Wishlist
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Global sidebars */}
      <AppointmentsSidebar />
      <CartSidebar />
      <RentalSidebar />
      <CustomizeSidebar />

      <PopUpAddToCart
        isOpen={cartPopupOpen}
        onClose={() => setCartPopupOpen(false)}
        product={cartPopupProduct || { name: '' }}
        quantity={cartPopupQty}
        onViewCart={() => { setCartPopupOpen(false); window.dispatchEvent(new Event('cart:open')); }}
        onCheckout={() => { setCartPopupOpen(false); navigate('/checkout'); }}
        onContinueShopping={() => setCartPopupOpen(false)}
        getImageUrl={(img) => getImageUrlFromPath(Array.isArray(img) ? img[0] : img)}
      />

      <Footer />
    </>
  );
};

export default Wishlist;