import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { FiHeart, FiShoppingCart, FiStar, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { FaMapMarkerAlt, FaStore } from 'react-icons/fa';
import { motion } from 'framer-motion';
import styles from './ViewProductDetails.module.css';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import CartSidebar from '../cart sidebar/cartSidebar';
import PopUpAddToCart from '../pop up add  to cart/PopUpAddToCart';

const ViewProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [vendorInfo, setVendorInfo] = useState(null);
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [isDarkTheme, setIsDarkTheme] = useState(false);

  // Check for dark theme preference
  useEffect(() => {
    const checkTheme = () => {
      const darkMode = document.body.classList.contains('dark-theme') || 
                      window.matchMedia('(prefers-color-scheme: dark)').matches;
      setIsDarkTheme(darkMode);
    };

    checkTheme();
    
    // Listen for theme changes
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.body, { 
      attributes: true, 
      attributeFilter: ['class'] 
    });

    return () => observer.disconnect();
  }, []);

  const getImageUrl = (path) => {
    if (!path) return '';
    const raw = String(path);
    if (/^https?:\/\//i.test(raw)) return raw;
    let normalized = raw.replace(/\\/g, '/').replace(/^backend\//i, '');
    if (!normalized.startsWith('/')) normalized = '/' + normalized;
    return `${API_BASE}${normalized}`;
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
        
        let vendorBasic = null;
        try {
          const res = await axios.get(`${API_BASE}/api/vendor/${vendorId}`);
          vendorBasic = res.data?.vendor || res.data;
        } catch (err) {
          if (err.response?.status === 404) {
            try {
              const dRes2 = await axios.get(`${API_BASE}/api/vendor/details/id/${vendorId}`);
              const detailsDirect = dRes2.data?.vendor || dRes2.data;
              setVendorInfo(detailsDirect);
              return;
            } catch (err2) {
              console.warn('Vendor details fallback failed:', err2);
            }
          }
          throw err;
        }

        if (vendorBasic?.email) {
          try {
            const dRes = await axios.get(`${API_BASE}/api/vendor/details/${encodeURIComponent(vendorBasic.email)}`);
            const details = dRes.data?.vendor || dRes.data;
            setVendorInfo(details || vendorBasic);
          } catch (err) {
            setVendorInfo(vendorBasic);
          }
        } else {
          setVendorInfo(vendorBasic);
        }
      } catch (err) {
        console.error('Failed to fetch vendor info:', err);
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

      const cartItem = {
        productId: product._id,
        quantity,
        selectedColor: selectedColor.name,
        selectedColorCode: selectedColor.code,
        selectedSize: selectedSize || null,
        price: getCurrentPrice()
      };

      await axios.post(`${API_BASE}/api/cart/add`, cartItem, {
        headers: { Authorization: `Bearer ${token}` }
      });

      window.dispatchEvent(new Event('cart:updated'));
      setShowCartPopup(true);
      setTimeout(() => setShowCartPopup(false), 5000);
    } catch (err) {
      const msg = err?.response?.data?.error || err.message;
      alert(`Add to cart failed: ${msg}`);
      console.error('Add to cart failed:', err);
    }
  };

  // Toggle wishlist
  const toggleWishlist = async () => {
    if (!product) return;

    const token = localStorage.getItem('token');
    if (!token) {
      setIsWishlisted(!isWishlisted);
      return;
    }

    try {
      await axios.post(
        `${API_BASE}/api/whishlist/toggle`,
        { itemId: product._id, itemType: 'Product' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setIsWishlisted(!isWishlisted);
    } catch (err) {
      console.warn('Wishlist toggle failed:', err);
    }
  };

  // Scroll thumbnails
  const scrollThumbs = (direction) => {
    const container = document.querySelector(`.${styles.thumbnailRow}`);
    if (!container) return;
    
    const scrollAmount = 100;
    if (direction === 'left') {
      container.scrollLeft -= scrollAmount;
    } else {
      container.scrollLeft += scrollAmount;
    }
  };

  // Handle popup actions
  const handleViewCart = () => {
    window.dispatchEvent(new Event('cart:open'));
    setShowCartPopup(false);
  };

  const handleCheckout = () => {
    navigate('/checkout');
  };

  const handleContinueShopping = () => {
    setShowCartPopup(false);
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
      <div className={`${styles.container} ${isDarkTheme ? styles.darkTheme : ''}`}>
        <Navbar />
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading product details...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className={`${styles.container} ${isDarkTheme ? styles.darkTheme : ''}`}>
        <Navbar />
        <div className={styles.errorContainer}>
          <h2>Product Not Found</h2>
          <p>The product you're looking for doesn't exist.</p>
          <button 
            onClick={() => navigate('/')}
            className={styles.backButton}
          >
            Back to Home
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const currentPrice = getCurrentPrice();
  const originalPrice = product.basePrice || 0;
  const discountPercent = originalPrice > 0 ? Math.round((1 - currentPrice / originalPrice) * 100) : 0;
  const availableColors = getAvailableColors();
  const availableSizes = getAvailableSizes();
  const stockInfo = getStockInfo();

  return (
    <div className={`${styles.container} ${isDarkTheme ? styles.darkTheme : ''}`}>
      <Navbar />

      <div className={styles.layout}>
        {/* Image Gallery */}
        <div className={styles.imageSection}>
          <div className={styles.mainImageContainer}>
            {images[selectedImage] ? (
              <img 
                src={getImageUrl(images[selectedImage])} 
                alt={product.name}
                className={styles.mainImage}
              />
            ) : (
              <div className={styles.noImage}>No Image Available</div>
            )}
          </div>
          
          {images.length > 0 && (
            <div className={styles.thumbnailContainer}>
              {images.length > 4 && (
                <button 
                  className={styles.thumbnailArrow}
                  onClick={() => scrollThumbs('left')}
                >
                  <FiChevronLeft />
                </button>
              )}
              
              <div className={styles.thumbnailRow}>
                {images.map((img, index) => (
                  <div 
                    key={index}
                    className={`${styles.thumbnail} ${
                      selectedImage === index ? styles.thumbnailActive : ''
                    }`}
                    onClick={() => setSelectedImage(index)}
                  >
                    <img src={getImageUrl(img)} alt={`Thumbnail ${index + 1}`} />
                  </div>
                ))}
              </div>
              
              {images.length > 4 && (
                <button 
                  className={styles.thumbnailArrow}
                  onClick={() => scrollThumbs('right')}
                >
                  <FiChevronRight />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className={styles.infoSection}>
          <h1 className={styles.title}>{product.name}</h1>
          
          <div className={styles.ratingSection}>
            <div className={styles.stars}>
              {[...Array(5)].map((_, i) => (
                <FiStar key={i} className={styles.star} />
              ))}
            </div>
            <span className={styles.reviewCount}>
              ({product.ratedBy || 120} reviews)
            </span>
            <div className={styles.location}>
              <FaMapMarkerAlt className={styles.locationIcon} />
              {product.location || 'Wah Cantt'}
            </div>
          </div>

          {/* Store Information */}
          {product.vendorId && (
            <div className={styles.storeSection}>
              <div className={styles.storeHeader}>
                <FaStore className={styles.storeIcon} />
                <span className={styles.storeLabel}>Sold by:</span>
              </div>
              <Link 
                to={`/wedding/store/${typeof product.vendorId === 'object' ? product.vendorId._id : product.vendorId}`} 
                className={styles.storeLink}
              >
                {vendorInfo ? (vendorInfo.shopName || `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim()) : 'Our Store'}
              </Link>
            </div>
          )}

          {/* Price Section */}
          <div className={styles.priceSection}>
            <div className={styles.currentPrice}>
              Rs. {formatPrice(currentPrice)}
            </div>
            {originalPrice > currentPrice && (
              <div className={styles.priceComparison}>
                <span className={styles.originalPrice}>
                  Rs. {formatPrice(originalPrice)}
                </span>
                <span className={styles.discountBadge}>
                  {discountPercent}% OFF
                </span>
              </div>
            )}
          </div>

          {/* Size Selection */}
          {product.stockType === 'variations' && availableSizes.length > 0 && (
            <div className={styles.sizeSection}>
              <h3 className={styles.sectionTitle}>
                Size <span className={styles.required}>*</span>
              </h3>
              <div className={styles.sizes}>
                {availableSizes.map((variation) => (
                  <button
                    key={variation.size}
                    className={`${styles.sizeOption} ${
                      selectedSize === variation.size ? styles.sizeSelected : ''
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
            <div className={styles.colorSection}>
              <h3 className={styles.sectionTitle}>
                Color <span className={styles.required}>*</span>
              </h3>
              <div className={styles.colors}>
                {availableColors.map((color, index) => (
                  <div
                    key={index}
                    className={`${styles.colorOption} ${
                      selectedColor?.code === color.code ? styles.colorSelected : ''
                    }`}
                    onClick={() => handleColorSelect(color)}
                  >
                    <div 
                      className={styles.colorSwatch}
                      style={{ backgroundColor: color.code }}
                    />
                    <span className={styles.colorName}>{color.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quantity Selection */}
          <div className={styles.quantitySection}>
            <h3 className={styles.sectionTitle}>Quantity</h3>
            <div className={styles.quantityControls}>
              <div className={styles.quantitySelector}>
                <button
                  className={styles.quantityBtn}
                  onClick={() => handleQuantityChange(-1)}
                  disabled={quantity <= 1}
                >
                  -
                </button>
                <input
                  type="text"
                  className={styles.quantityInput}
                  value={quantity}
                  readOnly
                />
                <button
                  className={styles.quantityBtn}
                  onClick={() => handleQuantityChange(1)}
                  disabled={quantity >= stockInfo.stock}
                >
                  +
                </button>
              </div>
              {stockInfo.showStock && (
                <div className={styles.stockInfo}>
                  {stockInfo.status === 'in-stock' && (
                    <span className={styles.inStock}>
                      {stockInfo.stock} items available
                    </span>
                  )}
                  {stockInfo.status === 'low-stock' && (
                    <span className={styles.lowStock}>
                      Only {stockInfo.stock} left in stock!
                    </span>
                  )}
                  {stockInfo.status === 'out-of-stock' && (
                    <span className={styles.outOfStock}>
                      Out of stock
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className={styles.actionButtons}>
            <motion.button 
              className={styles.addToCartBtn}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleAddToCart}
              disabled={!selectedColor || stockInfo.stock === 0}
            >
              <FiShoppingCart /> Add to Cart
            </motion.button>
            
            <button 
              className={`${styles.wishlistBtn} ${
                isWishlisted ? styles.wishlistActive : ''
              }`}
              onClick={toggleWishlist}
            >
              <FiHeart /> {isWishlisted ? 'In Wishlist' : 'Wishlist'}
            </button>
          </div>

          {/* Product Description */}
          <div className={styles.descriptionSection}>
            <h3 className={styles.sectionTitle}>Description</h3>
            <p className={styles.description}>{product.description}</p>
            
            {product.materials && product.materials.length > 0 && (
              <div className={styles.additionalInfo}>
                <strong>Materials:</strong> {product.materials.join(', ')}
              </div>
            )}
            
            {product.careInstructions && (
              <div className={styles.additionalInfo}>
                <strong>Care Instructions:</strong> {product.careInstructions}
              </div>
            )}
          </div>
        </div>

        {/* Delivery Information */}
        <div className={styles.deliverySection}>
          <div className={styles.deliveryCard}>
            <h3>Delivery Information</h3>
            
            <div className={styles.deliveryAddress}>
              <span>Deliver to {product.location || 'your location'}</span>
              <button className={styles.changeButton}>Change</button>
            </div>
            
            <div className={styles.deliveryOption}>
              <div><strong>Standard Delivery</strong></div>
              <div>Estimated by {new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}</div>
              <div>Rs. {product.deliveryFee || 150}</div>
            </div>

            <div className={styles.freeShipping}>
              Free shipping on orders over Rs. 2000
            </div>

            <div className={styles.codBadge}>
              Cash on Delivery Available
            </div>
          </div>

          <div className={styles.policyCard}>
            <h3>Return Policy</h3>
            <p>14 days easy return policy</p>
            <p>Warranty: {product.warranty || 'Not specified'}</p>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className={styles.relatedSection}>
          <h2 className={styles.relatedTitle}>You May Also Like</h2>
          <div className={styles.relatedGrid}>
            {relatedProducts.map((relatedProduct) => (
              <div 
                key={relatedProduct._id}
                className={styles.relatedCard}
                onClick={() => navigate(`/wedding/view-product/${relatedProduct._id}`)}
              >
                <div className={styles.relatedImage}>
                  <img 
                    src={relatedProduct.image} 
                    alt={relatedProduct.name}
                  />
                </div>
                <div className={styles.relatedInfo}>
                  <h4>{relatedProduct.name}</h4>
                  <div className={styles.relatedPrice}>
                    Rs. {formatPrice(relatedProduct.basePrice || relatedProduct.price)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Footer />
      <CartSidebar />
      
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
    </div>
  );
};

export default ViewProductDetails;