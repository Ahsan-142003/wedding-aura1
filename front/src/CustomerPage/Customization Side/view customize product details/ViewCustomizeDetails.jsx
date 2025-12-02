
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FiHeart, FiShoppingCart } from 'react-icons/fi';
import { FaMapMarkerAlt, FaHeart } from 'react-icons/fa';

import { 
  faHeart, 
  faShoppingCart, 
  faArrowLeft, 
  faTruck, 
  faClock, 
  faRuler, 
  faPalette,
  faCheck,
  faStar,
  faShieldAlt,
  faEye
} from '@fortawesome/free-solid-svg-icons';
import { Button, Container, Row, Col } from 'react-bootstrap';
import styles from './ViewCustomizeDetails.module.css';
import prodStyle from '../../WeddingSide/home/Gigs.module.css';
import { Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import PopUpAddToCustomizeCart from '../pop up add to customization cart/PopUpAddToCustomizeCart';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../customize sidebar/CustomizeSidebar';
import ViewRating from '../../Review and Rating/ViewRating';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const ViewCustomizeDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedImage, setSelectedImage] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [customizationData, setCustomizationData] = useState({});
  const [activeTab, setActiveTab] = useState('description');
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [vendorInfo, setVendorInfo] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [relatedWishlistStatus, setRelatedWishlistStatus] = useState({});
  // Image preview state for uploaded images
  const [imagePreviews, setImagePreviews] = useState({});
  const [isRatingOpen, setIsRatingOpen] = useState(false);
  const [ratingSummary, setRatingSummary] = useState({ avgStars: 0, count: 0 });
  const [hasDeliveredOrder, setHasDeliveredOrder] = useState(false);

  // Ensure customizationOptions is always defined, after item is available
  const customizationOptions = item?.customizationOptions || [];
  useEffect(() => {
    // Check system theme preference
    const darkModeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDarkTheme(darkModeMediaQuery.matches);
    
    const handleThemeChange = (e) => {
      setIsDarkTheme(e.matches);
    };

    darkModeMediaQuery.addEventListener('change', handleThemeChange);
    
    return () => {
      darkModeMediaQuery.removeEventListener('change', handleThemeChange);
    };
  }, []);

  useEffect(() => {
    const fetchItem = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/customize/${id}`);
        setItem(res.data);
        setSelectedImage(getImageUrl(res.data.image));
        if (res.data.availableColors && res.data.availableColors.length > 0) {
          setSelectedColor(res.data.availableColors[0]);
        }
        if (res.data.availableSizes && res.data.availableSizes.length > 0) {
          setSelectedSize(res.data.availableSizes[0]);
        }
        
        // Fetch rating summary for this customization item
        try {
          const summaryResponse = await axios.get(`http://localhost:5000/api/ratings/product/customize/${id}/summary`);
          console.log('Customization Rating Summary:', summaryResponse.data);
          setRatingSummary(summaryResponse.data || { avgStars: 0, count: 0 });
        } catch (err) {
          console.warn('Failed to fetch rating summary for customization:', err);
          setRatingSummary({ avgStars: 0, count: 0 });
        }
      } catch (err) {
        console.error('Failed to load item', err);
        setError('Failed to load customization details');
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [id]);

  useEffect(() => {
    const checkWishlist = async () => {
      try {
  const token = localStorage.getItem('token');
        if (!token) return;
        const res = await axios.get('http://localhost:5000/api/whishlist', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const wishlistIds = Array.isArray(res.data) ? res.data.map(i => String(i.itemId)) : [];
        setIsInWishlist(wishlistIds.includes(String(id)));
      } catch (err) {
        console.warn('Could not check wishlist:', err);
      }
    };
    checkWishlist();
  }, [id]);

  // Fetch vendor summary when item loads
  useEffect(() => {
    if (!item?.vendorId) return;
    let mounted = true;
    const fetchVendor = async () => {
      try {
        const vid = (typeof item.vendorId === 'object') ? (item.vendorId._id || item.vendorId) : item.vendorId;
        
        // Try VendorDetails endpoint first
        try {
          const res = await axios.get(`http://localhost:5000/api/vendor/details/id/${vid}`);
          if (mounted && res.data) {
            setVendorInfo(res.data);
            return;
          }
        } catch (err) {
          console.warn('VendorDetails not found, trying Vendor model:', err.message);
        }

        // Fallback: try Vendor model
        try {
          const res2 = await axios.get(`http://localhost:5000/api/vendor/${vid}`);
          if (mounted && res2.data) {
            setVendorInfo(res2.data);
          }
        } catch (err2) {
          console.warn('Vendor also not found:', err2.message);
        }
      } catch (err) {
        console.error('Error fetching vendor info:', err);
      }
    };
    fetchVendor();
    return () => { mounted = false; };
  }, [item]);

  // Fetch related products from same category
  useEffect(() => {
    if (!item?.category) return;
    let mounted = true;
    const fetchRelated = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/customize');
        if (mounted && res.data) {
          // Filter products from same category, exclude current item
          const related = res.data
            .filter(p => p.category === item.category && p._id !== item._id)
            .slice(0, 4); // Limit to 4 products
          setRelatedProducts(related);
          
          // Check wishlist status for related products
          const token = localStorage.getItem('token');
          if (token && related.length > 0) {
            try {
              const wishRes = await axios.get('http://localhost:5000/api/whishlist', {
                headers: { Authorization: `Bearer ${token}` }
              });
              const wishlistIds = Array.isArray(wishRes.data) ? wishRes.data.map(i => String(i.itemId)) : [];
              const statusMap = {};
              related.forEach(product => {
                statusMap[product._id] = wishlistIds.includes(String(product._id));
              });
              setRelatedWishlistStatus(statusMap);
            } catch (err) {
              console.warn('Could not check related wishlist:', err);
            }
          }
        }
      } catch (err) {
        console.warn('Failed to fetch related products:', err);
      }
    };
    fetchRelated();
    return () => { mounted = false; };
  }, [item]);

  const handleAddToCart = async () => {
    try {
  const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }
      
      // Validate required customization fields
      if (customizationOptions && customizationOptions.length > 0) {
        const requiredFields = customizationOptions.filter(opt => opt.required);
        
        for (let i = 0; i < requiredFields.length; i++) {
          const field = requiredFields[i];
          if (!customizationData[field.label] || customizationData[field.label] === '') {
            // Find the input element and scroll to it
            const inputElement = document.querySelector(`[data-field-label="${field.label}"]`);
            if (inputElement) {
              // Scroll to the element
              inputElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
              
              // Add error class for red border and blink effect
              inputElement.classList.add(styles.fieldError);
              
              // Remove error class after 3 seconds
              setTimeout(() => {
                inputElement.classList.remove(styles.fieldError);
              }, 3000);
            }
            return;
          }
        }
      }
      
      // Create FormData to send file and other data
      const formData = new FormData();
      formData.append('customizeId', item._id);
      formData.append('quantity', quantity);
      formData.append('selectedColor', selectedColor);
      formData.append('selectedSize', selectedSize);
      
      // Separate files from text customization data
      const customizationDetailsObj = {};
      const fileFields = [];
      
      Object.keys(customizationData).forEach(key => {
        const value = customizationData[key];
        if (value instanceof File) {
          // This is a file, append to FormData separately
          formData.append(key, value);
          fileFields.push(key);
        } else {
          // This is text/number/date data
          customizationDetailsObj[key] = value;
        }
      });
      
      // Send text customization details as JSON string
      formData.append('customizationDetails', JSON.stringify(customizationDetailsObj));
      // Send list of file field names so backend knows which fields are files
      formData.append('fileFields', JSON.stringify(fileFields));
      
      // Use customize cart API endpoint
      await axios.post(
        'http://localhost:5000/api/customize/cart/add',
        formData,
        { 
          headers: { 
            Authorization: `Bearer ${token}`
            // Don't set Content-Type, let axios set it with boundary
          } 
        }
      );
      
      window.dispatchEvent(new Event('cart:updated'));
      window.dispatchEvent(new Event('customize:updated'));
      setShowCartPopup(true);
      setTimeout(() => setShowCartPopup(false), 5000);
    } catch (err) {
      const msg = err?.response?.data?.error || err.message;
      alert(`Failed to add to cart: ${msg}`);
      console.error('Add to cart failed:', err);
    }
  };

  const toggleWishlist = async () => {
    try {
  const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }
      const res = await axios.post(
        'http://localhost:5000/api/whishlist/toggle',
        { itemId: id, itemType: 'Customization' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data && res.data.action === 'added') {
        setIsInWishlist(true);
      } else if (res.data && res.data.action === 'removed') {
        setIsInWishlist(false);
      }
      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (err) {
      console.warn('Wishlist toggle failed:', err);
    }
  };

  const toggleRelatedProductWishlist = async (productId) => {
    try {
  const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }
      const res = await axios.post(
        'http://localhost:5000/api/whishlist/toggle',
        { itemId: productId, itemType: 'Customization' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Update local wishlist status
      if (res.data && res.data.action === 'added') {
        setRelatedWishlistStatus(prev => ({ ...prev, [productId]: true }));
      } else if (res.data && res.data.action === 'removed') {
        setRelatedWishlistStatus(prev => ({ ...prev, [productId]: false }));
      }
      
      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (err) {
      console.warn('Wishlist toggle failed:', err);
    }
  };

  const handleCustomizationChange = (label, value) => {
    setCustomizationData(prev => ({ ...prev, [label]: value }));
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className={`${styles.loadingContainer} ${isDarkTheme ? styles.darkTheme : ''}`}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading product details...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !item) {
    return (
      <>
        <Navbar />
        <div className={`${styles.errorContainer} ${isDarkTheme ? styles.darkTheme : ''}`}>
          <div className={styles.errorIcon}>⚠️</div>
          <h3>{error || 'Product not found'}</h3>
          <p>We couldn't find the product you're looking for.</p>
          <Button 
            className={styles.retryBtn} 
            onClick={() => window.location.reload()}
          >
            Try Again
          </Button>
        </div>
        <Footer />
      </>
    );
  }

  const allImages = [
    item.image,
    ...(item.gallery || [])
  ].filter(Boolean).map(img => getImageUrl(img));

  const originalPrice = Number(item.price || item.basePrice) || 0;
  const isOnSaleMain = !!item.isOnSale;
  const salePercentMain = Number(item.salePercentage) || 0;
  const discountedPrice = (isOnSaleMain && salePercentMain > 0) ? Math.round(originalPrice * (1 - salePercentMain / 100)) : originalPrice;

  return (
    <>
      <Navbar />
      <div className={`${styles.pageContainer} ${isDarkTheme ? styles.darkTheme : ''}`}>
        <Container>
          {/* Breadcrumb and Back Button */}
          <div className={styles.navigationSection}>
            <button className={styles.backBtn} onClick={() => navigate(-1)}>
              <FontAwesomeIcon icon={faArrowLeft} />
              Back to Products
            </button>
          </div>

          {/* Main Product Section */}
          <div className={styles.productMain}>
            <Row>
              {/* Product Images */}
              <Col lg={6} className={styles.imageColumn}>
                <div className={styles.imageGallery}>
                  <div className={styles.mainImageContainer}>
                    <img 
                      src={selectedImage} 
                      alt={item.name} 
                      className={styles.mainImage}
                    />
                    <button 
                      className={`${styles.wishlistButton} ${isInWishlist ? styles.inWishlist : ''}`}
                      onClick={toggleWishlist}
                    >
                      <FontAwesomeIcon icon={faHeart} />
                    </button>
                    {originalPrice > discountedPrice && (
                      <div className={styles.discountBadge}>
                        Save {Math.round((1 - discountedPrice/originalPrice) * 100)}%
                      </div>
                    )}
                  </div>
                  
                  {allImages.length > 1 && (
                    <div className={styles.thumbnailStrip}>
                      {allImages.map((img, index) => (
                        <div 
                          key={index}
                          className={`${styles.thumbnailContainer} ${selectedImage === img ? styles.activeThumbnail : ''}`}
                          onClick={() => setSelectedImage(img)}
                        >
                          <img src={img} alt={`${item.name} view ${index + 1}`} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Col>

              {/* Product Details */}
              <Col lg={6} className={styles.detailsColumn}>
                <div className={styles.productDetails}>
                  {/* Category and Title */}
                  <div className={styles.categoryTag}>{item.category}</div>
                  <h1 className={styles.productTitle}>{item.name}</h1>
                  
                  {/* Rating */}
                  <div>
                    <button
                      type="button"
                      className={styles.ratingButton}
                      onClick={() => setIsRatingOpen(true)}
                      aria-label="View product reviews"
                    >
                      <div className={styles.stars}>
                        {(() => {
                          const ratingVal = ratingSummary.avgStars || 0;
                          const rounded = Math.round(ratingVal);
                          return [1,2,3,4,5].map((star) => (
                            <span key={star} className={star <= rounded ? styles.filledStar : styles.emptyStar}>
                              {/* use FiStar SVG for outlined/star stroke look */}
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M12 .587l3.668 7.431L23.6 9.75l-5.7 5.556L19.335 24 12 20.013 4.665 24l1.435-8.694L.4 9.75l7.932-1.732L12 .587z"></path>
                              </svg>
                            </span>
                          ));
                        })()}
                      </div>
                      <span className={styles.ratingText}>
                        {ratingSummary.count > 0 
                          ? `${ratingSummary.avgStars}/5 (${ratingSummary.count} reviews)`
                          : 'No reviews yet'
                        }
                      </span>
                    </button>
                  </div>

                  {/* Price */}
                  <div className={styles.priceSection}>
                    <div className={styles.currentPrice}>Rs. {discountedPrice.toLocaleString()}</div>
                    {originalPrice > discountedPrice && (
                      <div className={styles.originalPrice}>Rs. {originalPrice.toLocaleString()}</div>
                    )}
                  </div>

                  {/* Product Features */}
                  <div className={styles.featuresGrid}>
                    <div className={styles.featureItem}>
                      <FontAwesomeIcon icon={faTruck} />
                      <span>{item.deliveryFee ? `Rs. ${item.deliveryFee} Delivery` : 'Free Delivery'}</span>
                    </div>
                    <div className={styles.featureItem}>
                      <FontAwesomeIcon icon={faClock} />
                      <span>{item.productionTime || 7} Days Production</span>
                    </div>
                    {item.vendorId && (
                      <div className={styles.featureItem}>
                        <FontAwesomeIcon icon={faShieldAlt} />
                        <span className={styles.storeLabel}>Visit Our Store: </span>
                        <Link 
                          to={`/wedding/store/${(typeof item.vendorId === 'object') ? (item.vendorId._id || item.vendorId) : item.vendorId}`} 
                          className={styles.storeLink}
                        >
                          {vendorInfo ? (vendorInfo.shopName || `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim()) : 'Store'}
                        </Link>
                      </div>
                    )}
                  </div>

                  {/* Customization Options */}
                  <div className={styles.customizationSection}>
                    <h3 className={styles.sectionTitle}>Customize Your Product</h3>
                    
                    {/* Colors */}
                    {item.availableColors && item.availableColors.length > 0 && (
                      <div className={styles.optionGroup}>
                        <label className={styles.optionLabel}>
                          <FontAwesomeIcon icon={faPalette} />
                          Color Selection
                        </label>
                        <div className={styles.colorOptions}>
                          {item.availableColors.map((color, index) => (
                            <div
                              key={index}
                              className={`${styles.colorOption} ${selectedColor === color ? styles.selectedColor : ''}`}
                              onClick={() => setSelectedColor(color)}
                            >
                              <div 
                                className={styles.colorSwatch}
                                style={{ backgroundColor: color }}
                              >
                                {selectedColor === color && <FontAwesomeIcon icon={faCheck} />}
                              </div>
                              <span className={styles.colorName}>{color}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Sizes */}
                    {item.availableSizes && item.availableSizes.length > 0 && (
                      <div className={styles.optionGroup}>
                        <label className={styles.optionLabel}>
                          <FontAwesomeIcon icon={faRuler} />
                          Size Selection
                        </label>
                        <div className={styles.sizeOptions}>
                          {item.availableSizes.map((size, index) => (
                            <button
                              key={index}
                              className={`${styles.sizeOption} ${selectedSize === size ? styles.selectedSize : ''}`}
                              onClick={() => setSelectedSize(size)}
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Additional Customizations */}
                    {item.customizationOptions && item.customizationOptions.length > 0 && (
                      <div className={styles.additionalCustomizations}>
                        {item.customizationOptions.map((option, index) => (
                          <div key={index} className={styles.customField}>
                            <label className={styles.fieldLabel}>
                              {option.label}
                              {option.required && <span className={styles.required}>*</span>}
                            </label>
                            {option.type === 'text' && (
                              <input
                                type="text"
                                className={styles.customInput}
                                placeholder={option.placeholder}
                                data-field-label={option.label}
                                onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                              />
                            )}
                            {option.type === 'number' && (
                              <input
                                type="number"
                                className={styles.customInput}
                                placeholder={option.placeholder}
                                data-field-label={option.label}
                                onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                              />
                            )}
                            {option.type === 'date' && (
                              <input
                                type="date"
                                className={styles.customInput}
                                data-field-label={option.label}
                                onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                              />
                            )}
                            {(option.type === 'image' || option.type === 'file') && (
                              <div className={styles.imageUploadContainer} data-field-label={option.label}>
                                <div className={styles.uploadArea}>
                                  <input
                                    type="file"
                                    id={`file-${index}`}
                                    className={styles.fileInput}
                                    accept="image/*"
                                    onChange={(e) => {
                                      const file = e.target.files[0];
                                      if (file) {
                                        handleCustomizationChange(option.label, file);
                                        // Show preview
                                        const reader = new FileReader();
                                        reader.onload = (ev) => {
                                          setImagePreviews((prev) => ({
                                            ...prev,
                                            [option.label]: ev.target.result
                                          }));
                                        };
                                        reader.readAsDataURL(file);
                                      }
                                    }}
                                  />
                                  <label htmlFor={`file-${index}`} className={styles.uploadLabel}>
                                    {imagePreviews && imagePreviews[option.label] ? (
                                      <div className={styles.previewContainer}>
                                        <img
                                          src={imagePreviews[option.label]}
                                          alt="Preview"
                                          className={styles.previewImage}
                                        />
                                        <button
                                          type="button"
                                          className={styles.deleteImageBtn}
                                          onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            // Remove image from state
                                            setCustomizationData(prev => {
                                              const updated = { ...prev };
                                              delete updated[option.label];
                                              return updated;
                                            });
                                            // Remove preview
                                            setImagePreviews(prev => {
                                              const updated = { ...prev };
                                              delete updated[option.label];
                                              return updated;
                                            });
                                            // Reset file input
                                            const fileInput = document.getElementById(`file-${index}`);
                                            if (fileInput) fileInput.value = '';
                                          }}
                                        >
                                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <polyline points="3 6 5 6 21 6"></polyline>
                                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                            <line x1="10" y1="11" x2="10" y2="17"></line>
                                            <line x1="14" y1="11" x2="14" y2="17"></line>
                                          </svg>
                                        </button>
                                        <div className={styles.changeImageText}>Click to change image</div>
                                      </div>
                                    ) : (
                                      <div className={styles.uploadPlaceholder}>
                                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                          <polyline points="17 8 12 3 7 8"></polyline>
                                          <line x1="12" y1="3" x2="12" y2="15"></line>
                                        </svg>
                                        <p className={styles.uploadText}>Click to upload image</p>
                                        <p className={styles.uploadHint}>PNG, JPG, WEBP up to 10MB</p>
                                      </div>
                                    )}
                                  </label>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quantity and Actions */}
                  <div className={styles.actionSection}>
                    <div className={styles.quantitySelector}>
                      <label>Quantity:</label>
                      <div className={styles.quantityControls}>
                        <button
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          disabled={quantity <= 1}
                        >
                          -
                        </button>
                        <span>{quantity}</span>
                        <button
                          onClick={() => setQuantity(Math.min(item.stock || 999, quantity + 1))}
                          disabled={quantity >= (item.stock || 999)}
                        >
                          +
                        </button>
                      </div>
                      <div className={styles.stockStatus}>
                        {item.stock > 10 ? 'In Stock' : item.stock > 0 ? `Only ${item.stock} left` : 'Out of Stock'}
                      </div>
                    </div>

                    <div className={styles.actionButtons}>
                      <button 
                        className={styles.addToCartBtn}
                        onClick={handleAddToCart}
                        disabled={!item.stock || item.stock <= 0}
                      >
                        <FontAwesomeIcon icon={faShoppingCart} />
                        Add to Cart
                      </button>
                      <button 
                        className={styles.wishlistBtn}
                        onClick={toggleWishlist}
                      >
                        <FontAwesomeIcon icon={faHeart} />
                        {isInWishlist ? 'In Wishlist' : 'Add to Wishlist'}
                      </button>
                    </div>  
                  </div>
                </div>
              </Col>
            </Row>
          </div>

          {/* Product Description and Details Tabs */}
          <div className={styles.detailsTabs}>
            <div className={styles.tabHeaders}>
              <button 
                className={`${styles.tabHeader} ${activeTab === 'description' ? styles.activeTab : ''}`}
                onClick={() => setActiveTab('description')}
              >
                Description
              </button>
              <button 
                className={`${styles.tabHeader} ${activeTab === 'specifications' ? styles.activeTab : ''}`}
                onClick={() => setActiveTab('specifications')}
              >
                Specifications
              </button>
            </div>

            <div className={styles.tabContent}>
              {activeTab === 'description' && (
                <div className={styles.tabPanel}>
                  <h3>Product Description</h3>
                  <p className={styles.descriptionText}>{item.description}</p>
                  
                  {item.customizationInstructions && (
                    <div className={styles.customInstructions}>
                      <h4>Customization Instructions</h4>
                      <p>{item.customizationInstructions}</p>
                    </div>
                  )}

                  <div className={styles.keyFeatures}>
                    <h4>Key Features</h4>
                    <ul>
                      <li>Premium quality materials</li>
                      <li>Fully customizable design</li>
                      <li>Professional craftsmanship</li>
                      <li>Quick production time</li>
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'specifications' && (
                <div className={styles.tabPanel}>
                  <h3>Product Specifications</h3>
                  <div className={styles.specsGrid}>
                    <div className={styles.specItem}>
                      <span className={styles.specLabel}>Category</span>
                      <span className={styles.specValue}>{item.category}</span>
                    </div>
                    <div className={styles.specItem}>
                      <span className={styles.specLabel}>Production Time</span>
                      <span className={styles.specValue}>{item.productionTime || 7} days</span>
                    </div>
                    <div className={styles.specItem}>
                      <span className={styles.specLabel}>Minimum Order</span>
                      <span className={styles.specValue}>{item.minOrderQuantity || 1} piece(s)</span>
                    </div>
                    <div className={styles.specItem}>
                      <span className={styles.specLabel}>Location</span>
                      <span className={styles.specValue}>{item.location || 'Not specified'}</span>
                    </div>
                    {item.measurements && (
                      <div className={styles.specItem}>
                        <span className={styles.specLabel}>Measurements</span>
                        <span className={styles.specValue}>{item.measurements}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </Container>
      </div>

      {/* Related Products Section */}
      {relatedProducts && relatedProducts.length > 0 && (
        <div className="container" style={{ paddingTop: 30, paddingBottom: 30 }}>
          <div className={styles.apptHeader}>
            <h2 className={styles.apptSectionTitle}>More In {item?.category}</h2>
          </div>
          <div className={prodStyle.productsGrid}>
            {relatedProducts.map((product) => (
              <div key={product._id} className={`${prodStyle.productCard} ${prodStyle.hoverEffect}`}>
                <button
                  type="button"
                  className={`${prodStyle.wishlistBtn} ${relatedWishlistStatus[product._id] ? prodStyle.activeWishlist : ''}`}
                  onClick={() => toggleRelatedProductWishlist(product._id)}
                  title={relatedWishlistStatus[product._id] ? 'Remove from wishlist' : 'Add to wishlist'}
                >
                  {relatedWishlistStatus[product._id] ? <FaHeart /> : <FiHeart />}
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
                      onClick={() => navigate(`/customize-details/${product._id}`)}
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
                      onClick={() => navigate(`/customize-details/${product._id}`)}
                    >
                      <FiShoppingCart style={{ marginRight: 6 }} /> Customize Now
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

        <PopUpAddToCustomizeCart
        isOpen={showCartPopup}
        onClose={() => setShowCartPopup(false)}
        product={item}
        quantity={quantity}
          onViewCustomizeCart={() => {
            window.dispatchEvent(new Event('customize:open'));
          setShowCartPopup(false);
        }}
        onCheckout={() => {
          setShowCartPopup(false);
          navigate('/checkout');
        }}
        onContinueShopping={() => setShowCartPopup(false)}
        getImageUrl={getImageUrl}
      />

      {/* Sidebars */}
  <CartSidebar />
  <AppointmentsSidebar />
  <RentalSidebar />
  <CustomizeSidebar />

      <Footer />
      <ViewRating 
        isOpen={isRatingOpen} 
        onClose={() => {
          setIsRatingOpen(false);
          // Refresh rating summary after modal closes
          if (item && item._id) {
            axios.get(`http://localhost:5000/api/ratings/product/customize/${item._id}/summary`)
              .then(res => {
                console.log('Refreshed Customization Rating Summary:', res.data);
                setRatingSummary(res.data || { avgStars: 0, count: 0 });
              })
              .catch(err => console.warn('Failed to refresh rating summary:', err));
          }
        }} 
        product={item}
        itemType="customize"
      />
    </>
  );
};

export default ViewCustomizeDetails;
      