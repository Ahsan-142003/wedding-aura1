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
  faMapMarkerAlt,
  faBox,
  faStar,
  faStarHalfAlt
} from '@fortawesome/free-solid-svg-icons';
import { Button } from 'react-bootstrap';
import styles from './ViewCustomizeDetails.module.css';
import { Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import PopUpAddToCart from '../../WeddingSide/pop up add  to cart/PopUpAddToCart';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';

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

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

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
      await axios.post(
        'http://localhost:5000/api/cart/add',
        { 
          productId: item._id, 
          quantity,
          customization: {
            ...customizationData,
            selectedColor,
            selectedSize
          }
        },
        { headers: { Authorization: `Bearer ${token}` } }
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
        <div className={styles.professionalLoading}>
          <div className={styles.loadingSpinner}></div>
          Loading customization details...
        </div>
        <Footer />
      </>
    );
  }

  if (error || !item) {
    return (
      <>
        <Navbar />
        <div className={styles.professionalError}>
          <div className={styles.errorIcon}>⚠️</div>
          {error || 'Item not found'}
          <Button 
            className={styles.retryButton} 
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

  return (
    <>
      <Navbar />
      <div className={styles.professionalContainer}>
        <div className={styles.professionalBackWrapper}>
          <Button variant="light" className={styles.professionalBackBtn} onClick={() => navigate(-1)}>
            <FontAwesomeIcon icon={faArrowLeft} /> Back to Customizations
          </Button>
        </div>

        <div className={styles.professionalDetailGrid}>
          {/* Left Side - Images */}
          <div className={styles.professionalImageSection}>
            <div className={styles.professionalMainImageWrapper}>
              <img src={selectedImage} alt={item.name} className={styles.professionalMainImage} />
              <button 
                className={`${styles.professionalWishlistBtn} ${isInWishlist ? styles.professionalActiveWishlist : ''}`}
                onClick={toggleWishlist}
              >
                <FontAwesomeIcon icon={faHeart} />
              </button>
            </div>
            {allImages.length > 1 && (
              <div className={styles.professionalThumbnailWrapper}>
                {allImages.map((img, index) => (
                  <img
                    key={index}
                    src={img}
                    alt={`${item.name} ${index + 1}`}
                    className={`${styles.professionalThumbnail} ${selectedImage === img ? styles.professionalActiveThumbnail : ''}`}
                    onClick={() => setSelectedImage(img)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right Side - Details */}
          <div className={styles.professionalDetailsSection}>
            <div className={styles.professionalProductHeader}>
              <h1 className={styles.professionalProductTitle}>{item.name}</h1>
              <div className={styles.professionalCategoryBadge}>{item.category}</div>
            </div>

            <div className={styles.professionalRatingRow}>
              <div className={styles.professionalStars}>
                <FontAwesomeIcon icon={faStar} className={styles.professionalFilledStar} />
                <FontAwesomeIcon icon={faStar} className={styles.professionalFilledStar} />
                <FontAwesomeIcon icon={faStar} className={styles.professionalFilledStar} />
                <FontAwesomeIcon icon={faStar} className={styles.professionalFilledStar} />
                <FontAwesomeIcon icon={faStarHalfAlt} className={styles.professionalHalfStar} />
              </div>
              <span className={styles.professionalReviewCount}>(120 reviews)</span>
            </div>

            <div className={styles.professionalPriceSection}>
              <span className={styles.professionalCurrentPrice}>Rs. {discountedPrice}</span>
              {originalPrice > discountedPrice && (
                <span className={styles.professionalOriginalPrice}>Rs. {originalPrice}</span>
              )}
              <span className={styles.professionalDiscount}>5% OFF</span>
            </div>

            <div className={styles.professionalInfoGrid}>
              <div className={styles.professionalInfoItem}>
                <FontAwesomeIcon icon={faMapMarkerAlt} className={styles.professionalInfoIcon} />
                <div>
                  <span className={styles.professionalInfoLabel}>Location</span>
                  <span className={styles.professionalInfoValue}>{item.location || 'Not specified'}</span>
                </div>
              </div>
              <div className={styles.professionalInfoItem}>
                <FontAwesomeIcon icon={faClock} className={styles.professionalInfoIcon} />
                <div>
                  <span className={styles.professionalInfoLabel}>Production Time</span>
                  <span className={styles.professionalInfoValue}>{item.productionTime || 7} days</span>
                </div>
              </div>
              <div className={styles.professionalInfoItem}>
                <FontAwesomeIcon icon={faBox} className={styles.professionalInfoIcon} />
                <div>
                  <span className={styles.professionalInfoLabel}>Min Order</span>
                  <span className={styles.professionalInfoValue}>{item.minOrderQuantity || 1} piece(s)</span>
                </div>
              </div>
              <div className={styles.professionalInfoItem}>
                <FontAwesomeIcon icon={faTruck} className={styles.professionalInfoIcon} />
                <div>
                  <span className={styles.professionalInfoLabel}>Delivery Fee</span>
                  <span className={styles.professionalInfoValue}>
                    {item.deliveryFee ? `Rs. ${item.deliveryFee}` : 'Free'}
                  </span>
                </div>
              </div>
            </div>

            {item.gender && (
              <div className={styles.professionalGenderBadge}>
                <span>For: {item.gender}</span>
              </div>
            )}

            {/* Available Colors */}
            {item.availableColors && item.availableColors.length > 0 && (
              <div className={styles.professionalOptionGroup}>
                <label className={styles.professionalOptionLabel}>
                  <FontAwesomeIcon icon={faPalette} /> Available Colors
                </label>
                <div className={styles.professionalColorOptions}>
                  {item.availableColors.map((color, index) => (
                    <button
                      key={index}
                      className={`${styles.professionalColorSwatch} ${selectedColor === color ? styles.professionalSelectedColor : ''}`}
                      style={{ backgroundColor: color }}
                      onClick={() => setSelectedColor(color)}
                      title={color}
                    >
                      {selectedColor === color && <FontAwesomeIcon icon={faCheck} className={styles.professionalCheckIcon} />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Available Sizes */}
            {item.availableSizes && item.availableSizes.length > 0 && (
              <div className={styles.professionalOptionGroup}>
                <label className={styles.professionalOptionLabel}>
                  <FontAwesomeIcon icon={faRuler} /> Available Sizes
                </label>
                <div className={styles.professionalSizeOptions}>
                  {item.availableSizes.map((size, index) => (
                    <button
                      key={index}
                      className={`${styles.professionalSizeButton} ${selectedSize === size ? styles.professionalSelectedSize : ''}`}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                {item.customSize && (
                  <p className={styles.professionalCustomSizeNote}>
                    <em>Custom sizes available: {item.customSize}</em>
                  </p>
                )}
              </div>
            )}

            {/* Customization Options */}
            {item.customizationOptions && item.customizationOptions.length > 0 && (
              <div className={styles.professionalCustomizationSection}>
                <h3 className={styles.professionalSectionTitle}>Customize Your Product</h3>
                <div className={styles.professionalCustomizationFields}>
                  {item.customizationOptions.map((option, index) => (
                    <div key={index} className={styles.professionalCustomizationField}>
                      <label className={styles.professionalFieldLabel}>
                        {option.label}
                        {option.required && <span className={styles.professionalRequired}>*</span>}
                      </label>
                      {option.type === 'text' && (
                        <input
                          type="text"
                          className={styles.professionalCustomInput}
                          placeholder={option.placeholder}
                          maxLength={option.maxLength}
                          onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                          required={option.required}
                        />
                      )}
                      {option.type === 'number' && (
                        <input
                          type="number"
                          className={styles.professionalCustomInput}
                          placeholder={option.placeholder}
                          onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                          required={option.required}
                        />
                      )}
                      {option.type === 'date' && (
                        <input
                          type="date"
                          className={styles.professionalCustomInput}
                          onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                          required={option.required}
                        />
                      )}
                      {option.type === 'file' && (
                        <input
                          type="file"
                          className={styles.professionalCustomFileInput}
                          onChange={(e) => handleCustomizationChange(option.label, e.target.files[0])}
                          required={option.required}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Selector */}
            <div className={styles.professionalQuantitySection}>
              <label className={styles.professionalQuantityLabel}>Quantity</label>
              <div className={styles.professionalQuantitySelector}>
                <button
                  className={styles.professionalQuantityBtn}
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  −
                </button>
                <span className={styles.professionalQuantityDisplay}>{quantity}</span>
                <button
                  className={styles.professionalQuantityBtn}
                  onClick={() => setQuantity(Math.min(item.stock || 999, quantity + 1))}
                  disabled={quantity >= (item.stock || 999)}
                >
                  +
                </button>
              </div>
              <span className={styles.professionalStockInfo}>
                {item.stock > 0 ? `${item.stock} available` : 'Limited stock'}
              </span>
            </div>

            {/* Action Buttons */}
            <div className={styles.professionalActionButtons}>
              <Button className={styles.professionalAddToCartBtn} onClick={handleAddToCart}>
                <FontAwesomeIcon icon={faShoppingCart} /> Add to Cart
              </Button>
              <Button className={styles.professionalWishlistActionBtn} variant="outline" onClick={toggleWishlist}>
                <FontAwesomeIcon icon={faHeart} /> {isInWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
              </Button>
            </div>

            {/* Customization Instructions */}
            {item.customizationInstructions && (
              <div className={styles.professionalInstructionsBox}>
                <h4 className={styles.professionalInstructionsTitle}>Customization Instructions</h4>
                <p className={styles.professionalInstructionsText}>{item.customizationInstructions}</p>
              </div>
            )}
          </div>
        </div>

        {/* Description Section */}
        <div className={styles.professionalDescriptionSection}>
          <h2 className={styles.professionalDescriptionTitle}>Product Description</h2>
          <p className={styles.professionalDescriptionText}>{item.description}</p>
          
          {item.measurements && (
            <div className={styles.professionalMeasurementsBox}>
              <h3 className={styles.professionalMeasurementsTitle}>
                <FontAwesomeIcon icon={faRuler} /> Measurements & Specifications
              </h3>
              <p className={styles.professionalMeasurementsText}>{item.measurements}</p>
            </div>
          )}
        </div>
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

      <Footer />
    </>
  );
};

export default ViewCustomizeDetails;