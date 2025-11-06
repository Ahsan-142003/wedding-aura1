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
  faBox
} from '@fortawesome/free-solid-svg-icons';
import { Button } from 'react-bootstrap';
import styles from './ViewCustomizeDetails.module.css';
import Navbar from '../../MainPage/Navbar';
import Footer from '../../MainPage/Footer';
import PopUpAddToCart from '../../WeddingSide/pop up add  to cart/PopUpAddToCart';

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
        <div className={styles.loading}>Loading customization details...</div>
        <Footer />
      </>
    );
  }

  if (error || !item) {
    return (
      <>
        <Navbar />
        <div className={styles.error}>{error || 'Item not found'}</div>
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
      <div className={styles.container}>
        <div className={styles.backButtonWrapper}>
          <Button variant="outline-secondary" className={styles.backButton} onClick={() => navigate(-1)}>
            <FontAwesomeIcon icon={faArrowLeft} /> Back to Customizations
          </Button>
        </div>

        <div className={styles.productDetailGrid}>
          {/* Left Side - Images */}
          <div className={styles.imageSection}>
            <div className={styles.mainImageWrapper}>
              <img src={selectedImage} alt={item.name} className={styles.mainImage} />
              <button 
                className={`${styles.wishlistBtn} ${isInWishlist ? styles.activeWishlist : ''}`}
                onClick={toggleWishlist}
              >
                <FontAwesomeIcon icon={faHeart} />
              </button>
            </div>
            {allImages.length > 1 && (
              <div className={styles.thumbnailWrapper}>
                {allImages.map((img, index) => (
                  <img
                    key={index}
                    src={img}
                    alt={`${item.name} ${index + 1}`}
                    className={`${styles.thumbnail} ${selectedImage === img ? styles.activeThumbnail : ''}`}
                    onClick={() => setSelectedImage(img)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right Side - Details */}
          <div className={styles.detailsSection}>
            <div className={styles.productHeader}>
              <h1 className={styles.productTitle}>{item.name}</h1>
              <div className={styles.categoryBadge}>{item.category}</div>
            </div>

            <div className={styles.ratingRow}>
              <div className={styles.stars}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className={i < 4 ? styles.filledStar : styles.emptyStar}>★</span>
                ))}
              </div>
              <span className={styles.reviewCount}>(120 reviews)</span>
            </div>

            <div className={styles.priceSection}>
              <span className={styles.currentPrice}>Rs. {discountedPrice}</span>
              {originalPrice > discountedPrice && (
                <span className={styles.originalPrice}>Rs. {originalPrice}</span>
              )}
              <span className={styles.discount}>5% OFF</span>
            </div>

            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <FontAwesomeIcon icon={faMapMarkerAlt} className={styles.infoIcon} />
                <div>
                  <span className={styles.infoLabel}>Location</span>
                  <span className={styles.infoValue}>{item.location || 'Not specified'}</span>
                </div>
              </div>
              <div className={styles.infoItem}>
                <FontAwesomeIcon icon={faClock} className={styles.infoIcon} />
                <div>
                  <span className={styles.infoLabel}>Production Time</span>
                  <span className={styles.infoValue}>{item.productionTime || 7} days</span>
                </div>
              </div>
              <div className={styles.infoItem}>
                <FontAwesomeIcon icon={faBox} className={styles.infoIcon} />
                <div>
                  <span className={styles.infoLabel}>Min Order</span>
                  <span className={styles.infoValue}>{item.minOrderQuantity || 1} piece(s)</span>
                </div>
              </div>
              <div className={styles.infoItem}>
                <FontAwesomeIcon icon={faTruck} className={styles.infoIcon} />
                <div>
                  <span className={styles.infoLabel}>Delivery Fee</span>
                  <span className={styles.infoValue}>
                    {item.deliveryFee ? `Rs. ${item.deliveryFee}` : 'Free'}
                  </span>
                </div>
              </div>
            </div>

            {item.gender && (
              <div className={styles.genderBadge}>
                <span>For: {item.gender}</span>
              </div>
            )}

            {/* Available Colors */}
            {item.availableColors && item.availableColors.length > 0 && (
              <div className={styles.optionGroup}>
                <label className={styles.optionLabel}>
                  <FontAwesomeIcon icon={faPalette} /> Available Colors:
                </label>
                <div className={styles.colorOptions}>
                  {item.availableColors.map((color, index) => (
                    <button
                      key={index}
                      className={`${styles.colorSwatch} ${selectedColor === color ? styles.selectedColor : ''}`}
                      style={{ backgroundColor: color }}
                      onClick={() => setSelectedColor(color)}
                      title={color}
                    >
                      {selectedColor === color && <FontAwesomeIcon icon={faCheck} className={styles.checkIcon} />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Available Sizes */}
            {item.availableSizes && item.availableSizes.length > 0 && (
              <div className={styles.optionGroup}>
                <label className={styles.optionLabel}>
                  <FontAwesomeIcon icon={faRuler} /> Available Sizes:
                </label>
                <div className={styles.sizeOptions}>
                  {item.availableSizes.map((size, index) => (
                    <button
                      key={index}
                      className={`${styles.sizeButton} ${selectedSize === size ? styles.selectedSize : ''}`}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                {item.customSize && (
                  <p className={styles.customSizeNote}>
                    <em>Custom sizes available: {item.customSize}</em>
                  </p>
                )}
              </div>
            )}

            {/* Customization Options */}
            {item.customizationOptions && item.customizationOptions.length > 0 && (
              <div className={styles.customizationSection}>
                <h3 className={styles.sectionTitle}>Customize Your Product</h3>
                {item.customizationOptions.map((option, index) => (
                  <div key={index} className={styles.customizationField}>
                    <label className={styles.fieldLabel}>
                      {option.label}
                      {option.required && <span className={styles.required}>*</span>}
                    </label>
                    {option.type === 'text' && (
                      <input
                        type="text"
                        className={styles.customInput}
                        placeholder={option.placeholder}
                        maxLength={option.maxLength}
                        onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                        required={option.required}
                      />
                    )}
                    {option.type === 'number' && (
                      <input
                        type="number"
                        className={styles.customInput}
                        placeholder={option.placeholder}
                        onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                        required={option.required}
                      />
                    )}
                    {option.type === 'date' && (
                      <input
                        type="date"
                        className={styles.customInput}
                        onChange={(e) => handleCustomizationChange(option.label, e.target.value)}
                        required={option.required}
                      />
                    )}
                    {option.type === 'file' && (
                      <input
                        type="file"
                        className={styles.customFileInput}
                        onChange={(e) => handleCustomizationChange(option.label, e.target.files[0])}
                        required={option.required}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Quantity Selector */}
            <div className={styles.quantitySection}>
              <label className={styles.quantityLabel}>Quantity:</label>
              <div className={styles.quantitySelector}>
                <button
                  className={styles.quantityBtn}
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  −
                </button>
                <span className={styles.quantityDisplay}>{quantity}</span>
                <button
                  className={styles.quantityBtn}
                  onClick={() => setQuantity(Math.min(item.stock || 999, quantity + 1))}
                  disabled={quantity >= (item.stock || 999)}
                >
                  +
                </button>
              </div>
              <span className={styles.stockInfo}>
                {item.stock > 0 ? `${item.stock} available` : 'Limited stock'}
              </span>
            </div>

            {/* Action Buttons */}
            <div className={styles.actionButtons}>
              <Button className={styles.addToCartBtn} onClick={handleAddToCart}>
                <FontAwesomeIcon icon={faShoppingCart} /> Add to Cart
              </Button>
              <Button className={styles.wishlistActionBtn} variant="outline-danger" onClick={toggleWishlist}>
                <FontAwesomeIcon icon={faHeart} /> {isInWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
              </Button>
            </div>

            {/* Customization Instructions */}
            {item.customizationInstructions && (
              <div className={styles.instructionsBox}>
                <h4 className={styles.instructionsTitle}>Customization Instructions</h4>
                <p className={styles.instructionsText}>{item.customizationInstructions}</p>
              </div>
            )}
          </div>
        </div>

        {/* Description Section */}
        <div className={styles.descriptionSection}>
          <h2 className={styles.descriptionTitle}>Product Description</h2>
          <p className={styles.descriptionText}>{item.description}</p>
          
          {item.measurements && (
            <div className={styles.measurementsBox}>
              <h3 className={styles.measurementsTitle}>
                <FontAwesomeIcon icon={faRuler} /> Measurements & Specifications
              </h3>
              <p className={styles.measurementsText}>{item.measurements}</p>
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

      <Footer />
    </>
  );
};

export default ViewCustomizeDetails;
