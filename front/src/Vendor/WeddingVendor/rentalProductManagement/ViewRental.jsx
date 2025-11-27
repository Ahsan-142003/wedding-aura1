import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Carousel } from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import { FaArrowLeft, FaEdit, FaMapMarkerAlt, FaInfoCircle, FaTags } from 'react-icons/fa';
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';
import styles from './ViewRental.module.css';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const ViewRental = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [rental, setRental] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    // Apply vendor dark mode preference
    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') document.body.classList.add('vendorDarkMode');
    else document.body.classList.remove('vendorDarkMode');

    const fetchRental = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/rentals/${id}`);
        setRental(res.data);
      } catch (err) {
        setError('Failed to fetch rental data.');
        console.error('Error fetching rental:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRental();
  }, [id]);

  if (loading) return <div className={styles.loading}>Loading rental details...</div>;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!rental) return <div className={styles.notFound}>No rental found.</div>;

  const images = [];
  if (rental.image) images.push({ src: getImageUrl(rental.image), label: 'Cover Image' });
  if (rental.gallery?.length > 0) {
    rental.gallery.forEach((img, idx) => images.push({ src: getImageUrl(img), label: `Gallery Image ${idx + 1}` }));
  }

  return (
    <div className={styles.container}>
      <div className={styles.sidebarWrapper}><Sidebar /></div>
      <div className={styles.mainContent}>
        <TopLayout onThemeToggle={() => {}} isDarkMode={false} />
        <div className={styles.header}>
          <button className={styles.backButton} onClick={() => navigate('/wedding/add-rental')}>
            <FaArrowLeft /> Back to Rentals
          </button>
          <h1 className={styles.serviceTitle}>
            {rental.name}
            <button className={styles.editButton} onClick={() => navigate(`/edit-rental/${rental._id}`)}>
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
                      <img src={img.src} alt={`${rental.name} ${img.label}`} className={styles.carouselImage} />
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
              <h2 className={styles.sectionTitle}>Rental Details</h2>
              <div className={styles.detailItem}>
                <FaTags className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Category:</span>
                  <span className={styles.detailValue}>{rental.category}</span>
                </div>
              </div>
              <div className={styles.detailItem}>
                <FaInfoCircle className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Measurements:</span>
                  <span className={styles.detailValue}>{rental.measurements || 'Not specified'}</span>
                </div>
              </div>
              <div className={styles.detailItem}>
                <FaInfoCircle className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Target Gender:</span>
                  <span className={styles.detailValue}>{rental.targetGender || 'Both'}</span>
                </div>
              </div>
              <div className={styles.detailItem}>
                <FaInfoCircle className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Price:</span>
                  <span className={styles.detailValue}>Rs {rental.price}</span>
                </div>
              </div>
              {rental.stock !== undefined && (
                <div className={styles.detailItem}>
                  <FaInfoCircle className={styles.detailIcon} />
                  <div>
                    <span className={styles.detailLabel}>Stock:</span>
                    <span className={styles.detailValue}>{rental.stock}</span>
                  </div>
                </div>
              )}
              <div className={styles.detailItem}>
                <FaMapMarkerAlt className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Location:</span>
                  <span className={styles.detailValue}>{rental.location}</span>
                </div>
              </div>
              <div className={styles.detailItem}>
                <FaInfoCircle className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Description:</span>
                  <p className={styles.detailValue}>{rental.description}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewRental;
