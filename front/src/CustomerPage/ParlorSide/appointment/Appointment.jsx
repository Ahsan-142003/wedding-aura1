import React, { useEffect, useState, useMemo } from 'react';
import AppointmentsSidebar from './AppointmentsSidebar';
import { useParams, useNavigate, Link } from 'react-router-dom';
import styles from './Appointment.module.css';
import { FiCalendar, FiClock, FiMapPin, FiTag, FiUser, FiMail, FiPhone, FiStar } from 'react-icons/fi';
import { FaCalendarAlt, FaMapMarkerAlt, FaEye } from 'react-icons/fa';
import gigStyle from '../home/Gigs.module.css';
import { Navbar as MainNavbar } from '../../MainPage/Navbar';
import ViewRating from '../../Review and Rating/ViewRating';

import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';

const Appointment = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [date, setDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  // Pre-fill formData if user is logged in
  const getInitialFormData = () => {
  const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      return {
        fullName: user.fullName || '',
        email: user.email || '',
        phone: user.phone || ''
      };
    }
    return {
      fullName: '',
      email: '',
      phone: ''
    };
  };

  const [formData, setFormData] = useState(getInitialFormData());
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  // removed unused phoneError state
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Helper to get full image URL from relative path
  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

  // Get day name from date string (e.g., 'mon', 'tue')
  const getDayName = (dateString) => {
    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const date = new Date(dateString);
    return days[date.getDay()];
  };

  // Small star renderer (same simplified approach as Gigs.jsx)
  const renderSimpleStars = (ratingVal) => {
    const starsArr = [];
    const filled = Math.floor(ratingVal || 4);
    for (let i = 1; i <= 5; i++) {
      starsArr.push(
        <span key={i} className={i <= filled ? gigStyle.filledStar : gigStyle.emptyStar}>★</span>
      );
    }
    return starsArr;
  };

  const [relatedServices, setRelatedServices] = useState([]);
  const [vendorInfo, setVendorInfo] = useState(null);
  const [isRatingOpen, setIsRatingOpen] = useState(false);
  const [ratingData, setRatingData] = useState({ avgStars: 0, count: 0 });
  const [loadingRating, setLoadingRating] = useState(false);

  useEffect(() => {
    const fetchService = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/services/${id}`);
        const data = await res.json();
        if (data.image) {
          data.image = getImageUrl(data.image);
        }
        if (data.gallery && Array.isArray(data.gallery)) {
          data.gallery = data.gallery.map(img => getImageUrl(img));
        }
        setService(data);
      } catch (error) {
        console.error('Failed to fetch service details:', error);
      }
    };

    fetchService();
  }, [id]);

  // Fetch rating data when service is loaded
  useEffect(() => {
    if (!service || !service._id) return;
    
    const fetchRatingData = async () => {
      setLoadingRating(true);
      try {
        const response = await fetch(`http://localhost:5000/api/ratings/product/service/${service._id}/summary`);
        if (response.ok) {
          const data = await response.json();
          console.log('Rating data fetched:', data);
          setRatingData(data);
        } else {
          console.warn('Failed to fetch rating summary:', response.status);
          setRatingData({ avgStars: 0, count: 0 });
        }
      } catch (error) {
        console.error('Error fetching rating data:', error);
        setRatingData({ avgStars: 0, count: 0 });
      } finally {
        setLoadingRating(false);
      }
    };

    fetchRatingData();
  }, [service]);
  useEffect(() => {
    if (!service || !service._id) return;
    
    const fetchRatingData = async () => {
      setLoadingRating(true);
      try {
        const response = await fetch(`http://localhost:5000/api/ratings/product/service/${service._id}/summary`);
        if (response.ok) {
          const data = await response.json();
          setRatingData(data);
        } else {
          console.warn('Failed to fetch rating summary:', response.status);
          setRatingData({ avgStars: 0, count: 0 });
        }
      } catch (error) {
        console.error('Error fetching rating data:', error);
        setRatingData({ avgStars: 0, count: 0 });
      } finally {
        setLoadingRating(false);
      }
    };

    fetchRatingData();
  }, [service]);

  // Resolve vendor/shop name once service is loaded. This is robust to different shapes
  // of vendor references: Service.vendorId may point to Vendor._id or VendorDetails._id.
  useEffect(() => {
    if (!service) return;
    let mounted = true;
    const resolveVendor = async () => {
      try {
        const serviceId = service._id || service.id;

        // 1) Try helper endpoint that returns vendor summary for the service (fast-path)
        try {
          const resp = await fetch(`http://localhost:5000/api/bookings/service/${serviceId}/vendor`);
          if (resp.ok) {
            const json = await resp.json();
            if (json && json.vendor && mounted) {
              setVendorInfo(json.vendor);
              return;
            }
          } else {
            console.log('Helper endpoint not available (404), falling back to direct vendor lookup');
          }
        } catch (e) {
          console.log('Helper endpoint failed, falling back to direct vendor lookup:', e.message);
        }

        // 2) Fall back to resolving by vendorId stored on service
        const vendorId = service.vendorId || (service.vendor && service.vendor._id) || null;
        if (!vendorId) return;

        // 2a) Try VendorDetails by id (contains shopName/profile)
        try {
          const r = await fetch(`http://localhost:5000/api/vendor/details/id/${vendorId}`);
          if (r.ok) {
            const j = await r.json();
            const vd = j && (j.vendor || j);
            if (vd && mounted) {
              setVendorInfo(vd);
              return;
            }
          }
        } catch (e) { /* ignore */ }

        // 2b) Try Vendor basic record by id
        let vb = null;
        try {
          const r2 = await fetch(`http://localhost:5000/api/vendor/${vendorId}`);
          if (r2.ok) {
            const j2 = await r2.json();
            vb = j2 && (j2.vendor || j2);
            if (vb && mounted) setVendorInfo(vb);
          }
        } catch (e) { /* ignore */ }

        // 2c) If we have an email (from vb or service), try VendorDetails by email to get shopName
        const email = (vb && vb.email) || service.vendorEmail || service.email || null;
        if (email) {
          try {
            const r3 = await fetch(`http://localhost:5000/api/vendor/details/${encodeURIComponent(email)}`);
            if (r3.ok) {
              const j3 = await r3.json();
              const vd2 = j3 && (j3.vendor || j3);
              if (vd2 && mounted) setVendorInfo(prev => ({ ...(prev || {}), ...vd2 }));
            }
          } catch (e) { /* ignore */ }
        }
        
        // 3) If still no vendor info, create fallback from service data
        if (!vendorInfo && mounted) {
          const fallbackVendor = {
            _id: vendorId,
            name: service.vendorName || 'Unknown Vendor',
            shopName: service.shopName || service.vendorName || 'Beauty Parlor',
            email: service.vendorEmail || email
          };
          setVendorInfo(fallbackVendor);
        }

      } catch (err) {
        console.error('Failed to resolve vendor for service:', err);
        // Create minimal fallback vendor info
        if (mounted && !vendorInfo) {
          const fallbackVendor = {
            _id: service.vendorId || 'unknown',
            name: service.vendorName || 'Beauty Parlor',
            shopName: service.shopName || service.vendorName || 'Beauty Parlor'
          };
          setVendorInfo(fallbackVendor);
        }
      }
    };

    resolveVendor();
    return () => { mounted = false; };
  }, [service]);

  const formatShopName = (s) => {
    if (!s) return 'Parlor';
    const str = String(s).trim().replace(/\s+/g, ' ');
    // Title case
    return str.split(/[-\s]+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  };

  // Fetch related services (same category) once main service is loaded
  useEffect(() => {
    if (!service) return;
    const fetchRelated = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/services');
        const data = await res.json();
        let related = (Array.isArray(data) ? data : [])
          .filter(s => s.category === service.category && s._id !== service._id)
          .map(s => {
            if (s.image) s.image = getImageUrl(s.image);
            if (s.gallery && Array.isArray(s.gallery)) s.gallery = s.gallery.map(img => getImageUrl(img));
            return s;
          });

        // Shuffle related services so cards appear in random order (Fisher-Yates)
        for (let i = related.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [related[i], related[j]] = [related[j], related[i]];
        }

        setRelatedServices(related);
      } catch (err) {
        console.error('Failed to fetch related services:', err);
      }
    };

    fetchRelated();
  }, [service]);

  // Update available slots when date changes
  useEffect(() => {
    if (date && service) {
      const dayName = getDayName(date);
      const customSlots = service.customDaySlots?.[dayName] || [];
      const commonSlots = service.commonDays?.[dayName] ? (service.commonSlots || []) : [];
      // Merge custom and common slots, avoid duplicates by time
      const allSlots = [...customSlots];
      commonSlots.forEach(cs => {
        if (!allSlots.some(s => s.time === cs.time)) {
          allSlots.push(cs);
        }
      });
      setAvailableSlots(allSlots);
      setSelectedSlot(null); // Reset selected slot when date changes
    }
  }, [date, service]);

  // Combine main image and gallery images
  const images = useMemo(() => {
    if (!service) return [];
    return [service.image, ...(Array.isArray(service.gallery) ? service.gallery : [])].filter(Boolean);
  }, [service]);

  // Carousel navigation functions
  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const validatePhone = (phone) => {
    if (!phone) return 'Phone number is required';
    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 11) return 'Phone number too short';
    if (digitsOnly.length > 12) return 'Phone number too long';
    if (!digitsOnly.match(/^(92|0)/)) return 'Must start with 92 or 0';
    return '';
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    if (name === 'phone') {
      const error = validatePhone(value);
      setFormErrors(prev => ({ ...prev, phone: error }));
    }

    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    const errors = {};
    
    if (!date) errors.date = 'Please select a date';
    if (!selectedSlot) errors.slot = 'Please select a time slot';
    if (!formData.fullName.trim()) errors.fullName = 'Name is required';
    if (!formData.email.trim()) errors.email = 'Email is required';
    
    const phoneError = validatePhone(formData.phone);
    if (phoneError) errors.phone = phoneError;
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

const handleSubmit = async (e) => {
  e.preventDefault();
  setIsSubmitting(true);

  // Check if user is logged in
  const userData = localStorage.getItem('user');
  if (!userData) {
    setIsSubmitting(false);
    navigate('/login');
    return;
  }

  if (!validateForm()) {
    setIsSubmitting(false);
    return;
  }

  try {
    if (!selectedSlot) {
      throw new Error('Please select a time slot');
    }

    const bookingData = {
      serviceId: id,
      customerName: formData.fullName.trim(),
      customerEmail: formData.email.trim(),
      customerPhone: formData.phone.trim(),
      date: date,
      timeSlot: selectedSlot.time
    };

    // Get token for authentication
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication token not found. Please login again.');
    }

    const response = await fetch('http://localhost:5000/api/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(bookingData)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Server response error:', data);
      throw new Error(data.message || 'Booking failed');
    }

    navigate('/confirmation', {
      state: {
        booking: data.booking,
        service
      }
    });
  } catch (error) {
    console.error('Booking error:', error);
    alert(`Booking failed: ${error.message}`);
  } finally {
    setIsSubmitting(false);
  }
};



  if (!service) return <div className={styles.loading}>Loading...</div>;

  return (
    <>
  <MainNavbar />
      <div className={styles.container}>
        <div className={styles.header}>
          <h1>Book Your Appointment</h1>
          <p>Fill in your details to secure your booking</p>
        </div>

        <div className={styles.content}>
          <div className={styles.serviceCard}>
            {/* Image Carousel Section */}
            <div className={styles.imageCarousel}>
              {images.length > 1 && (
                <button className={styles.carouselBtn} onClick={prevImage}>
                  &lt;
                </button>
              )}
              
              <div className={styles.serviceImage}>
                {images.length > 0 && (
                  <img 
                    src={images[currentImageIndex]} 
                    alt={`${service.name} -  ${currentImageIndex + 1}`}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Available';
                    }}
                  />
                )}
              </div>

              {images.length > 1 && (
                <button className={styles.carouselBtn} onClick={nextImage}>
                  &gt;
                </button>
              )}
            </div>

            <div className={styles.serviceInfo}>
              <div style={{display:'flex', alignItems:'center', gap:12, flexWrap: 'wrap'}}>
                <h2 style={{margin:0}}>{service.name}</h2>
                <button
                  type="button"
                  className={styles.serviceRatingButton}
                  onClick={() => setIsRatingOpen(true)}
                  aria-label="View service reviews"
                >
                  <div className={styles.serviceStars}>
                    {(() => {
                      const rating = loadingRating ? 0 : (ratingData.avgStars || 0);
                      const filled = Math.round(Math.max(0, Math.min(5, rating)));
                      return [...Array(5)].map((_, i) => (
                        <FiStar
                          key={i}
                          className={
                            i < filled
                              ? `${styles.serviceStar} ${styles.serviceStarFilled}`
                              : `${styles.serviceStar} ${styles.serviceStarEmpty}`
                          }
                        />
                      ));
                    })()}
                  </div>
                  <span className={styles.serviceReviewCount}>
                    {loadingRating 
                      ? 'Loading ratings...' 
                      : ratingData.count > 0 
                        ? `${ratingData.avgStars}/5 (${ratingData.count} reviews)`
                        : 'No reviews yet'
                    }
                  </span>
                </button>
              </div>
              {/* Parlor: clickable link to vendor store */}
              {(vendorInfo || service.vendorId || service.vendor) && (
                <p style={{ marginTop: 8 }}>
                  <strong>Visit Our Parlor: </strong>
                  <Link to={`/parlor/store/${vendorInfo?._id || service.vendorId || service.vendor?._id}`} style={{ color: '#c2185b', textDecoration: 'underline' }}>
                    {formatShopName(vendorInfo?.shopName || vendorInfo?.name || service.vendorName || service.vendor?.shopName || service.vendor?.name || 'Parlor')}
                  </Link>
                </p>
              )}
              <div className={styles.meta}>
                <span><FiTag /> {service.category}</span>
                <span><FiMapPin /> {service.location}</span>
                <span><FiClock /> {service.duration || 'Flexible'}</span>
              </div>
              <p className={styles.description}>{service.description}</p>
              <div className={styles.price}>Rs {service.price}</div>
            </div>
          </div>

          <form className={styles.bookingForm} onSubmit={handleSubmit}>
            <div className={styles.formGroup}>
              <label><FiCalendar /> Appointment Date</label>
              <input 
                type="date" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                required
                className={formErrors.date ? styles.errorInput : ''}
              />
              {formErrors.date && <span className={styles.error}>{formErrors.date}</span>}
            </div>

            <div className={styles.formGroup}>
              <label><FiClock /> Available Slots</label>
              <div className={styles.slots}>
                {date ? (
                  availableSlots.length > 0 ? (
                    availableSlots.map((slot, i) => (
                      <button
                        type="button"
                        key={i}
                        className={`${styles.slot} ${selectedSlot?.time === slot.time ? styles.active : ''}`}
                        onClick={() => setSelectedSlot(slot)}
                      >
                        {slot.time}
                      </button>
                    ))
                  ) : (
                    <p className={styles.noSlots}>No available slots for this day</p>
                  )
                ) : (
                  <p className={styles.noSlots}>Please select a date to see available slots</p>
                )}
              </div>
              {formErrors.slot && <span className={styles.error}>{formErrors.slot}</span>}
            </div>

            <div className={styles.formGroup}>
              <label><FiUser /> Full Name</label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleInputChange}
                required
                className={formErrors.fullName ? styles.errorInput : ''}
              />
              {formErrors.fullName && <span className={styles.error}>{formErrors.fullName}</span>}
            </div>

            <div className={styles.formGroup}>
              <label><FiMail /> Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                className={formErrors.email ? styles.errorInput : ''}
              />
              {formErrors.email && <span className={styles.error}>{formErrors.email}</span>}
            </div>

            <div className={styles.formGroup}>
              <label><FiPhone /> Phone Number 🇵🇰</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="923001234567 or 03001234567"
                maxLength="12"
                required
                className={formErrors.phone ? styles.errorInput : ''}
              />
              {formErrors.phone && <span className={styles.error}>{formErrors.phone}</span>}
            </div>

            <button 
              type="submit" 
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Processing...' : 'Confirm Booking'}
            </button>
          </form>
        </div>
      </div>
    
      {/* Related services (same category) */}
      {relatedServices && relatedServices.length > 0 && (
        <section className={gigStyle.gigsSection} style={{ paddingTop: 30, paddingBottom: 40 }}>
          <div className={gigStyle.container}>
            <h2 className={gigStyle.gigsMainTitle}>More in {service?.category}</h2>
            <div className={gigStyle.productsGrid}>
              {relatedServices.map((gig) => (
                <div key={gig._id} className={gigStyle.productCard + ' ' + gigStyle.hoverEffect}>
                  <div className={gigStyle.productImageWrapper}>
                    <img
                      src={gig.image || 'https://via.placeholder.com/400x300?text=No+Image'}
                      alt={gig.name}
                      className={gigStyle.productImage}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Available';
                      }}
                    />
                    <div className={gigStyle.quickViewOverlay}>
                      <button
                        type="button"
                        className={gigStyle.quickViewBtn}
                        onClick={() => navigate(`/appointment/${gig._id}`)}
                      >
                        <FaEye /> Quick View
                      </button>
                    </div>
                  </div>

                  <div className={gigStyle.productInfo}>
                    <h4 className={gigStyle.productTitle}>{gig.name}</h4>
                    <div className={gigStyle.priceWrapper}>
                      <span className={gigStyle.currentPrice}>Rs.{gig.price ?? 'N/A'}</span>
                    </div>
                    <div className={gigStyle.ratingWrapper}>
                      {gig.location && (
                        <>
                          <span className={gigStyle.locationInline}>
                            <FaMapMarkerAlt className={gigStyle.locationIcon} /> {gig.location}
                          </span>
                          <span className={gigStyle.inlineDivider}></span>
                        </>
                      )}
                      <div className={gigStyle.starRating}>{renderSimpleStars(gig.rating)}</div>
                    </div>
                    <div className={gigStyle.cartBtnContainer}>
                      <button
                        type="button"
                        className={gigStyle.addToCartBtn}
                        onClick={() => navigate(`/appointment/${gig._id}`)}
                      >
                        <FaCalendarAlt style={{ marginRight: 6 }} /> Book Appointment
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

  <AppointmentsSidebar />
  <CartSidebar />
  <RentalSidebar />
  <CustomizeSidebar />
  
      <ViewRating isOpen={isRatingOpen} onClose={() => setIsRatingOpen(false)} product={service} itemType="service" />
    </>
  );
};

export default Appointment;