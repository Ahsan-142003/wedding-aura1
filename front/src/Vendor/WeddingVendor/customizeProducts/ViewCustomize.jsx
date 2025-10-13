import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Carousel } from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import { FaArrowLeft, FaEdit, FaMapMarkerAlt, FaInfoCircle, FaTags } from 'react-icons/fa';
import Sidebar from '../sidebar/Sidebar';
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

  useEffect(() => {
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

  return (
    <div className={styles.container}>
      <div className={styles.sidebarWrapper}><Sidebar /></div>
      <div className={styles.mainContent}>
        <div className={styles.header}>
          <button className={styles.backButton} onClick={() => navigate('/wedding/customize')}>
            <FaArrowLeft /> Back to Customizations
          </button>
          <h1 className={styles.serviceTitle}>
            {item.name}
            <button className={styles.editButton} onClick={() => navigate(`/edit-customize/${item._id}`)}>
              <FaEdit /> Edit
            </button>
          </h1>
        </div>

        <div className={styles.contentWrapper}>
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
                      <img src={img.src} alt={`${item.name} ${img.label}`} className={styles.carouselImage} />
                    </div>
                  ))}
                </Carousel>
              ) : (
                <div className={styles.carouselItem}><p style={{color:'#666'}}>No images uploaded.</p></div>
              )}

              {images.length > 1 && (
                <div className={styles.thumbnailStrip}>
                  {images.map((img, idx) => (
                    <div key={idx} className={`${styles.thumbnailItem} ${idx === selectedIndex ? styles.active : ''}`} onClick={() => setSelectedIndex(idx)} title={img.label}>
                      <img src={img.src} alt={img.label} className={styles.thumbnailImage} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className={styles.rightColumn}>
            <div className={styles.detailCard}>
              <h2 className={styles.sectionTitle}>Details</h2>
              <div className={styles.detailItem}>
                <FaTags className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Category:</span>
                  <span className={styles.detailValue}>{item.category}</span>
                </div>
              </div>
              <div className={styles.detailItem}>
                <FaInfoCircle className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Measurements:</span>
                  <span className={styles.detailValue}>{item.measurements || 'Not specified'}</span>
                </div>
              </div>
              <div className={styles.detailItem}>
                <FaInfoCircle className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Target Gender:</span>
                  <span className={styles.detailValue}>{item.targetGender || 'Both'}</span>
                </div>
              </div>
              <div className={styles.detailItem}>
                <FaInfoCircle className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Price:</span>
                  <span className={styles.detailValue}>Rs {item.price}</span>
                </div>
              </div>
              {item.stock !== undefined && (
                <div className={styles.detailItem}>
                  <FaInfoCircle className={styles.detailIcon} />
                  <div>
                    <span className={styles.detailLabel}>Stock:</span>
                    <span className={styles.detailValue}>{item.stock}</span>
                  </div>
                </div>
              )}
              <div className={styles.detailItem}>
                <FaMapMarkerAlt className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Location:</span>
                  <span className={styles.detailValue}>{item.location}</span>
                </div>
              </div>
              <div className={styles.detailItem}>
                <FaInfoCircle className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Description:</span>
                  <p className={styles.detailValue}>{item.description}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewCustomize;
