import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Carousel } from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import TopLayout from '../sidebar/TopLayout';
import { 
  FaArrowLeft, 
  FaEdit,
  FaTag,
  FaBox,
  FaPalette,
  FaRulerCombined,
  FaLayerGroup,
  FaRupeeSign,
  FaIndustry,
  FaCheckCircle,
  FaInfoCircle
} from 'react-icons/fa';
import Sidebar from '../sidebar/Sidebar';
import styles from './ViewProducts.module.css';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const ViewProducts = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  useEffect(() => {
    const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
    if (!vendorInfo) {
      navigate('/vendor/login', { replace: true });
      return;
    }
    if (vendorInfo.role !== 'Wedding Shop') {
      navigate('/parlor/dashboard', { replace: true });
      return;
    }

    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') {
      document.body.classList.add('vendorDarkMode');
    } else {
      document.body.classList.remove('vendorDarkMode');
    }

    return () => {
      document.body.classList.remove('vendorDarkMode');
    };
  }, [navigate]);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/products/${id}`);
        setProduct(res.data);
      } catch (err) {
        setError('Failed to fetch product details.');
        console.error('Error fetching product:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const getProductStats = () => {
    if (!product) return {};
    
    const basePrice = product.basePrice ?? product.price ?? 0;
    
    let totalStock = 0;
    let totalColors = 0;
    let totalSizes = 0;

    if (product.stockType === 'simple' && Array.isArray(product.simpleColors)) {
      totalStock = product.simpleColors.reduce((sum, color) => sum + Number(color?.stock || 0), 0);
      totalColors = product.simpleColors.length;
    } else if (product.stockType === 'variations' && Array.isArray(product.variations)) {
      product.variations.forEach(variation => {
        totalSizes++;
        if (Array.isArray(variation.colors)) {
          totalColors += variation.colors.length;
          totalStock += variation.colors.reduce((sum, color) => sum + Number(color?.stock || 0), 0);
        }
      });
    }

    return { basePrice, totalStock, totalColors, totalSizes };
  };

  if (loading) return <div className={styles.loadingState}>Loading product details...</div>;
  if (error) return <div className={styles.errorState}>{error}</div>;
  if (!product) return <div className={styles.notFoundState}>Product not found.</div>;

  const { basePrice, totalStock, totalColors, totalSizes } = getProductStats();
  const resolvedProductionType = product.productionType || product.productType || 'Not Applicable';
  const images = [];
  if (product.image) images.push(getImageUrl(product.image));
  if (product.gallery?.length > 0) {
    product.gallery.forEach(img => images.push(getImageUrl(img)));
  }


  return (
    <div className={styles.pageContainer}>
      <div className={styles.sidebarSection}>
        <Sidebar />
      </div>
      
      <div className={styles.mainSection}>
        <TopLayout onThemeToggle={() => {}} isDarkMode={false} />
        {/* Header */}
        <div className={styles.pageHeader}>
          <div className={styles.headerActions}>
            <button 
              className={styles.backButton}
              onClick={() => navigate('/wedding/products')}
            >
              <FaArrowLeft className={styles.buttonIcon} />
              Back to Products
            </button>
            <button
              className={styles.editButton}
              onClick={() => navigate(`/edit-product/${product._id}`)}
            >
              <FaEdit className={styles.buttonIcon} />
              Edit Product
            </button>
          </div>
          
          <div className={styles.productHeader}>
            <h1 className={styles.productTitle}>{product.name}</h1>
            <div className={styles.productBadges}>
              <span className={`${styles.statusBadge} ${product.isAvailable ? styles.available : styles.unavailable}`}>
                {product.isAvailable ? 'Available' : 'Out of Stock'}
              </span>
              <span className={styles.categoryBadge}>
                <FaTag className={styles.badgeIcon} />
                {product.category}
              </span>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className={styles.contentArea}>
          {/* Details Section */}
          <div className={styles.detailsSection}>
            {/* Product Information */}
            <div className={styles.infoCard}>
              <div className={styles.cardTitle}>
                Product Information
              </div>

              <div className={styles.infoHighlights}>
                <div className={styles.highlightItem}>
                  <div className={styles.highlightIcon}>
                    Rs
                  </div>
                  <div>
                    <span className={styles.highlightLabel}>Base Price</span>
                    <span className={styles.highlightValue}>Rs {basePrice}</span>
                  </div>
                </div>

                {product.brand && (
                  <div className={styles.highlightItem}>
                    <div className={styles.highlightIcon}>
                      <FaIndustry />
                    </div>
                    <div>
                      <span className={styles.highlightLabel}>Brand</span>
                      <span className={styles.highlightValue}>{product.brand}</span>
                    </div>
                  </div>
                )}

                {resolvedProductionType && resolvedProductionType !== 'Not Applicable' && (
                  <div className={styles.highlightItem}>
                    <div className={styles.highlightIcon}>
                      <FaCheckCircle />
                    </div>
                    <div>
                      <span className={styles.highlightLabel}>Production Type</span>
                      <span className={styles.highlightValue}>{resolvedProductionType}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className={styles.infoContentBlock}>
                <div className={styles.infoBlockHeader}>
                  <FaInfoCircle />
                  Description
                </div>
                <p className={styles.infoText}>{product.description}</p>
              </div>

              {product.careInstructions && (
                <div className={styles.infoContentBlock}>
                  <div className={styles.infoBlockHeader}>
                    <FaLayerGroup />
                    Care Instructions
                  </div>
                  <p className={styles.infoText}>{product.careInstructions}</p>
                </div>
              )}
            </div>

            {/* Stock Details */}
            <div className={styles.infoCard}>
              <div className={styles.cardTitle}>
                <FaBox className={styles.cardIcon} />
                Stock Details
              </div>

              <div className={styles.stockSummary}>
                <div className={styles.stockSummaryItem}>
                  <span className={styles.stockSummaryLabel}>Stock Type</span>
                  <span className={styles.stockSummaryValue}>
                    {product.stockType === 'variations' ? 'Variations' : 'Simple'}
                  </span>
                </div>
                <div className={styles.stockSummaryItem}>
                  <span className={styles.stockSummaryLabel}>Total Units</span>
                  <span className={styles.stockSummaryValue}>{totalStock}</span>
                </div>
              </div>

              {product.stockType === 'simple' && product.simpleColors?.length > 0 && (
                <div className={styles.stockSection}>
                  <div className={styles.stockGrid}>
                    {product.simpleColors.map((color, index) => (
                      <div key={index} className={styles.stockItem}>
                        <div className={styles.stockHeader}>
                          <div 
                            className={styles.colorDot}
                            style={{ backgroundColor: color.code || '#000000' }}
                          />
                          <span className={styles.stockColorName}>{color.name}</span>
                        </div>
                        <div className={styles.stockDetails}>
                          <div className={styles.stockInfo}>
                            <span className={styles.stockLabel}>Stock:</span>
                            <span className={styles.stockAmount}>{color.stock || 0} units</span>
                          </div>
                          {color.price && (
                            <div className={styles.stockInfo}>
                              <span className={styles.stockLabel}>Price:</span>
                              <span className={styles.stockPrice}>Rs {color.price}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {product.stockType === 'variations' && product.variations?.length > 0 && (
                <div className={styles.stockSection}>
                  {product.variations.map((variation, vIndex) => (
                    <div key={vIndex} className={styles.sizeStockGroup}>
                      <div className={styles.sizeStockHeader}>
                        <FaRulerCombined className={styles.sizeIcon} />
                        <span className={styles.sizeName}>Size: {variation.size}</span>
                      </div>
                      <div className={styles.stockGrid}>
                        {variation.colors?.map((color, cIndex) => (
                          <div key={cIndex} className={styles.stockItem}>
                            <div className={styles.stockHeader}>
                              <div 
                                className={styles.colorDot}
                                style={{ backgroundColor: color.code || '#000000' }}
                              />
                              <span className={styles.stockColorName}>{color.name}</span>
                            </div>
                            <div className={styles.stockDetails}>
                              <div className={styles.stockInfo}>
                                <span className={styles.stockLabel}>Stock:</span>
                                <span className={styles.stockAmount}>{color.stock || 0} units</span>
                              </div>
                              {color.price && (
                                <div className={styles.stockInfo}>
                                  <span className={styles.stockLabel}>Price:</span>
                                  <span className={styles.stockPrice}>Rs {color.price}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Images Section */}
          <div className={styles.imagesSection}>
            <div className={styles.carouselContainer}>
              {images.length > 0 ? (
                <Carousel
                  selectedItem={selectedImageIndex}
                  onChange={setSelectedImageIndex}
                  showThumbs={false}
                  infiniteLoop
                  useKeyboardArrows
                  showStatus={false}
                  className={styles.imageCarousel}
                >
                  {images.map((img, index) => (
                    <div key={index} className={styles.carouselItem}>
                      <img
                        src={img}
                        alt={`${product.name} - Image ${index + 1}`}
                        className={styles.mainImage}
                      />
                    </div>
                  ))}
                </Carousel>
              ) : (
                <div className={styles.noImageContainer}>
                  <FaBox className={styles.noImageIcon} />
                  <p>No images available</p>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className={styles.thumbnailContainer}>
                {images.map((img, index) => (
                  <button
                    key={index}
                    className={`${styles.thumbnail} ${index === selectedImageIndex ? styles.activeThumbnail : ''}`}
                    onClick={() => setSelectedImageIndex(index)}
                  >
                    <img src={img} alt={`Thumbnail ${index + 1}`} />
                  </button>
                ))}
              </div>
            )}

            {(product.materials?.length > 0 || resolvedProductionType) && (
              <div className={`${styles.infoCard} ${styles.materialsCard}`}>
                <div className={styles.cardTitle}>
                  <FaLayerGroup className={styles.cardIcon} />
                  Materials
                </div>
                {resolvedProductionType && (
                  <div className={styles.materialsMeta}>
                    <span className={styles.materialsMetaLabel}>Production Type</span>
                    <span className={styles.materialsMetaValue}>
                      {resolvedProductionType === 'Not Applicable' ? 'Not specified' : resolvedProductionType}
                    </span>
                  </div>
                )}
                {product.materials?.length > 0 && (
                  <div className={styles.materialsGrid}>
                    {product.materials.map((material, index) => (
                      <span key={index} className={styles.materialTag}>
                        {material}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
        </div>

        {/* Statistics */}
        <div className={styles.statsContainer}>
          <div className={styles.statItem}>
            <div className={styles.statIcon}>
              <FaPalette />
            </div>
            <div className={styles.statContent}>
              <div className={styles.statNumber}>{totalColors}</div>
              <div className={styles.statLabel}>COLOR OPTIONS</div>
            </div>
          </div>
          
          <div className={styles.statItem}>
            <div className={styles.statIcon}>
              <FaRulerCombined />
            </div>
            <div className={styles.statContent}>
              <div className={styles.statNumber}>{totalSizes}</div>
              <div className={styles.statLabel}>AVAILABLE SIZES</div>
            </div>
          </div>
          
          <div className={styles.statItem}>
            <div className={styles.statIcon}>
              <FaBox />
            </div>
            <div className={styles.statContent}>
              <div className={styles.statNumber}>{totalStock}</div>
              <div className={styles.statLabel}>TOTAL STOCK</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewProducts;