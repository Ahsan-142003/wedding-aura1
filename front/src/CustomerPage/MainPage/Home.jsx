// Home.jsx
import React, { useState, useEffect } from 'react';
import { Container, Button, Carousel } from 'react-bootstrap';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import AppointmentsSidebar from '../ParlorSide/appointment/AppointmentsSidebar';
import CartSidebar from '../WeddingSide/cart sidebar/cartSidebar';
import RentalSidebar from '../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../Customization Side/customize sidebar/CustomizeSidebar';
import axios from 'axios';
import PopUpAddToCart from '../WeddingSide/pop up add  to cart/PopUpAddToCart';
import { useNavigate } from 'react-router-dom';
import styles from './Home.module.css';
import Filter from '../Filter/Filter';

const Home = () => {
  const [darkMode, setDarkMode] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState([]);
  
  // Persistent filter state - preserves values between drawer open/close
  const [currentFilters, setCurrentFilters] = useState({
    types: ['product','service','rental','customize'],
    category: '',
    minPrice: '',
    maxPrice: '',
    location: '',
    minRating: 0,
    sortBy: 'relevance'
  });

  // Handle individual chip removal
  const handleRemoveChip = (chipKey) => {
    let updatedFilters = { ...currentFilters };
    
    if (chipKey.startsWith('type-')) {
      const typeToRemove = chipKey.replace('type-', '');
      updatedFilters.types = currentFilters.types.filter(t => t !== typeToRemove);
      if (updatedFilters.types.length === 0) {
        updatedFilters.types = ['product','service','rental','customize'];
      }
    } else if (chipKey === 'category') {
      updatedFilters.category = '';
    } else if (chipKey === 'minPrice') {
      updatedFilters.minPrice = '';
    } else if (chipKey === 'maxPrice') {
      updatedFilters.maxPrice = '';
    } else if (chipKey === 'location') {
      updatedFilters.location = '';
    } else if (chipKey === 'rating') {
      updatedFilters.minRating = 0;
    } else if (chipKey === 'sort') {
      updatedFilters.sortBy = 'relevance';
    }
    
    setCurrentFilters(updatedFilters);
    
    // Re-apply filtering
    let out = items.slice();
    if (updatedFilters.types && updatedFilters.types.length > 0 && updatedFilters.types.length < 4) {
      out = out.filter(i => updatedFilters.types.includes(i._type));
    }
    if (updatedFilters.category) {
      out = out.filter(i => (i.category || i.name || '').toString().toLowerCase().includes(updatedFilters.category.toLowerCase()));
    }
    if (updatedFilters.minPrice !== null && updatedFilters.minPrice !== '') {
      out = out.filter(i => Number(i.price || i.basePrice || 0) >= Number(updatedFilters.minPrice));
    }
    if (updatedFilters.maxPrice !== null && updatedFilters.maxPrice !== '') {
      out = out.filter(i => Number(i.price || i.basePrice || 0) <= Number(updatedFilters.maxPrice));
    }
    if (updatedFilters.location) {
      out = out.filter(i => (i.location || '').toString().toLowerCase().includes(updatedFilters.location.toLowerCase()));
    }
    if (updatedFilters.minRating > 0) {
      out = out.filter(i => Number(i.rating || i.avgRating || 0) >= Number(updatedFilters.minRating));
    }
    
    if (updatedFilters.sortBy === 'price_low') out.sort((a,b) => (Number(a.price||a.basePrice||0) - Number(b.price||b.basePrice||0)));
    else if (updatedFilters.sortBy === 'price_high') out.sort((a,b) => (Number(b.price||b.basePrice||0) - Number(a.price||a.basePrice||0)));
    else if (updatedFilters.sortBy === 'rating') out.sort((a,b) => (Number(b.rating||b.avgRating||0) - Number(a.rating||a.avgRating||0)));
    else if (updatedFilters.sortBy === 'newest') out = out.reverse();
    
    setFilteredItems(out);
    
    // Regenerate chips
    const newChips = generateChipsFromFilters(updatedFilters);
    setActiveFilters(newChips);
  };

  // Generate chips from filter values
  const generateChipsFromFilters = (filters) => {
    const chips = [];
    
    const allTypes = ['product','service','rental','customize'];
    if (filters.types.length < allTypes.length) {
      filters.types.forEach(t => {
        chips.push({ 
          key: `type-${t}`, 
          label: t.charAt(0).toUpperCase() + t.slice(1), 
          remove: () => handleRemoveChip(`type-${t}`) 
        });
      });
    }
    
    if (filters.category) {
      chips.push({ 
        key: 'category', 
        label: filters.category, 
        remove: () => handleRemoveChip('category') 
      });
    }
    
    if (filters.minPrice !== '' && filters.minPrice !== null) {
      chips.push({ 
        key: 'minPrice', 
        label: `Min: Rs.${filters.minPrice}`, 
        remove: () => handleRemoveChip('minPrice') 
      });
    }
    
    if (filters.maxPrice !== '' && filters.maxPrice !== null) {
      chips.push({ 
        key: 'maxPrice', 
        label: `Max: Rs.${filters.maxPrice}`, 
        remove: () => handleRemoveChip('maxPrice') 
      });
    }
    
    if (filters.location && filters.location.trim()) {
      chips.push({ 
        key: 'location', 
        label: filters.location, 
        remove: () => handleRemoveChip('location') 
      });
    }
    
    if (filters.minRating > 0) {
      chips.push({ 
        key: 'rating', 
        label: `${filters.minRating}⭐ & Up`, 
        remove: () => handleRemoveChip('rating') 
      });
    }
    
    if (filters.sortBy !== 'relevance') {
      const sortLabels = {
        price_low: 'Price: Low to High',
        price_high: 'Price: High to Low',
        rating: 'Top Rated',
        newest: 'Newest'
      };
      chips.push({ 
        key: 'sort', 
        label: sortLabels[filters.sortBy] || filters.sortBy, 
        remove: () => handleRemoveChip('sort') 
      });
    }
    
    return chips;
  };

  // Sync with Navbar dark mode via custom event (no global index.css changes)
  useEffect(() => {
    // initial load from localStorage (same key Navbar uses)
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
      setDarkMode(true);
    }
    const handler = (e) => {
      if (e && e.detail && typeof e.detail.dark === 'boolean') {
        setDarkMode(e.detail.dark);
      }
    };
    window.addEventListener('themeChange', handler);
    return () => window.removeEventListener('themeChange', handler);
  }, []);
  const [wishlist, setWishlist] = useState([]);
  
  // All products, services, rentals, and customize (randomized)
  const [items, setItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const base = 'http://localhost:5000';
        const [prodRes, servRes, rentalRes, customizeRes] = await Promise.all([
          fetch(`${base}/api/products`).then(r => r.json()),
          fetch(`${base}/api/services`).then(r => r.json()),
          fetch(`${base}/api/rentals`).then(r => r.json()),
          fetch(`${base}/api/customize`).then(r => r.json())
        ]);
        // Add type to each
        const products = (prodRes || []).map(p => ({ ...p, _type: 'product' }));
        const services = (servRes || []).map(s => ({ ...s, _type: 'service' }));
        const rentals = (rentalRes || []).map(r => ({ ...r, _type: 'rental' }));
        const customizes = (customizeRes || []).map(c => ({ ...c, _type: 'customize' }));
        // Merge and shuffle
        const merged = [...products, ...services, ...rentals, ...customizes];
        for (let i = merged.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [merged[i], merged[j]] = [merged[j], merged[i]];
        }
        setItems(merged);
      } catch {
        setItems([]);
      }
    };
    fetchAll();
  }, []);

  useEffect(() => {
    // initialize filtered items when items load
    setFilteredItems(items);
  }, [items]);

  // Special sale products with bigger discounts
  const saleProducts = [
    {
      _id: 11,
      name: "Luxury Spa Package",
      price: 8000,
      salePrice: 5000,
      discount: 38,
      image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTZ8fHNwYSUyMHBhY2thZ2V8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Islamabad",
      featured: true
    },
    {
      _id: 12,
      name: "Premium Hair Treatment",
      price: 6000,
      salePrice: 3600,
      discount: 40,
      image: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MjB8fGhhaXIlMjB0cmVhdG1lbnR8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Lahore",
      featured: true
    },
    {
      _id: 13,
      name: "Bridal Premium Package",
      price: 25000,
      salePrice: 17500,
      discount: 30,
      image: "https://images.unsplash.com/photo-1519415711931-702deacf5be2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGJyaWRhbCUyMHBhY2thZ2V8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Karachi",
      featured: true
    },
    {
      _id: 14,
      name: "Bridal Premium Package",
      price: 25000,
      salePrice: 17500,
      discount: 30,
      image: "https://images.unsplash.com/photo-1519415711931-702deacf5be2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGJyaWRhbCUyMHBhY2thZ2V8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Karachi",
      featured: true
    }
    ,
    {
      _id: 15,
      name: "Bridal Premium Package",
      price: 25000,
      salePrice: 17500,
      discount: 30,
      image: "https://images.unsplash.com/photo-1519415711931-702deacf5be2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGJyaWRhbCUyMHBhY2thZ2V8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=500&q=60",
      location: "Karachi",
      featured: true
    }

    
  ];


  // Fetch categories separately for services (parlor) and products (wedding)
  const [serviceCats, setServiceCats] = useState([]);
  const [productCats, setProductCats] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const navigate = useNavigate();
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartQuantity] = useState(1);
  useEffect(() => {
    const base = 'http://localhost:5000';
    setCategoriesLoading(true);
    setCategoriesError('');
    Promise.all([
      fetch(`${base}/api/category/categories/service`).then(r => {
        if (!r.ok) throw new Error(`Service categories fetch failed ${r.status}`);
        return r.json();
      }),
      fetch(`${base}/api/category/categories/product`).then(r => {
        if (!r.ok) throw new Error(`Product categories fetch failed ${r.status}`);
        return r.json();
      })
    ])
      .then(([services, products]) => {
        setServiceCats(Array.isArray(services) ? services : []);
        setProductCats(Array.isArray(products) ? products : []);
        setCategoriesLoading(false);
      })
      .catch(err => {
        console.error('Categories fetch error', err);
        setCategoriesError(String(err));
        setServiceCats([]);
        setProductCats([]);
        setCategoriesLoading(false);
      });
  }, []);

  // removed unused toggleWishlist (logic handled by toggleWithType)

  // Load wishlist from server and keep in sync; used for parlor/service cards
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
    const onUpdated = () => loadWishlist();
    window.addEventListener('wishlistUpdated', onUpdated);
    return () => window.removeEventListener('wishlistUpdated', onUpdated);
  }, []);

  // Toggle that accepts item type; for parlor/service items it uses server toggle
  const toggleWithType = (id, type) => {
    // Convert id to string for consistent comparison
    const itemIdStr = String(id);
    
    if (type === 'service' || type === 'product' || type === 'rental' || type === 'customize') {
      let itemType;
      if (type === 'service') itemType = 'Service';
      else if (type === 'product') itemType = 'Product';
      else if (type === 'rental') itemType = 'Rental';
      else if (type === 'customize') itemType = 'Customization';
      
  const token = localStorage.getItem('token');
      if (!token) {
        // local fallback for guests
        setWishlist(prev => prev.includes(itemIdStr) ? prev.filter(x => x !== itemIdStr) : [...prev, itemIdStr]);
        window.dispatchEvent(new Event('wishlistUpdated'));
        return;
      }
      
      // Optimistically update UI first
      const wasInWishlist = wishlist.includes(itemIdStr);
      setWishlist(prev => wasInWishlist ? prev.filter(x => x !== itemIdStr) : [...prev, itemIdStr]);
      
      axios.post('http://localhost:5000/api/whishlist/toggle', { itemId: id, itemType }, { headers: { Authorization: `Bearer ${token}` } })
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
    } else {
      // keep previous local behavior for other items
      setWishlist(prev => prev.includes(itemIdStr) ? prev.filter(x => x !== itemIdStr) : [...prev, itemIdStr]);
    }
  };

  const getImageUrl = (url) => {
    // If url starts with '/', prepend backend host for dev
    if (url && url.startsWith('/')) {
      return `http://localhost:5000${url}`;
    }
    return url;
  };

  const scrollSlider = (type, direction) => {
  const slider = document.getElementById(`${type}CategoriesSlider`);
  if (slider) {
    const scrollAmount = 300; // Adjust this value as needed
    slider.scrollBy({ left: direction * scrollAmount, behavior: 'smooth' });
  }
};

  // Add this near the top of the Home component
  const [salesData, setSalesData] = useState({ weddingProducts: [] });

  useEffect(() => {
    // Fetch sale products from backend
    fetch('http://localhost:5000/api/sales')
      .then(res => res.json())
      .then(data => setSalesData(data))
      .catch(() => setSalesData({ weddingProducts: [] }));
  }, []);

  // Helper to get 5 random sale products from all categories
function getRandomSaleProductsFromAll(salesData, count = 5) {
  const all = [
    ...(salesData.parlorAppointments || []),
    ...(salesData.rentalProducts || []),
    ...(salesData.customizeProducts || []),
    ...(salesData.weddingProducts || [])
  ];
  if (!Array.isArray(all) || all.length === 0) return [];
  const shuffled = all.slice().sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

const randomSaleProducts = getRandomSaleProductsFromAll(salesData, 5);

  return (
  <>
  {/* Navbar */}
  <Navbar />
    <div className={`${styles.homePage} ${darkMode ? styles.darkMode : ''}`}>
  
  

      {/* Carousel Section */}
      <section className={styles.carouselSection}>
        <Container>
          <Carousel className={styles.customCarousel}>
            <Carousel.Item>
              <img
                className="d-block w-100"
                src="https://images.unsplash.com/photo-1560066984-138dadb4c035?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8YmVhdXR5JTIwc2Fsb258ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=1200&q=60"
                alt="First slide"
              />
              <Carousel.Caption className={styles.carouselCaption}>
                <h3>Premium Beauty Products</h3>
                <p>Get 20% off on your first order</p>
              </Carousel.Caption>
            </Carousel.Item>
            <Carousel.Item>
              <img
                className="d-block w-100"
                src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8aGFpciUyMHNhbG9ufGVufDB8fDB8fHww&auto=format&fit=crop&w=1200&q=60"
                alt="Second slide"
              />
              <Carousel.Caption className={styles.carouselCaption}>
                <h3>Professional Salon Services</h3>
                <p>Book your appointment now</p>
              </Carousel.Caption>
            </Carousel.Item>
            <Carousel.Item>
              <img
                className="d-block w-100"
                src="https://images.unsplash.com/photo-1519014816548-bf5fe059798b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8YnJpZGFsJTIwbWFrZXVwfGVufDB8fDB8fHww&auto=format&fit=crop&w=1200&q=60"
                alt="Third slide"
              />
              <Carousel.Caption className={styles.carouselCaption}>
                <h3>Special Bridal Packages</h3>
                <p>Look your best on your special day</p>
              </Carousel.Caption>
            </Carousel.Item>
          </Carousel>
        </Container>
      </section>

      {/* On Sale Products Section */}
      <section className={styles.saleSection}>
        <Container>
          <div className={styles.saleHeader}>
            <h2 className={styles.saleTitle}>On Sale Products</h2>
            <p className={styles.saleSubtitle}>Limited time offers - Don't miss out!</p>
          </div>

          <div className={styles.productsGrid}>
            {randomSaleProducts.map((item) => {
              // Detect item type from backend sales data structure
              let itemType = item._type;
              if (!itemType) {
                // Determine type based on which sales array the item came from
                if (item.maxRentalDuration !== undefined || item.rentalPrice !== undefined) {
                  itemType = 'rental';
                } else if (item.customizationOptions !== undefined || 
                          (item.basePrice !== undefined && item.category?.toLowerCase().includes('customize'))) {
                  itemType = 'customize';
                } else if (item.duration !== undefined || 
                          item.category?.toLowerCase().includes('service') ||
                          item.category?.toLowerCase().includes('parlor') ||
                          item.category?.toLowerCase().includes('hair') ||
                          item.category?.toLowerCase().includes('beauty')) {
                  itemType = 'service';
                } else {
                  itemType = 'product';
                }
              }
              
              const isRental = itemType === 'rental';
              const isCustomize = itemType === 'customize';
              const isProduct = itemType === 'product';
              const isService = itemType === 'service';
              
              return (
                <div key={item._id} className={styles.productCard}>
                  {/* Wishlist Button */}
                  <button
                    type="button"
                    className={`${styles.wishlistBtn} ${wishlist.includes(item._id) ? styles.activeWishlist : ''}`}
                    onClick={() => toggleWithType(item._id, itemType)}
                  >
                    <i className="fas fa-heart"></i>
                  </button>

                  {/* Image */}
                  <div className={styles.productImageWrapper}>
                    <img
                      src={getImageUrl(item.image)}
                      alt={item.name}
                      className={styles.productImage}
                      loading="lazy"
                    />
                    {/* Quick View Overlay */}
                    <div className={styles.quickViewOverlay}>
                      <Button
                        variant="light"
                        className={styles.quickViewBtn}
                        onClick={() => {
                          if (itemType === 'product') {
                            navigate(`/wedding/view-product/${item._id}`);
                          } else if (itemType === 'service') {
                            if (item._id) {
                              navigate(`/appointment/${item._id}`, { state: { gig: item } });
                            } else {
                              const cat = encodeURIComponent(item.category || item.name || 'service');
                              navigate(`/services/${cat}`);
                            }
                          } else if (itemType === 'rental') {
                            navigate(`/rental/view-product/${item._id}`);
                          } else if (itemType === 'customize') {
                            navigate(`/customize-details/${item._id}`);
                          }
                        }}
                      >
                        <i className="fas fa-eye"></i> Quick View
                      </Button>
                    </div>
                  </div>

                  {/* Info */}
                  <div className={styles.productInfo}>
                    <h4 className={styles.productTitle}>{item.name}</h4>

                    {/* Price Section */}
                    <div className={styles.priceWrapper}>
                      <span className={styles.currentPrice}>Rs.{Math.floor(item.price || item.salePrice || item.basePrice || 0)}</span>
                      {item.originalPrice && <span className={styles.originalPrice}>Rs.{Math.floor(item.originalPrice)}</span>}
                      {(item.salePercentage || item.discount) && (
                        <span className={styles.discountBadge}>{item.salePercentage || item.discount}% OFF</span>
                      )}
                    </div>

                    {/* Location + Rating */}
                    <div className={styles.ratingWrapper}>
                      <span className={styles.locationInline}>
                        <i className="fas fa-map-marker-alt"></i> {item.location || '—'}
                      </span>
                      <span className={styles.inlineDivider}></span>
                      <div className={styles.starRating}>
                        {[...Array(5)].map((_, i) => (
                          <span key={i} className={styles.emptyStar}>★</span>
                        ))}
                      </div>
                      <span className={styles.reviewCount}>({item.ratedBy || 0})</span>
                    </div>

                    {/* Action Button */}
                    <div className={styles.cartBtnContainer}>
                      {isRental ? (
                        <Button
                          variant="warning"
                          className={styles.addToCartBtn}
                          onClick={() => navigate(`/rental/view-product/${item._id}`)}
                        >
                          <i className="fas fa-briefcase"></i> Rent Now
                        </Button>
                      ) : isCustomize ? (
                        <Button
                          variant="info"
                          className={styles.addToCartBtn}
                          onClick={() => navigate(`/customize-details/${item._id}`)}
                        >
                        <i className="fas fa-paint-brush"></i> Customize Now
                        </Button>
                      ) : isService ? (
                        <Button
                          variant="success"
                          className={styles.addToCartBtn}
                          onClick={() => navigate(`/appointment/${item._id}`, { state: { gig: item } })}
                        >
                          <i className="fas fa-calendar-check"></i> Book Appointment
                        </Button>
                      ) : isProduct ? (
                        <Button
                          variant="primary"
                          className={styles.addToCartBtn}
                          onClick={async () => {
                            try {
                              const token = localStorage.getItem('token');
                              if (!token) {
                                window.location.href = '/login';
                                return;
                              }
                              const API_BASE = 'http://localhost:5000';
                              await axios.post(
                                `${API_BASE}/api/cart/add`,
                                { productId: item._id, quantity: 1 },
                                { headers: { Authorization: `Bearer ${token}` } }
                              );
                              window.dispatchEvent(new Event('cart:updated'));
                              window.dispatchEvent(new Event('cart:open'));
                            } catch (err) {
                              const msg = err?.response?.data?.error || err.message;
                              alert(`Add to cart failed: ${msg}`);
                            }
                          }}
                        >
                          <i className="fas fa-shopping-cart"></i> Add to Cart
                        </Button>
                      ) : (
                        <Button
                          variant="primary"
                          className={styles.addToCartBtn}
                          onClick={() => {}}
                        >
                          <i className="fas fa-shopping-cart"></i> Add to Cart
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className={styles.showMoreContainer}>
            <button className={styles.showMoreBtn} onClick={() => navigate('/sale')}>
              Show More Sale Products <i className="fas fa-arrow-right"></i>
            </button>
          </div>
        </Container>
      </section>

  <section className={styles.categoriesSection}>
    <Container>
    <h2 className={styles.sectionTitle}>Categories</h2>

    {/* Row 1: Parlor / Services */}
    <div className={styles.categorySliderContainer}>
      
      <div className={styles.categorySliderWrapper}>
        <button className={`${styles.sliderArrow} ${styles.sliderArrowPrev}`} onClick={() => scrollSlider('service', -1)}>
          <i className="fas fa-chevron-left"></i>
        </button>
        
        <div className={styles.categorySlider} id="serviceCategoriesSlider">
          {categoriesLoading ? (
            <div className={styles.categoryLoading}>Loading categories...</div>
          ) : categoriesError ? (
            <div className={styles.categoryError}>Error loading categories: {categoriesError}</div>
          ) : serviceCats.length === 0 ? (
            <div className={styles.categoryEmpty}>No parlor categories available</div>
          ) : (
            (() => {
              const tiles = [
                { special: 'showAll', title: 'Parlor Categories', to: '/parlor/home' },
                ...serviceCats,
                { special: 'showAll', title: 'Parlor Categories', to: '/parlor/home' } // duplicate at end
              ];
              
              return tiles.map((category, idx) => (
                <div key={category._id || `parlor-${idx}`} className={styles.categorySlideItem}>
                  <div
                    className={styles.categoryCard}
                    style={{ cursor: category.special ? 'pointer' : 'default' }}
                    onClick={() => {
                      if (category.special) {
                        // Use SPA navigation for the 'show all' card
                        navigate(category.to);
                      } else {
                        // Navigate to ServiceDetailsPage for this category and pass the image
                        const catName = category.name || category.title || '';
                        const img = getImageUrl(category.imageUrl || category.image) || '';
                        navigate(`/services/${encodeURIComponent(catName)}`, { state: { categoryImage: img } });
                      }
                    }}
                  >
                    <div className={styles.categoryImage}>
                      {category.special ? (
                        <img src="/parlor.jpg" alt={category.title} />
                      ) : (
                        (category.imageUrl || category.image) ? (
                          <img src={getImageUrl(category.imageUrl || category.image)} alt={category.name} />
                        ) : (
                          <div className={styles.categoryPlaceholder}>{category.name.charAt(0)}</div>
                        )
                      )}
                    </div>
                    <h4 className={styles.categoryName}>
                      {category.special ? category.title : category.name}
                    </h4>
                  </div>
                </div>
              ));
            })()
          )}
        </div>
        
        <button className={`${styles.sliderArrow} ${styles.sliderArrowNext}`} onClick={() => scrollSlider('service', 1)}>
          <i className="fas fa-chevron-right"></i>
        </button>
      </div>
    </div>

    {/* Row 2: Wedding / Products */}
<div className={styles.categorySliderContainer}>
  <div className={styles.categorySliderWrapper}>
    <button className={`${styles.sliderArrow} ${styles.sliderArrowPrev}`} onClick={() => scrollSlider('product', -1)}>
      <i className="fas fa-chevron-left"></i>
    </button>
    
    <div className={styles.categorySlider} id="productCategoriesSlider">
      {categoriesLoading ? (
        <div className={styles.categoryLoading}>Loading categories...</div>
      ) : categoriesError ? (
        <div className={styles.categoryError}>Error loading categories: {categoriesError}</div>
      ) : productCats.length === 0 ? (
        <div className={styles.categoryEmpty}>No wedding categories available</div>
      ) : (
        (() => {
          const tiles = [
            { special: 'showAll', title: 'Wedding Categories', to: '/wedding/home' },
            ...productCats
          ];
          
          return tiles.map((category, idx) => (
            <div key={category._id || `wedding-${idx}`} className={styles.categorySlideItem}>
              <div
                className={styles.categoryCard}
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  if (category.special) {
                    navigate(category.to);
                  } else {
                    const catName = category.name || category.title || '';
                    const img = getImageUrl(category.imageUrl || category.image) || '';
                    // Yahan properly state pass karo
                    navigate(`/products/${encodeURIComponent(catName)}`, { 
                      state: { 
                        categoryImage: img,
                        categoryName: catName
                      } 
                    });
                  }
                }}
              >
                <div className={styles.categoryImage}>
                  {category.special ? (
                    <img src="/wedding.jpg" alt={category.title} />
                  ) : (
                    (category.imageUrl || category.image) ? (
                      <img src={getImageUrl(category.imageUrl || category.image)} alt={category.name} />
                    ) : (
                      <div className={styles.categoryPlaceholder}>{category.name.charAt(0)}</div>
                    )
                  )}
                </div>
                <h4 className={styles.categoryName}>
                  {category.special ? category.title : category.name}
                </h4>
              </div>
            </div>
          ));
        })()
      )}
    </div>
    
    <button className={`${styles.sliderArrow} ${styles.sliderArrowNext}`} onClick={() => scrollSlider('product', 1)}>
      <i className="fas fa-chevron-right"></i>
    </button>
  </div>
</div>



  </Container>
</section>

      {/* Products & Services Section */}
      <section className={styles.productsSection}>
        <Container>
          <h2 className={styles.sectionTitle}>Products & Services</h2>
          
          {/* Filter Button and Active Filters */}
          <div className={styles.filterButtonWrapper}>
            <button className={styles.filterButton} onClick={() => setFilterOpen(true)}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              FILTERS
            </button>
            
            {/* Sort By Dropdown */}
            <select 
              className={styles.sortBySelect}
              value={currentFilters.sortBy || 'relevance'}
              onChange={(e) => {
                const newSort = e.target.value;
                const updatedFilters = { ...currentFilters, sortBy: newSort };
                setCurrentFilters(updatedFilters);
                
                // Apply sorting
                let out = filteredItems.slice();
                if (newSort === 'price_low') out.sort((a,b) => (Number(a.price||a.basePrice||0) - Number(b.price||b.basePrice||0)));
                else if (newSort === 'price_high') out.sort((a,b) => (Number(b.price||b.basePrice||0) - Number(a.price||a.basePrice||0)));
                else if (newSort === 'rating') out.sort((a,b) => (Number(b.rating||b.avgRating||0) - Number(a.rating||a.avgRating||0)));
                else if (newSort === 'newest') out = out.reverse();
                setFilteredItems(out);
                
                // Update chips
                const chips = generateChipsFromFilters(updatedFilters);
                setActiveFilters(chips);
              }}
            >
              <option value="relevance">Sort By: Relevance</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              <option value="rating">Rating</option>
              <option value="newest">Newest</option>
            </select>
            
            <span className={styles.resultCount}>{filteredItems.length} Products</span>
          </div>

          {/* Active Filter Chips */}
          {activeFilters.length > 0 && (
            <div className={styles.activeFiltersSection}>
              <div className={styles.activeFiltersChips}>
                {activeFilters.map(filter => (
                  <div key={filter.key} className={styles.filterChip}>
                    <span>{filter.label}</span>
                    <button 
                      type="button" 
                      className={styles.chipRemove} 
                      onClick={filter.remove}
                      aria-label="Remove filter"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" className={styles.removeAllLink} onClick={() => {
                // Reset all filters
                setActiveFilters([]);
                setFilteredItems(items);
                setCurrentFilters({
                  types: ['product','service','rental','customize'],
                  category: '',
                  minPrice: '',
                  maxPrice: '',
                  location: '',
                  minRating: 0,
                  sortBy: 'relevance'
                });
              }}>
                REMOVE ALL
              </button>
            </div>
          )}

          {/* Filter Drawer */}
          {filterOpen && (
            <>
              <div className={styles.filterOverlay} onClick={() => setFilterOpen(false)} />
              <div className={styles.filterDrawer}>
                
                <div className={styles.filterDrawerContent}>
                  <Filter
                    productCats={productCats}
                    serviceCats={serviceCats}
                    initialFilters={currentFilters}
                    onClose={() => setFilterOpen(false)}
                    onApply={(filters) => {
                      // Basic client-side filtering
                      let out = items.slice();
                      // types
                      if (filters.types && filters.types.length) {
                        out = out.filter(i => filters.types.includes(i._type));
                      }
                      // category
                      if (filters.category) {
                        out = out.filter(i => (i.category || i.name || '').toString().toLowerCase().includes(filters.category.toLowerCase()));
                      }
                      // price
                      if (filters.minPrice != null) out = out.filter(i => Number(i.price || i.basePrice || 0) >= Number(filters.minPrice));
                      if (filters.maxPrice != null) out = out.filter(i => Number(i.price || i.basePrice || 0) <= Number(filters.maxPrice));
                      // location
                      if (filters.location) out = out.filter(i => (i.location || '').toString().toLowerCase().includes(filters.location.toLowerCase()));
                      // rating (if items have rating field)
                      if (filters.minRating) out = out.filter(i => Number(i.rating || i.avgRating || 0) >= Number(filters.minRating));
                      // sort
                      if (filters.sortBy === 'price_low') out.sort((a,b) => (Number(a.price||a.basePrice||0) - Number(b.price||b.basePrice||0)));
                      else if (filters.sortBy === 'price_high') out.sort((a,b) => (Number(b.price||b.basePrice||0) - Number(a.price||a.basePrice||0)));
                      else if (filters.sortBy === 'rating') out.sort((a,b) => (Number(b.rating||b.avgRating||0) - Number(a.rating||a.avgRating||0)));
                      else if (filters.sortBy === 'newest') out = out.reverse();
                      setFilteredItems(out);
                      setCurrentFilters(filters);
                      const chips = generateChipsFromFilters(filters);
                      setActiveFilters(chips);
                      setFilterOpen(false);
                    }}
                    onReset={() => {
                      setFilteredItems(items);
                      setActiveFilters([]);
                      setCurrentFilters({
                        types: ['product','service','rental','customize'],
                        category: '',
                        minPrice: '',
                        maxPrice: '',
                        location: '',
                        minRating: 0,
                        sortBy: 'relevance'
                      });
                    }}
                  />
                </div>
              </div>
            </>
          )}

          {/* Products Grid */}
          <div className={styles.productsGrid}>
            {filteredItems.map((item) => (
              <div key={item._id} className={`${styles.productCard} ${styles.hoverEffect}`}>
                {/* Wishlist Button for products, services, rentals, customize */}
                <button
                  type="button"
                  className={`${styles.wishlistBtn} ${wishlist.includes(item._id) ? styles.activeWishlist : ''}`}
                  onClick={() => toggleWithType(item._id, item._type)}
                >
                  <i className="fas fa-heart"></i>
                </button>

                {/* Image */}
                <div className={styles.productImageWrapper}>
                  <img
                    src={getImageUrl(item.image)}
                    alt={item.name}
                    className={styles.productImage}
                    loading="lazy"
                  />
                  {/* Quick View Overlay */}
                  <div className={styles.quickViewOverlay}>
                    <Button
                      variant="light"
                      className={styles.quickViewBtn}
                      onClick={() => {
                        if (item._type === 'product') {
                          navigate(`/wedding/view-product/${item._id}`);
                        } else if (item._type === 'service') {
                          if (item._id) {
                            navigate(`/appointment/${item._id}`, { state: { gig: item } });
                          } else {
                            const cat = encodeURIComponent(item.category || item.name || 'service');
                            navigate(`/services/${cat}`);
                          }
                        } else if (item._type === 'rental') {
                          navigate(`/rental/view-product/${item._id}`);
                        } else if (item._type === 'customize') {
                          navigate(`/customize-details/${item._id}`);
                        }
                      }}
                    >
                      <i className="fas fa-eye"></i> Quick View
                    </Button>
                  </div>
                </div>

                {/* Info */}
                <div className={styles.productInfo}>
                  <h4 className={styles.productTitle}>{item.name}</h4>

                  {/* Price Section with 20% OFF for products, dynamic sale for rentals, normal for services, customize */}
                  <div className={styles.priceWrapper}>
                    {item._type === 'product' ? (
                      (() => {
                        const original = Number(item.price || item.basePrice) || 0;
                        const isOnSale = !!item.isOnSale;
                        const salePercent = Number(item.salePercentage) || 0;
                        const discounted = (isOnSale && salePercent > 0) ? Math.round(original * (1 - salePercent / 100)) : original;
                        return (
                          <>
                            <span className={styles.currentPrice}>Rs.{discounted}</span>
                            {original > 0 && discounted < original && (
                              <span className={styles.originalPrice}>Rs.{original}</span>
                            )}
                            {isOnSale && salePercent > 0 && (
                              <span className={styles.discountBadge}>{salePercent}% OFF</span>
                            )}
                          </>
                        );
                      })()
                    ) : item._type === 'rental' && item.isOnSale && item.salePercentage > 0 ? (
                      (() => {
                        const original = Number(item.price) || 0;
                        const discounted = Math.round(original - (original * item.salePercentage / 100));
                        return (
                          <>
                            <span className={styles.currentPrice}>Rs.{discounted}</span>
                            <span className={styles.originalPrice}>Rs.{original}</span>
                            <span className={styles.discountBadge}>{item.salePercentage}% OFF</span>
                          </>
                        );
                      })()
                    ) : item._type === 'customize' && item.isOnSale && item.salePercentage > 0 ? (
                      (() => {
                        const original = Number(item.price || item.basePrice) || 0;
                        const discounted = Math.round(original - (original * item.salePercentage / 100));
                        return (
                          <>
                            <span className={styles.currentPrice}>Rs.{discounted}</span>
                            <span className={styles.originalPrice}>Rs.{original}</span>
                            <span className={styles.discountBadge}>{item.salePercentage}% OFF</span>
                          </>
                        );
                      })()
                    ) : item._type === 'service' && item.isOnSale && item.salePercentage > 0 ? (
                      (() => {
                        const original = Number(item.price || item.basePrice) || 0;
                        const salePercent = Number(item.salePercentage) || 0;
                        const discounted = Math.round(original * (1 - salePercent / 100));
                        return (
                          <>
                            <span className={styles.currentPrice}>Rs.{discounted}</span>
                            {original > 0 && discounted < original && (
                              <span className={styles.originalPrice}>Rs.{original}</span>
                            )}
                            {salePercent > 0 && (
                              <span className={styles.discountBadge}>{salePercent}% OFF</span>
                            )}
                          </>
                        );
                      })()
                    ) : (
                      <span className={styles.currentPrice}>Rs.{item.price || item.basePrice}</span>
                    )}
                  </div>

                  {/* Location + Rating */}
                  <div className={styles.ratingWrapper}>
                    <span className={styles.locationInline}>
                      <i className="fas fa-map-marker-alt"></i> {item.location || '—'}
                    </span>
                    <span className={styles.inlineDivider}></span>
                    <div className={styles.starRating}>
                      {[...Array(5)].map((_, i) => (
                        <span key={i} className={styles.emptyStar}>★</span>
                      ))}
                    </div>
                    <span className={styles.reviewCount}>(0)</span>
                  </div>

                  {/* Action Button */}
                  <div className={styles.cartBtnContainer}>
                    {item._type === 'product' ? (
                      <Button
                        variant="primary"
                        className={styles.addToCartBtn}
                        onClick={async () => {
                          try {
                            const token = localStorage.getItem('token');
                            if (!token) {
                              window.location.href = '/login';
                              return;
                            }
                            const API_BASE = 'http://localhost:5000';
                            await axios.post(
                              `${API_BASE}/api/cart/add`,
                              { productId: item._id, quantity: cartQuantity },
                              { headers: { Authorization: `Bearer ${token}` } }
                            );
                            window.dispatchEvent(new Event('cart:updated'));
                            window.dispatchEvent(new Event('cart:open'));
                            setSelectedProduct(item);
                            setShowCartPopup(true);
                            setTimeout(() => setShowCartPopup(false), 5000);
                          } catch (err) {
                            const msg = err?.response?.data?.error || err.message;
                            alert(`Add to cart failed: ${msg}`);
                            console.error('Add to cart failed:', err?.response?.data || err.message);
                          }
                        }}
                      >
                        <i className="fas fa-shopping-cart"></i> Add to Cart
                      </Button>
                    ) : item._type === 'service' ? (
                      <Button
                        variant="success"
                        className={styles.addToCartBtn}
                        onClick={() => navigate(`/appointment/${item._id}`, { state: { gig: item } })}
                      >
                        <i className="fas fa-calendar-check"></i> Book Appointment
                      </Button>
                    ) : item._type === 'rental' ? (
                      <Button
                        variant="warning"
                        className={styles.addToCartBtn}
                        onClick={() => navigate(`/rental/view-product/${item._id}`)}
                      >
                        <i className="fas fa-briefcase"></i> Rent Now
                      </Button>
                    ) : item._type === 'customize' ? (
                      <Button
                        variant="info"
                        className={styles.addToCartBtn}
                        onClick={() => navigate(`/customize-details/${item._id}`)}
                      >
                        <i className="fas fa-paint-brush"></i> Customize
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>
      {/* Cart add popup (used when adding products from home) */}
      <PopUpAddToCart
        isOpen={showCartPopup}
        onClose={() => setShowCartPopup(false)}
        product={selectedProduct || {}}
        quantity={cartQuantity}
        onViewCart={() => {
          window.dispatchEvent(new Event('cart:open'));
          setShowCartPopup(false);
        }}
        onCheckout={() => { window.location.href = '/checkout'; }}
        onContinueShopping={() => setShowCartPopup(false)}
        getImageUrl={(u) => getImageUrl(u)}
      />
      <br />
    <br />
      {/* Sidebars (cart & appointments) */}
  <AppointmentsSidebar />
  <CartSidebar />
  <RentalSidebar />
  <CustomizeSidebar />

      {/* Footer */}
      <Footer />
    </div>
  </>
  );
};

export default Home;