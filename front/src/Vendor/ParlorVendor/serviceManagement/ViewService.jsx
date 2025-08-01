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
  FaCalendarAlt,
  FaCheck,
  FaTimes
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
        console.error('Error fetching service:', err);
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

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  // Get active days for common slots
  const getActiveDaysForCommonSlots = () => {
    if (!service.commonDays) return [];
    return Object.entries(service.commonDays)
      .filter(([_, isActive]) => isActive)
      .map(([day]) => daysMap[day]);
  };

  // Check if there are any common slots
  const hasCommonSlots = service.commonSlots?.length > 0;

  // Check if there are any custom slots
  const hasCustomSlots = Object.values(service.customDaySlots || {}).some(
    daySlots => daySlots?.length > 0
  );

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
          <div className={styles.leftColumn}>
            {/* Image Section */}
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

            {/* Service Details Section */}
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
          </div>

          {/* Right Column - Availability and Time Slots */}
          <div className={styles.rightColumn}>
            {/* Availability Section */}
            <div className={styles.detailCard}>
              <h2 className={styles.sectionTitle}>
                <FaCalendarAlt className={styles.sectionIcon} />
                Availability
              </h2>
              <div className={styles.dateRange}>
                <div className={styles.dateRangeItem}>
                  <span className={styles.dateRangeLabel}>From:</span>
                  <span className={styles.dateRangeValue}>{formatDate(service.startDate)}</span>
                </div>
                <div className={styles.dateRangeItem}>
                  <span className={styles.dateRangeLabel}>To:</span>
                  <span className={styles.dateRangeValue}>{formatDate(service.endDate)}</span>
                </div>
              </div>
            </div>

            {/* Common Slots Section */}
            {hasCommonSlots && (
              <div className={styles.detailCard}>
                <h2 className={styles.sectionTitle}>Common Time Slots</h2>
                <div className={styles.activeDays}>
                  <span className={styles.activeDaysLabel}>Active Days:</span>
                  <div className={styles.activeDaysList}>
                    {getActiveDaysForCommonSlots().map((day, index) => (
                      <span key={index} className={styles.activeDay}>
                        {day}
                      </span>
                    ))}
                  </div>
                </div>
                <div className={styles.slotsGrid}>
                  {service.commonSlots.map((slot, idx) => (
                    <div key={`common-${idx}`} className={styles.slotCard}>
                      <div className={styles.slotTime}>
                        {slot.time || 'No time specified'}
                      </div>
                      <div className={styles.slotBookings}>
                        Max bookings: {slot.maxBookings || 'Unlimited'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Day Slots Section */}
            {hasCustomSlots && (
              <div className={styles.detailCard}>
                <h2 className={styles.sectionTitle}>Custom Day Slots</h2>
                <div className={styles.customSlotsContainer}>
                  {Object.entries(service.customDaySlots || {}).map(([dayKey, slots]) => {
                    if (!slots || slots.length === 0) return null;
                    
                    return (
                      <div key={dayKey} className={styles.daySlotGroup}>
                        <h3 className={styles.daySlotTitle}>
                          {daysMap[dayKey]}
                          {service.commonDays?.[dayKey] && (
                            <span className={styles.dayNote}> (Overrides common slots)</span>
                          )}
                        </h3>
                        <div className={styles.slotsGrid}>
                          {slots.map((slot, idx) => (
                            <div key={`${dayKey}-${idx}`} className={styles.slotCard}>
                              <div className={styles.slotTime}>
                                {slot.time || 'No time specified'}
                              </div>
                              <div className={styles.slotBookings}>
                                Max bookings: {slot.maxBookings || 'Unlimited'}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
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