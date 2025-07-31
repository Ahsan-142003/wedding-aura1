import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Carousel } from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import { 
  FaArrowLeft, 
  FaEdit, 
  FaClock, 
  FaMoneyBillWave, 
  FaMapMarkerAlt, 
  FaInfoCircle, 
  FaTags,
  FaCalendarAlt
} from 'react-icons/fa';

import Sidebar from '../sidebar/Sidebar';
import styles from './ViewService.module.css';

const daysMap = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday'
};

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const ViewService = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const fetchService = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/services/${id}`);
        setService(res.data);
      } catch (err) {
        setError('Failed to fetch service data.');
      } finally {
        setLoading(false);
      }
    };
    fetchService();
  }, [id]);



  if (loading) return <div className={styles.loading}>Loading service details...</div>;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!service) return <div className={styles.notFound}>No service found.</div>;

  const images = [];
  if (service.image) images.push({ src: getImageUrl(service.image), label: 'Cover Image' });
  if (service.gallery?.length > 0) {
    service.gallery.forEach((img, idx) => {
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
          <button className={styles.backButton} onClick={() => navigate(-1)}>
            <FaArrowLeft /> Back to Services
          </button>
          <h1 className={styles.serviceTitle}>
            {service.name}
            <button 
              className={styles.editButton}
              onClick={() => navigate(`/edit-service/${service._id}`)}
            >
              <FaEdit /> Edit
            </button>
          </h1>
        </div>

        <div className={styles.contentWrapper}>
          <div className={styles.imageSection}>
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
                    alt={`${service.name} ${img.label}`}
                    className={styles.carouselImage}
                  />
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
          </div>

          <div className={styles.detailsSection}>
            <div className={styles.detailCard}>
              <h2 className={styles.sectionTitle}>Service Details</h2>
              
              <div className={styles.detailItem}>
                <FaTags className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Category:</span>
                  <span className={styles.detailValue}>{service.category}</span>
                </div>
              </div>

              <div className={styles.detailItem}>
                <FaMoneyBillWave className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Price:</span>
                  <span className={styles.detailValue}>Rs {service.price}</span>
                </div>
              </div>

              <div className={styles.detailItem}>
                <FaClock className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Duration:</span>
                  <span className={styles.detailValue}>{service.duration} minutes</span>
                </div>
              </div>

              <div className={styles.detailItem}>
                <FaMapMarkerAlt className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Location:</span>
                  <span className={styles.detailValue}>{service.location}</span>
                </div>
              </div>

              <div className={styles.detailItem}>
                <FaInfoCircle className={styles.detailIcon} />
                <div>
                  <span className={styles.detailLabel}>Description:</span>
                  <p className={styles.detailValue}>{service.description}</p>
                </div>
              </div>
            </div>

            {service.startDate && service.endDate && (
              <div className={styles.detailCard}>
                <h2 className={styles.sectionTitle}>
                  <FaCalendarAlt className={styles.sectionIcon} />
                  Availability
                </h2>
                <div className={styles.dateRange}>
                  <div className={styles.dateRangeItem}>
                    <span className={styles.dateRangeLabel}>From:</span>
                    <span className={styles.dateRangeValue}>{new Date(service.startDate).toLocaleDateString()}</span>
                  </div>
                  <div className={styles.dateRangeItem}>
                    <span className={styles.dateRangeLabel}>To:</span>
                    <span className={styles.dateRangeValue}>{new Date(service.endDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            )}

            {service.slots?.length > 0 && (
              <div className={styles.detailCard}>
                <h2 className={styles.sectionTitle}>Specific Date Slots</h2>
                <div className={styles.slotsGrid}>
                  {service.slots.map((slot, idx) => (
                    <div key={idx} className={styles.slotCard}>
                      <div className={styles.slotDate}>
                        {new Date(slot.date).toLocaleDateString()}
                      </div>
                      <div className={styles.slotTime}>
                        {slot.time}
                      </div>
                      <div className={styles.slotBookings}>
                        Max: {slot.maxBookings}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewService;