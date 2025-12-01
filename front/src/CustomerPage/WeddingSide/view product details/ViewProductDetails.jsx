import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { FiShoppingCart, FiStar, FiChevronLeft, FiChevronRight, FiHeart } from 'react-icons/fi';
import { FaMapMarkerAlt, FaStore, FaHeart, FaStar } from 'react-icons/fa';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye } from '@fortawesome/free-solid-svg-icons';
import { motion } from 'framer-motion';
import styles from './ViewProductDetails.module.css';
import ViewRating from '../../Review and Rating/ViewRating';
import prodStyle from '../../WeddingSide/home/Gigs.module.css';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import CartSidebar from '../cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';
import PopUpAddToCart from '../pop up add  to cart/PopUpAddToCart';

const ViewProductDetails = () => {
    // Refetch product after order to update stock
    const refetchProduct = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_BASE}/api/products/${id}`);
        setProduct(response.data);
        setLoading(false);
      } catch (err) {
        setLoading(false);
      }
    };
  const { id } = useParams();
  const navigate = useNavigate();
  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [quantity, setQuantity] = useState(1);
  
  const [vendorInfo, setVendorInfo] = useState(null);
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [isRatingOpen, setIsRatingOpen] = useState(false);
  const [ratingSummary, setRatingSummary] = useState({ avgStars: 0, count: 0 });
  // Sync with global theme (Navbar dispatches a 'themeChange' event and adds 'darkMode' class)
  useEffect(() => {
    const read = () => {
      const has = document.body.classList.contains('darkMode') || document.body.classList.contains('dark-theme');
      setIsDarkTheme(has);
    };

    // initial read
    read();

    // Listen for site-wide theme events
    const onTheme = (e) => {
      if (e?.detail && typeof e.detail.dark === 'boolean') setIsDarkTheme(Boolean(e.detail.dark));
      else read();
    };

    window.addEventListener('themeChange', onTheme);
    window.addEventListener('storage', read);

    return () => {
      window.removeEventListener('themeChange', onTheme);
      window.removeEventListener('storage', read);
    };
  }, []);

  const getImageUrl = (path) => {
    if (!path) return '';
    const raw = String(path);
    if (/^https?:\/\//i.test(raw)) return raw;
    let normalized = raw.replace(/\\/g, '/').replace(/^backend\//i, '');
    if (!normalized.startsWith('/')) normalized = '/' + normalized;
    return `${API_BASE}${normalized}`;
  };

  const toggleTheme = () => {
    setIsDarkTheme(prev => {
      const next = !prev;
      try {
        if (next) {
          document.body.classList.add('darkMode');
        } else {
          document.body.classList.remove('darkMode');
          document.body.classList.remove('dark-theme');
        }
        // notify other components
        window.dispatchEvent(new CustomEvent('themeChange', { detail: { dark: next } }));
        try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch(e) {}
      } catch (e) {
        console.warn('Theme toggle failed', e);
      }
      return next;
    });
  };

  // Fetch product details
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_BASE}/api/products/${id}`);
        const productData = response.data;
        setProduct(productData);

        // Set default selections
        if (productData.stockType === 'simple' && productData.simpleColors?.length > 0) {
          setSelectedColor(productData.simpleColors[0]);
        } else if (productData.stockType === 'variations' && productData.variations?.length > 0) {
          const firstVariation = productData.variations[0];
          setSelectedSize(firstVariation.size);
          if (firstVariation.colors?.length > 0) {
            setSelectedColor(firstVariation.colors[0]);
          }
        }

        // Fetch rating summary
        try {
          const summaryResponse = await axios.get(`${API_BASE}/api/ratings/product/product/${id}/summary`);
          console.log('Rating Summary Response:', summaryResponse.data);
          setRatingSummary(summaryResponse.data || { avgStars: 0, count: 0 });
        } catch (err) {
          console.warn('Failed to fetch rating summary:', err);
          setRatingSummary({ avgStars: 0, count: 0 });
        }

        setLoading(false);
      } catch (err) {
        console.error('Error fetching product:', err);
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id, API_BASE]);

  // Fetch vendor information
  useEffect(() => {
    if (!product?.vendorId) return;

    const fetchVendor = async () => {
      try {
        const raw = product.vendorId;
        const vendorId = (typeof raw === 'object') ? (raw._id || raw) : raw;

        // First try VendorDetails by id (route: /api/vendor/details/id/:id)
        try {
          const dRes = await axios.get(`${API_BASE}/api/vendor/details/id/${vendorId}`);
          const detailsDirect = dRes.data?.vendor || dRes.data;
          setVendorInfo(detailsDirect);
          return;
        } catch (err) {
          // If not found, continue to try Vendor basic route
          if (err.response && err.response.status !== 404) {
            console.warn('Error fetching vendor details by id, continuing to vendor/:id fallback', err);
          }
        }

        // Fallback: try Vendor by id (route: /api/vendor/:id)
        try {
          const res = await axios.get(`${API_BASE}/api/vendor/${vendorId}`);
          const vendorBasic = res.data?.vendor || res.data;

          // If we have an email, fetch the full details by email
          if (vendorBasic?.email) {
            try {
              const detRes = await axios.get(`${API_BASE}/api/vendor/details/${encodeURIComponent(vendorBasic.email)}`);
              const details = detRes.data?.vendor || detRes.data;
              setVendorInfo(details || vendorBasic);
            } catch (err) {
              setVendorInfo(vendorBasic);
            }
          } else {
            setVendorInfo(vendorBasic);
          }
        } catch (err) {
          if (err.response?.status === 404) {
            // Nothing found for this id — keep vendorInfo null but avoid noisy console.error
            console.debug(`Vendor not found for id ${vendorId}`);
          } else {
            console.error('Failed to fetch vendor info:', err);
          }
        }
      } catch (err) {
        console.error('Unexpected error while fetching vendor info:', err);
      }
    };

    fetchVendor();
  }, [product, API_BASE]);

  // Fetch related products
  useEffect(() => {
    if (!product) return;

    const fetchRelated = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/products`);
        let related = (Array.isArray(res.data) ? res.data : [])
          .filter(p => p.category === product.category && p._id !== product._id)
          .map(p => ({
            ...p,
            image: getImageUrl(p.image),
            gallery: Array.isArray(p.gallery) ? p.gallery.map(img => getImageUrl(img)) : []
          }));

        // Shuffle results
        for (let i = related.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [related[i], related[j]] = [related[j], related[i]];
        }

        setRelatedProducts(related.slice(0, 4));
      } catch (err) {
        console.error('Failed to fetch related products:', err);
      }
    };

    fetchRelated();
  }, [product, API_BASE]);

  // Get current price
  const getCurrentPrice = () => {
    if (!product) return 0;
    
    const basePrice = product.basePrice || 0;
    
    if (selectedColor && selectedColor.price) {
      return selectedColor.price;
    }
    
    return basePrice;
  };

  // Get available colors
  const getAvailableColors = () => {
    if (!product) return [];
    
    if (product.stockType === 'simple') {
      return product.simpleColors || [];
    }
    
    if (product.stockType === 'variations' && selectedSize) {
      const variation = product.variations.find(v => v.size === selectedSize);
      return variation ? variation.colors : [];
    }
    
    return [];
  };

  // Get available sizes
  const getAvailableSizes = () => {
    if (!product) return [];
    
    if (product.stockType === 'variations') {
      return product.variations || [];
    }
    
    return [];
  };

  // Get stock information - Only show if less than 5 pieces
  const getStockInfo = () => {
    if (!selectedColor) return { stock: 0, status: 'out-of-stock', showStock: false };
    
    const stock = selectedColor.stock || 0;
    const showStock = stock <= 5;
    
    if (stock === 0) {
      return { stock, status: 'out-of-stock', showStock: true };
    } else if (stock <= 5) {
      return { stock, status: 'low-stock', showStock: true };
    } else {
      return { stock, status: 'in-stock', showStock: false };
    }
  };

  // Handle quantity changes
  const handleQuantityChange = (change) => {
    const stockInfo = getStockInfo();
    const newQuantity = quantity + change;
    
    if (newQuantity < 1) return;
    if (newQuantity > stockInfo.stock) return;
    
    setQuantity(newQuantity);
  };

  // Handle color selection
  const handleColorSelect = (color) => {
    setSelectedColor(color);
    setQuantity(1);
  };

  // Handle size selection
  const handleSizeSelect = (size) => {
    setSelectedSize(size);
    setSelectedColor(null);
    setQuantity(1);
    
    // Auto-select first color for the selected size
    const variation = product.variations.find(v => v.size === size);
    if (variation && variation.colors?.length > 0) {
      setSelectedColor(variation.colors[0]);
    }
  };

  // Add to cart
  const handleAddToCart = async () => {
    if (!product || !selectedColor) return;

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }

      // Always send color and size as backend expects for stock decrement
      const cartItem = {
        productId: product._id,
        quantity,
        color: selectedColor.name, // backend expects 'color' field
        size: selectedSize || null, // backend expects 'size' field
        price: getCurrentPrice(),
        // Optionally send colorCode for reference
        colorCode: selectedColor.code
      };

      await axios.post(`${API_BASE}/api/cart/add`, cartItem, {
        headers: { Authorization: `Bearer ${token}` }
      });

      window.dispatchEvent(new Event('cart:updated'));
      setShowCartPopup(true);
      await refetchProduct(); // Refetch product after add to cart
      setTimeout(() => setShowCartPopup(false), 5000);
    } catch (err) {
      const msg = err?.response?.data?.error || err.message;
      alert(`Add to cart failed: ${msg}`);
      console.error('Add to cart failed:', err);
    }
  };

  

  // Scroll thumbnails
  const scrollThumbs = (direction) => {
    const container = document.querySelector(`.${styles.productThumbnailRow}`);
    if (!container) return;
    
    const scrollAmount = 100;
    if (direction === 'left') {
      container.scrollLeft -= scrollAmount;
    } else {
      container.scrollLeft += scrollAmount;
    }
  };

  // Handle popup actions
  const handleViewCart = async () => {
    window.dispatchEvent(new Event('cart:open'));
    setShowCartPopup(false);
    await refetchProduct(); // Refetch product after cart action
  };

  const handleCheckout = async () => {
    navigate('/checkout');
    await refetchProduct(); // Refetch product after checkout
  };

  const handleContinueShopping = async () => {
    setShowCartPopup(false);
    await refetchProduct(); // Refetch product after continue shopping
  };

  // Format price
  const formatPrice = (val) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return '0';
    try {
      return num.toLocaleString();
    } catch (_) {
      return String(num);
    }
  };

  // Get all images
  const images = React.useMemo(() => {
    const cover = product?.image ? [product.image] : [];
    const gallery = Array.isArray(product?.gallery) ? product.gallery : [];
    return [...cover, ...gallery].filter(img => img);
  }, [product]);

  if (loading) {
    return (
      <div className={`${styles.productDetailsContainer} ${isDarkTheme ? styles.dark : ''}`}>
        <Navbar />
        <div className={styles.productLoadingContainer}>
          <div className={styles.productLoadingSpinner}></div>
          <p>Loading product details...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className={`${styles.productDetailsContainer} ${isDarkTheme ? styles.dark : ''}`}>
        <Navbar />
        <div className={styles.productErrorContainer}>
          <h2 className={styles.productErrorTitle}>Product Not Found</h2>
          <p className={styles.productErrorMessage}>The product you're looking for doesn't exist.</p>
          <button 
            onClick={() => navigate('/')}
            className={styles.productBackButton}
          >
            Back to Home
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  // Pricing: respect per-color price, otherwise apply product-level sale if present
  const baseOriginal = product.basePrice || product.price || 0;
  const isOnSale = !!product.isOnSale;
  const salePercent = Number(product.salePercentage) || 0;
  // If color selected, apply sale to color price
  const colorOriginal = selectedColor && selectedColor.price ? selectedColor.price : baseOriginal;
  const currentPrice = (isOnSale && salePercent > 0)
    ? Math.round(colorOriginal * (1 - salePercent / 100))
    : colorOriginal;
  const originalPrice = colorOriginal;
  const discountPercent = (originalPrice > 0 && currentPrice < originalPrice)
    ? Math.round((1 - currentPrice / originalPrice) * 100)
    : 0;
  const availableColors = getAvailableColors();
  const availableSizes = getAvailableSizes();
  const stockInfo = getStockInfo();

  return (
    <>
      <div className={`${styles.productDetailsContainer} ${isDarkTheme ? styles.dark : ''}`}>
        <Navbar />
        <button className={styles.themeToggle} onClick={toggleTheme}>{isDarkTheme ? 'Light' : 'Dark'} Mode</button>

        <div className={styles.productDetailsLayout}>
          {/* Left Column - Images */}
          <div className={styles.productLeftColumn}>
            <div className={styles.productImageSection}>
              <div className={styles.productMainImageContainer}>
                {images[selectedImage] ? (
                  <img 
                    src={getImageUrl(images[selectedImage])} 
                    alt={product.name}
                    className={styles.productMainImage}
                  />
                ) : (
                  <div className={styles.productNoImage}>No Image Available</div>
                )}
              </div>
              
              {images.length > 0 && (
                <div className={styles.productThumbnailContainer}>
                  {images.length > 4 && (
                    <button 
                      className={styles.productThumbnailArrow}
                      onClick={() => scrollThumbs('left')}
                    >
                      <FiChevronLeft />
                    </button>
                  )}
                  
                  <div className={styles.productThumbnailRow}>
                    {images.map((img, index) => (
                      <div 
                        key={index}
                        className={`${styles.productThumbnail} ${
                          selectedImage === index ? styles.productThumbnailActive : ''
                        }`}
                        onClick={() => setSelectedImage(index)}
                      >
                        <img src={getImageUrl(img)} alt={`Thumbnail ${index + 1}`} />
                      </div>
                    ))}
                  </div>
                  
                  {images.length > 4 && (
                    <button 
                      className={styles.productThumbnailArrow}
                      onClick={() => scrollThumbs('right')}
                    >
                      <FiChevronRight />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Description Section */}
            <div className={styles.productDescriptionSection}>
              <h3 className={styles.productSectionTitle}>Description</h3>
              <p className={styles.productDescriptionText}>{product.description}</p>

              {product.materials && product.materials.length > 0 && (
                <div className={styles.productAdditionalInfo}>
                  <strong>Materials:</strong> {product.materials.join(', ')}
                </div>
              )}

              {product.careInstructions && (
                <div className={styles.productAdditionalInfo}>
                  <strong>Care Instructions:</strong> {product.careInstructions}
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Product Info */}
          <div className={styles.productRightColumn}>
            <div className={styles.productInfoContainer}>
              <h1 className={styles.productTitle}>{product.name}</h1>
              
              <div className={styles.productRatingSection}>
                <button
                  type="button"
                  className={styles.productRatingButton}
                  onClick={() => setIsRatingOpen(true)}
                  aria-label="View product reviews"
                >
                  <div className={styles.productStars}>
                    {(() => {
                      const rating = ratingSummary.avgStars || 0;
                      const filled = Math.floor(rating);
                      return [...Array(5)].map((_, i) => {
                        if (i < filled) {
                          return <FaStar key={i} className={`${styles.productStar} ${styles.productStarFilled}`} />;
                        } else {
                          return <FiStar key={i} className={`${styles.productStar} ${styles.productStarEmpty}`} />;
                        }
                      });
                    })()}
                  </div>
                  <span className={styles.productReviewCount}>
                    {ratingSummary.count > 0 
                      ? `${ratingSummary.avgStars}/5 (${ratingSummary.count} reviews)`
                      : 'No reviews yet'
                    }
                  </span>
                </button>
                <div className={styles.productLocation}>
                  <FaMapMarkerAlt className={styles.productLocationIcon} />
                  {product.location || 'Wah Cantt'}
                </div>
              </div>

              {/* Store Information */}
              {product.vendorId && (
                <div className={styles.productStoreSection}>
                  <div className={styles.productStoreHeader}>
                    <FaStore className={styles.productStoreIcon} />
                    <span className={styles.productStoreLabel}>Sold by:</span>
                  </div>
                  <Link 
                    to={`/wedding/store/${typeof product.vendorId === 'object' ? product.vendorId._id : product.vendorId}`} 
                    className={styles.productStoreLink}
                  >
                    {vendorInfo ? (vendorInfo.shopName || `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim()) : 'Our Store'}
                  </Link>
                </div>
              )}

              {/* Price Section */}
              <div className={styles.productPriceSection}>
                <div className={styles.productCurrentPrice}>
                  Rs. {formatPrice(currentPrice)}
                </div>
                {originalPrice > currentPrice && (
                  <div className={styles.productPriceComparison}>
                    <span className={styles.productOriginalPrice}>
                      Rs. {formatPrice(originalPrice)}
                    </span>
                    <span className={styles.productDiscountBadge}>
                      {discountPercent}% OFF
                    </span>
                  </div>
                )}
                {!originalPrice && isOnSale && salePercent > 0 && (
                  <div className={styles.productSaleNotice}>{salePercent}% OFF</div>
                )}
              </div>

              {/* Size Selection */}
              {product.stockType === 'variations' && availableSizes.length > 0 && (
                <div className={styles.productSizeSection}>
                  <h3 className={styles.productSectionTitle}>
                    Size <span className={styles.productRequired}>*</span>
                  </h3>
                  <div className={styles.productSizesContainer}>
                    {availableSizes.map((variation) => (
                      <button
                        key={variation.size}
                        className={`${styles.productSizeOption} ${
                          selectedSize === variation.size ? styles.productSizeSelected : ''
                        }`}
                        onClick={() => handleSizeSelect(variation.size)}
                      >
                        {variation.size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Color Selection */}
              {availableColors.length > 0 && (
                <div className={styles.productColorSection}>
                  <h3 className={styles.productSectionTitle}>
                    Color <span className={styles.productRequired}>*</span>
                  </h3>
                  <div className={styles.productColorsContainer}>
                    {availableColors.map((color, index) => (
                      <div
                        key={index}
                        className={`${styles.productColorOption} ${
                          selectedColor?.code === color.code ? styles.productColorSelected : ''
                        }`}
                        onClick={() => handleColorSelect(color)}
                      >
                        <div 
                          className={styles.productColorSwatch}
                          style={{ backgroundColor: color.code }}
                        />
                        <span className={styles.productColorName}>{color.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity Selection */}
              <div className={styles.productQuantitySection}>
                <h3 className={styles.productSectionTitle}>Quantity</h3>
                <div className={styles.productQuantityControls}>
                  <div className={styles.productQuantitySelector}>
                    <button
                      className={styles.productQuantityBtn}
                      onClick={() => handleQuantityChange(-1)}
                      disabled={quantity <= 1}
                    >
                      -
                    </button>
                    <input
                      type="text"
                      className={styles.productQuantityInput}
                      value={quantity}
                      readOnly
                    />
                    <button
                      className={styles.productQuantityBtn}
                      onClick={() => handleQuantityChange(1)}
                      disabled={quantity >= stockInfo.stock}
                    >
                      +
                    </button>
                  </div>
                  {stockInfo.showStock && (
                    <div className={styles.productStockInfo}>
                      {stockInfo.status === 'in-stock' && (
                        <span className={styles.productInStock}>
                          {stockInfo.stock} items available
                        </span>
                      )}
                      {stockInfo.status === 'low-stock' && (
                        <span className={styles.productLowStock}>
                          Only {stockInfo.stock} left in stock!
                        </span>
                      )}
                      {stockInfo.status === 'out-of-stock' && (
                        <span className={styles.productOutOfStock}>
                          Out of stock
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className={styles.productActionButtons}>
                <motion.button 
                  className={styles.productAddToCartBtn}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleAddToCart}
                  disabled={!selectedColor || stockInfo.stock === 0}
                >
                  <FiShoppingCart /> Add to Cart
                </motion.button>
                
               
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className={styles.productRelatedSection}>
            <h2 className={styles.productRelatedTitle} style={{ textTransform: 'uppercase', color: '#D51C5C', fontWeight: 700, letterSpacing: '2px' }}>
              MORE IN {product?.category && product.category.toUpperCase()}
            </h2>
           <div className={prodStyle.productsGrid}>
              {relatedProducts.map((product) => (
              <div key={product._id} className={`${prodStyle.productCard} ${prodStyle.hoverEffect}`}>
                <button
                  type="button"
                  className={`${prodStyle.wishlistBtn} ${styles.wishlistBtn}`}
                  
                  title={'Add to wishlist'}
                >
                  <FiHeart />
                </button>

                <div className={prodStyle.productImageWrapper}>
                  <img
                    src={getImageUrl(product.image) || '/logo192.png'}
                    alt={product.name}
                    className={prodStyle.productImage}
                    loading="lazy"
                    onError={(e) => { e.target.src = '/logo192.png'; }}
                  />
                  <div className={prodStyle.quickViewOverlay}>
                    <button 
                      className={prodStyle.quickViewBtn} 
                      onClick={() => navigate(`/wedding/view-product/${product._id}`)}
                    >
                      <FontAwesomeIcon icon={faEye} /> Quick View
                    </button>
                  </div>
                </div>

                <div className={prodStyle.productInfo}>
                  <h4 className={prodStyle.productTitle}>{product.name}</h4>
                  <div className={prodStyle.priceWrapper}>
                    {(() => {
                      const original = Number(product.price) || 0;
                      const isOnSale = !!product.isOnSale;
                      const salePercent = Number(product.salePercentage) || 0;
                      const discounted = (isOnSale && salePercent > 0) ? Math.round(original * (1 - salePercent / 100)) : original;
                      return (
                        <>
                          <div className={prodStyle.priceRow}>
                            <span className={prodStyle.currentPrice}>Rs.{discounted}</span>
                            {original > 0 && discounted < original && <span className={prodStyle.originalPrice}>Rs.{original}</span>}
                          </div>
                          {isOnSale && salePercent > 0 && <span className={prodStyle.discountBadge}>{salePercent}% OFF</span>}
                        </>
                      );
                    })()}
                  </div>
                  <div className={prodStyle.ratingWrapper}>
                    <span className={prodStyle.locationInline}>
                      <FaMapMarkerAlt className={prodStyle.locationIcon} /> {product.location || '—'}
                    </span>
                    <span className={prodStyle.inlineDivider}></span>
                    <div className={prodStyle.starRating}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span key={i} className={i < 4 ? prodStyle.filledStar : prodStyle.emptyStar}>★</span>
                      ))}
                    </div>
                    <span className={prodStyle.reviewCount}>(45)</span>
                  </div>
                  <div className={prodStyle.cartBtnContainer}>
                    <button 
                      className={prodStyle.addToCartBtn} 
                      onClick={() => navigate(`/wedding/view-product/${product._id}`)}
                    >
                      <FiShoppingCart style={{ marginRight: 6 }} /> View Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
            </div>
          </div>
        )}
      </div>

      <Footer />
      <AppointmentsSidebar />
      <CartSidebar />
      <RentalSidebar />
      <CustomizeSidebar />

      <ViewRating 
        isOpen={isRatingOpen} 
        onClose={() => {
          setIsRatingOpen(false);
          // Refresh rating summary after modal closes
          if (product && product._id) {
            axios.get(`${API_BASE}/api/ratings/product/product/${product._id}/summary`)
              .then(res => {
                console.log('Refreshed Rating Summary:', res.data);
                setRatingSummary(res.data || { avgStars: 0, count: 0 });
              })
              .catch(err => console.warn('Failed to refresh rating summary:', err));
          }
        }} 
        product={product} 
      />

      <PopUpAddToCart
        isOpen={showCartPopup}
        onClose={() => setShowCartPopup(false)}
        product={product}
        quantity={quantity}
        selectedColor={selectedColor}
        selectedSize={selectedSize}
        onViewCart={handleViewCart}
        onCheckout={handleCheckout}
        onContinueShopping={handleContinueShopping}
        getImageUrl={getImageUrl}
      />
    </>
  );
};

export default ViewProductDetails;