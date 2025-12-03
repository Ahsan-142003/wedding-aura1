import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Carousel } from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import { 
  FaArrowLeft, 
  FaEdit, 
  FaMapMarkerAlt, 
  FaInfoCircle, 
  FaTags, 
  FaRuler,
  FaPalette,
  FaClock,
  FaShoppingCart,
  FaBox,
  FaTruck,
  FaTextHeight,
  FaList,
  FaUserTag
} from 'react-icons/fa';
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';
import styles from './ViewCustomize.module.css';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const ViewCustomize = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Standardized theme management
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return localStorage.getItem('vendorDarkMode') === 'true';
    } catch (e) {
      return false;
    }
  });

  // Theme toggle handler
  const handleThemeToggle = () => {
    setIsDarkMode(prevMode => {
      const newMode = !prevMode;
      try {
        localStorage.setItem('vendorDarkMode', newMode.toString());
        if (newMode) {
          document.body.classList.add('vendorDarkMode');
        } else {
          document.body.classList.remove('vendorDarkMode');
        }
      } catch (error) {
        console.error('Failed to toggle theme:', error);
      }
      return newMode;
    });
  };

  useEffect(() => {
    // Apply theme on component mount
    try {
      const saved = localStorage.getItem('vendorDarkMode') === 'true';
      if (saved) {
        document.body.classList.add('vendorDarkMode');
      } else {
        document.body.classList.remove('vendorDarkMode');
      }
    } catch (error) {
      console.error('Failed to apply theme:', error);
    }

    const fetchItem = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/customize/${id}`);
        setItem(res.data);
      } catch (err) {
        setError('Failed to fetch customization data.');
        console.error('Error fetching customization:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [id]);

  if (loading) return <div className={styles.loading}>Loading details...</div>;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!item) return <div className={styles.notFound}>No customization found.</div>;

  const images = [];
  if (item.image) images.push({ src: getImageUrl(item.image), label: 'Cover Image' });
  if (item.gallery?.length > 0) {
    item.gallery.forEach((img, idx) => images.push({ src: getImageUrl(img), label: `Gallery Image ${idx + 1}` }));
  }

  // Default values for new fields
  const customizationOptions = item.customizationOptions || [];
  const availableColors = item.availableColors || [];
  const availableSizes = item.availableSizes || [];
  const productionTime = item.productionTime || 7;
  const minOrderQuantity = item.minOrderQuantity || 1;
  const deliveryFee = item.deliveryFee || 0;

  return (
    <div className={`${styles.container} ${isDarkMode ? 'vendorDarkMode' : ''}`}>
      <div className={styles.sidebarWrapper}><Sidebar isDarkMode={isDarkMode} /></div>
      
      <div className={styles.mainContent}>
        <TopLayout 
          title="View Customization"
          subtitle="Review customizable product details"
          isDarkMode={isDarkMode}
          onThemeToggle={handleThemeToggle}
        />
        {/* Header Section */}
        <div className={styles.header}>
          <button className={styles.backButton} onClick={() => navigate('/wedding/customize')}>
            <FaArrowLeft /> Back to Customizations
          </button>
          <div className={styles.titleSection}>
            <h1 className={styles.serviceTitle}>{item.name}</h1>
            <button 
              className={styles.editButton} 
              onClick={() => navigate(`/edit-customize/${item._id}`)}
            >
              <FaEdit /> Edit Customization
            </button>
          </div>
          <div className={styles.categoryBadge}>
            <FaTags className={styles.badgeIcon} />
            {item.category}
          </div>
        </div>

        <div className={styles.contentWrapper}>
          {/* Left Column - Images */}
          <div className={styles.leftColumn}>
            <div className={styles.imageSection}>
              {images.length > 0 ? (
                <>
                  <Carousel
                    selectedItem={selectedIndex}
                    onChange={(index) => setSelectedIndex(index)}
                    showThumbs={false}
                    infiniteLoop
                    useKeyboardArrows
                    autoPlay
                    dynamicHeight
                    emulateTouch
                    showStatus={false}
                    className={styles.carousel}
                  >
                    {images.map((img, idx) => (
                      <div key={idx} className={styles.carouselItem}>
                        <img src={img.src} alt={`${item.name} ${img.label}`} className={styles.carouselImage} />
                      </div>
                    ))}
                  </Carousel>

                  {images.length > 1 && (
                    <div className={styles.thumbnailStrip}>
                      {images.map((img, idx) => (
                        <div 
                          key={idx} 
                          className={`${styles.thumbnailItem} ${idx === selectedIndex ? styles.active : ''}`} 
                          onClick={() => setSelectedIndex(idx)} 
                          title={img.label}
                        >
                          <img src={img.src} alt={img.label} className={styles.thumbnailImage} />
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className={styles.noImages}>
                  <div className={styles.noImagesIcon}>📷</div>
                  <p>No images uploaded</p>
                </div>
              )}
            </div>

            {/* Customization Instructions */}
            {item.customizationInstructions && (
              <div className={styles.instructionsCard}>
                <h3 className={styles.instructionsTitle}>
                  <FaInfoCircle className={styles.sectionIcon} />
                  Customization Instructions
                </h3>
                <p className={styles.instructionsText}>{item.customizationInstructions}</p>
              </div>
            )}
          </div>

          {/* Right Column - Details */}
          <div className={styles.rightColumn}>
            {/* Pricing & Basic Info Card */}
            <div className={styles.detailCard}>
              <h2 className={styles.sectionTitle}>
                <FaInfoCircle className={styles.sectionIcon} />
                Product Information
              </h2>
              
              <div className={styles.infoGrid}>
                <div className={styles.infoItem}>
                  <div className={styles.infoLabel}>
                    <FaShoppingCart className={styles.infoIcon} />
                    Price
                  </div>
                  <div className={styles.infoValue}>Rs {item.price}</div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoLabel}>
                    <FaBox className={styles.infoIcon} />
                    Stock Available
                  </div>
                  <div className={styles.infoValue}>{item.stock} pieces</div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoLabel}>
                    <FaClock className={styles.infoIcon} />
                    Production Time
                  </div>
                  <div className={styles.infoValue}>{productionTime} days</div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoLabel}>
                    <FaShoppingCart className={styles.infoIcon} />
                    Minimum Order
                  </div>
                  <div className={styles.infoValue}>{minOrderQuantity} pieces</div>
                </div>

                {deliveryFee > 0 && (
                  <div className={styles.infoItem}>
                    <div className={styles.infoLabel}>
                      <FaTruck className={styles.infoIcon} />
                      Delivery Fee
                    </div>
                    <div className={styles.infoValue}>Rs {deliveryFee}</div>
                  </div>
                )}

                <div className={styles.infoItem}>
                  <div className={styles.infoLabel}>
                    <FaUserTag className={styles.infoIcon} />
                    Gender
                  </div>
                  <div className={styles.infoValue}>
                    <span className={styles.genderBadge}>{item.gender || item.targetGender || 'Both'}</span>
                  </div>
                </div>
              </div>

              <div className={styles.locationItem}>
                <FaMapMarkerAlt className={styles.locationIcon} />
                <div>
                  <div className={styles.locationLabel}>Location</div>
                  <div className={styles.locationValue}>{item.location}</div>
                </div>
              </div>
            </div>

            {/* Description Card */}
            <div className={styles.detailCard}>
              <h2 className={styles.sectionTitle}>
                <FaInfoCircle className={styles.sectionIcon} />
                Product Description
              </h2>
              <p className={styles.descriptionText}>{item.description}</p>
              
              {item.measurements && (
                <div className={styles.measurementsSection}>
                  <div className={styles.measurementsLabel}>
                    <FaRuler className={styles.infoIcon} />
                    Measurements & Specifications
                  </div>
                  <p className={styles.measurementsText}>{item.measurements}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Customization Options Section */}
        {(customizationOptions.length > 0 || availableColors.length > 0 || availableSizes.length > 0) && (
          <div className={styles.customizationSection}>
            <h2 className={styles.customizationTitle}>Customization Options</h2>
            
            <div className={styles.customizationGrid}>
              {/* Customization Fields */}
              {customizationOptions.length > 0 && (
                <div className={styles.optionCard}>
                  <h3 className={styles.optionTitle}>
                    <FaTextHeight className={styles.optionIcon} />
                    Customization Fields
                  </h3>
                  <div className={styles.fieldsList}>
                    {customizationOptions.map((option, index) => (
                      <div key={index} className={styles.fieldItem}>
                        <div className={styles.fieldHeader}>
                          <span className={styles.fieldLabel}>{option.label}</span>
                          <div className={styles.fieldBadges}>
                            <span className={styles.typeBadge}>{option.type}</span>
                            {option.required && <span className={styles.requiredBadge}>Required</span>}
                          </div>
                        </div>
                        {option.placeholder && (
                          <div className={styles.fieldPlaceholder}>Placeholder: "{option.placeholder}"</div>
                        )}
                        {option.maxLength && (
                          <div className={styles.fieldLimit}>Max length: {option.maxLength} characters</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Color Options */}
              {availableColors.length > 0 && (
                <div className={styles.optionCard}>
                  <h3 className={styles.optionTitle}>
                    <FaPalette className={styles.optionIcon} />
                    Available Colors
                  </h3>
                  <div className={styles.colorsGrid}>
                    {availableColors.map((color, index) => (
                      <div key={index} className={styles.colorItem}>
                        <div 
                          className={styles.colorSwatch} 
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                        <span className={styles.colorValue}>{color}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Size Options */}
              {availableSizes.length > 0 && (
                <div className={styles.optionCard}>
                  <h3 className={styles.optionTitle}>
                    <FaList className={styles.optionIcon} />
                    Available Sizes
                  </h3>
                  <div className={styles.sizesList}>
                    {availableSizes.map((size, index) => (
                      <div key={index} className={styles.sizeItem}>
                        {size}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className={styles.statsSection}>
          <div className={styles.statItem}>
            <div className={styles.statNumber}>{customizationOptions.length}</div>
            <div className={styles.statLabel}>Custom Fields</div>
          </div>
          <div className={styles.statItem}>
            <div className={styles.statNumber}>{availableColors.length}</div>
            <div className={styles.statLabel}>Color Options</div>
          </div>
          <div className={styles.statItem}>
            <div className={styles.statNumber}>{availableSizes.length}</div>
            <div className={styles.statLabel}>Size Options</div>
          </div>
          <div className={styles.statItem}>
            <div className={styles.statNumber}>{productionTime}</div>
            <div className={styles.statLabel}>Production Days</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewCustomize;