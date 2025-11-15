import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Carousel } from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import { FaArrowLeft, FaEdit, FaMoneyBillWave, FaMapMarkerAlt, FaInfoCircle, FaTags } from 'react-icons/fa';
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
                  <span className={styles.detailLabel}>Price:</span>
                  <span className={styles.detailValue}>Rs {product.price}</span>
                </div>
              </div>
              {product.stock !== undefined && (
                <div className={styles.detailItem}>
                  <FaInfoCircle className={styles.detailIcon} />
                  <div>
                    <span className={styles.detailLabel}>Stock:</span>
                    <span className={styles.detailValue}>{product.stock}</span>
                  </div>
                </div>
              )}
              <div className={styles.detailItem}>
                <FaMapMarkerAlt className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Location:</span>
                  <span className={styles.detailValue}>{product.location}</span>
                </div>
              </div>
              <div className={styles.detailItem}>
                <FaInfoCircle className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Description:</span>
                  <p className={styles.detailValue}>{product.description}</p>
                </div>
              </div>
            </div>
          </div> {/* end rightColumn */}
        </div> {/* end contentWrapper */}
      </div>
    </div>
  );
};

export default ViewProducts;