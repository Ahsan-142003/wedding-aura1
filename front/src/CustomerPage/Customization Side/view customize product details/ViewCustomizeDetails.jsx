
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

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
  faUndo
} from '@fortawesome/free-solid-svg-icons';
import { Button, Container, Row, Col } from 'react-bootstrap';
import styles from './ViewCustomizeDetails.module.css';
import { Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import PopUpAddToCart from '../../WeddingSide/pop up add  to cart/PopUpAddToCart';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../customize sidebar/CustomizeSidebar';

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
  // Image preview state for uploaded images
  const [imagePreviews, setImagePreviews] = useState({});

  // Ensure customizationOptions is always defined, after item is available
  const customizationOptions = item?.customizationOptions || [];
  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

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

  const handleAddToCart = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }
      
      // Create FormData to send file and other data
      const formData = new FormData();
      formData.append('customizeId', item._id);
      formData.append('quantity', quantity);
      formData.append('selectedColor', selectedColor);
      formData.append('selectedSize', selectedSize);
      
      // Prepare customization details (excluding userImage file)
      const customizationDetailsObj = {};
      Object.keys(customizationData).forEach(key => {
        if (key !== 'userImage') {
          customizationDetailsObj[key] = customizationData[key];
        }
      });
      formData.append('customizationDetails', JSON.stringify(customizationDetailsObj));
      
      // Append userImage file if exists
      if (customizationData.userImage instanceof File) {
        formData.append('userImage', customizationData.userImage);
      }
      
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
  const discountedPrice = Math.round(originalPrice * 0.95);

  // Check if vendor allows image uploads in customization options
  const hasImageOption = customizationOptions.some(opt => opt.type === 'image' || opt.type === 'file');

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
                  <div className={styles.ratingSection}>
                    <div className={styles.stars}>
                      {[1,2,3,4,5].map((star) => (
                        <FontAwesomeIcon 
                          key={star}
                          icon={faStar} 
                          className={star <= 4 ? styles.filledStar : styles.emptyStar}
                        />
                      ))}
                    </div>
                    <span className={styles.ratingText}>4.2/5 (128 reviews)</span>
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
                                onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                              />
                            )}
                            {option.type === 'number' && (
                              <input
                                type="number"
                                className={styles.customInput}
                                placeholder={option.placeholder}
                                onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                              />
                            )}
                            {option.type === 'date' && (
                              <input
                                type="date"
                                className={styles.customInput}
                                onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                              />
                            )}
                            {option.type === 'image' && (
                              <div>
                                <input
                                  type="file"
                                  className={styles.customInput}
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
                                {imagePreviews && imagePreviews[option.label] && (
                                  <img
                                    src={imagePreviews[option.label]}
                                    alt="Preview"
                                    style={{ maxWidth: '120px', marginTop: '8px', borderRadius: '8px', border: '1px solid #ccc' }}
                                  />
                                )}
                              </div>
                            )}

                            {/* Show user image upload option only if vendor allows image uploads AND this is the last option */}
                            {hasImageOption && index === customizationOptions.length - 1 && (
                              <div style={{ marginTop: '18px' }}>
                                <label style={{ fontWeight: 500 }}>Upload your image (if allowed by vendor):</label>
                                <input
                                  type="file"
                                  className={styles.customInput}
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files[0];
                                    if (file) {
                                      handleCustomizationChange('userImage', file);
                                      const reader = new FileReader();
                                      reader.onload = (ev) => {
                                        setImagePreviews((prev) => ({
                                          ...prev,
                                          userImage: ev.target.result
                                        }));
                                      };
                                      reader.readAsDataURL(file);
                                    }
                                  }}
                                />
                                {imagePreviews && imagePreviews.userImage && (
                                  <img
                                    src={imagePreviews.userImage}
                                    alt="Your Upload Preview"
                                    style={{ maxWidth: '120px', marginTop: '8px', borderRadius: '8px', border: '1px solid #ccc' }}
                                  />
                                )}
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

      <PopUpAddToCart
        isOpen={showCartPopup}
        onClose={() => setShowCartPopup(false)}
        product={item}
        itemType="Customization"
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
        getImageUrl={getImageUrl}
      />

      {/* Sidebars */}
  <CartSidebar />
  <AppointmentsSidebar />
  <RentalSidebar />
  <CustomizeSidebar />

      <Footer />
    </>
  );
};

export default ViewCustomizeDetails;