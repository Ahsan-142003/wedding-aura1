import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Carousel } from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import { FaArrowLeft, FaEdit, FaMoneyBillWave, FaInfoCircle, FaTags, FaPalette, FaRuler } from 'react-icons/fa';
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
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/products/${id}`);
        setProduct(res.data);
      } catch (err) {
        setError('Failed to fetch product data.');
        console.error('Error fetching product:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
    // Apply vendor dark theme preference
    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') document.body.classList.add('vendorDarkMode');
    else document.body.classList.remove('vendorDarkMode');
  }, [id]);

  if (loading) return <div className={styles.loading}>Loading product details...</div>;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!product) return <div className={styles.notFound}>No product found.</div>;

  // Prepare images list
  const images = [];
  if (product.image) images.push({ src: getImageUrl(product.image), label: 'Cover Image' });
  if (product.gallery?.length > 0) {
    product.gallery.forEach((img, idx) => {
      images.push({ src: getImageUrl(img), label: `Gallery Image ${idx + 1}` });
    });
  }

  // Derive base price and total stock based on new schema
  const basePrice = product.basePrice ?? product.price ?? '';
  const getTotalStock = () => {
    if (Array.isArray(product.simpleColors) && product.simpleColors.length > 0) {
      return product.simpleColors.reduce((sum, c) => sum + Number(c?.stock || 0), 0);
    }
    if (Array.isArray(product.variations) && product.variations.length > 0) {
      return product.variations.reduce(
        (sum, v) => sum + (Array.isArray(v.colors) ? v.colors.reduce((s, c) => s + Number(c?.stock || 0), 0) : 0),
        0
      );
    }
    // fallback to legacy stock if present
    if (typeof product.stock !== 'undefined') return product.stock;
    return null;
  };
  const totalStock = getTotalStock();

  return (
    <div className={styles.container}>
      <div className={styles.sidebarWrapper}>
        <Sidebar />
      </div>
      <div className={styles.mainContent}>
        <div className={styles.header}>
          <button className={styles.backButton} onClick={() => navigate('/wedding/products')}>
            <FaArrowLeft /> Back to Products
          </button>
          <h1 className={styles.serviceTitle}>
            {product.name}
            <button
              className={styles.editButton}
              onClick={() => navigate(`/edit-product/${product._id}`)}
            >
              <FaEdit /> Edit
            </button>
          </h1>
        </div>

        <div className={styles.contentWrapper}> {/* two-column layout: left = images, right = details */}
          <div className={styles.leftColumn}>
            <div className={styles.imageSection}>
              {images.length > 0 ? (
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
                      <img
                        src={img.src}
                        alt={`${product.name} ${img.label}`}
                        className={styles.carouselImage}
                      />
                    </div>
                  ))}
                </Carousel>
              ) : (
                <div className={styles.carouselItem}>
                  <p style={{color:'#666'}}>No images uploaded.</p>
                </div>
              )}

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
            </div> {/* end imageSection */}
          </div> {/* end leftColumn */}
          <div className={styles.rightColumn}>
            <div className={styles.detailCard}>
              <h2 className={styles.sectionTitle}>Product Details</h2>
              <div className={styles.detailItem}>
                <FaTags className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Category:</span>
                  <span className={styles.detailValue}>{product.category}</span>
                </div>
              </div>
              <div className={styles.detailItem}>
                <FaMoneyBillWave className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Base Price:</span>
                  <span className={styles.detailValue}>Rs {basePrice}</span>
                </div>
              </div>
              {totalStock !== null && (
                <div className={styles.detailItem}>
                  <FaInfoCircle className={styles.detailIcon} />
                  <div>
                    <span className={styles.detailLabel}>Total Stock:</span>
                    <span className={styles.detailValue}>{totalStock}</span>
                  </div>
                </div>
              )}
              <div className={styles.detailItem}>
                <FaInfoCircle className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Description:</span>
                  <p className={styles.detailValue}>{product.description}</p>
                </div>
              </div>
              {product.brand && (
                <div className={styles.detailItem}>
                  <FaTags className={styles.detailIcon} />
                  <div>
                    <span className={styles.detailLabel}>Brand:</span>
                    <span className={styles.detailValue}>{product.brand}</span>
                  </div>
                </div>
              )}
              {product.stitchingType && (
                <div className={styles.detailItem}>
                  <FaInfoCircle className={styles.detailIcon} />
                  <div>
                    <span className={styles.detailLabel}>Stitching:</span>
                    <span className={styles.detailValue}>{product.stitchingType}</span>
                  </div>
                </div>
              )}
              {Array.isArray(product.materials) && product.materials.length > 0 && (
                <div className={styles.detailItem}>
                  <FaInfoCircle className={styles.detailIcon} />
                  <div>
                    <span className={styles.detailLabel}>Materials:</span>
                    <span className={styles.detailValue}>{product.materials.filter(Boolean).join(', ')}</span>
                  </div>
                </div>
              )}
              {product.careInstructions && (
                <div className={styles.detailItem}>
                  <FaInfoCircle className={styles.detailIcon} />
                  <div>
                    <span className={styles.detailLabel}>Care:</span>
                    <span className={styles.detailValue}>{product.careInstructions}</span>
                  </div>
                </div>
              )}
            </div>

            {(Array.isArray(product.simpleColors) && product.simpleColors.length > 0) ||
            (Array.isArray(product.variations) && product.variations.length > 0) ? (
              <div className={styles.detailCard}>
                <h2 className={styles.sectionTitle}>Stock & Variations</h2>
                {Array.isArray(product.simpleColors) && product.simpleColors.length > 0 && (
                  <div className={styles.detailItem}>
                    <FaPalette className={styles.detailIcon} />
                    <div>
                      <span className={styles.detailLabel}>Colors:</span>
                      <div className={styles.detailValue}>
                        {(product.simpleColors || []).map((c, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                            <span style={{ width: 16, height: 16, borderRadius: 3, background: c?.code || '#000', border: '1px solid #e2e8f0' }} />
                            <span>{c?.name || 'Color'} — Stock: {c?.stock ?? 0}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                {Array.isArray(product.variations) && product.variations.length > 0 && (
                  <div className={styles.detailItem}>
                    <FaRuler className={styles.detailIcon} />
                    <div>
                      <span className={styles.detailLabel}>Sizes:</span>
                      <div className={styles.detailValue}>
                        {(product.variations || []).map((v, vIdx) => (
                          <div key={vIdx} style={{ marginBottom: 10 }}>
                            <div style={{ fontWeight: 600, marginBottom: 6 }}>Size: {v?.size || '-'}</div>
                            {(v.colors || []).map((c, cIdx) => (
                              <div key={cIdx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                <span style={{ width: 16, height: 16, borderRadius: 3, background: c?.code || '#000', border: '1px solid #e2e8f0' }} />
                                <span>
                                  {c?.name || 'Color'} — Stock: {c?.stock ?? 0}
                                  {typeof c?.price !== 'undefined' && c?.price !== '' ? `, Price: Rs ${c.price}` : ''}
                                </span>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div> {/* end rightColumn */}
        </div> {/* end contentWrapper */}
      </div>
    </div>
  );
};

export default ViewProducts;