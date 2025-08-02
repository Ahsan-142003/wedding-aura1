import React, { useEffect, useState, useMemo } from 'react';
import AppointmentsSidebar from './AppointmentsSidebar';
import { useParams, useNavigate } from 'react-router-dom';
import styles from './Appointment.module.css';
import { FiCalendar, FiClock, FiMapPin, FiTag, FiUser, FiMail, FiPhone } from 'react-icons/fi';
import { ParlorNavbar } from '../home/ParlorNavbar';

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
  const [phoneError, setPhoneError] = useState('');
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

  // Update available slots when date changes
  useEffect(() => {
    if (date && service) {
      const dayName = getDayName(date);
      
      // First check if there are custom slots for this day
      const daySlots = service.customDaySlots?.[dayName] || [];
      
      // If no custom slots, use common slots if this day is marked as common
      const slotsToShow = daySlots.length > 0 
        ? daySlots 
        : (service.commonDays?.[dayName] ? service.commonSlots : []);
      
      setAvailableSlots(slotsToShow);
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
      setPhoneError(error);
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

    const response = await fetch('http://localhost:5000/api/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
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
      <ParlorNavbar/>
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
              <h2>{service.name}</h2>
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
                        className={`${styles.slot} ${selectedSlot?.time === slot.time ? styles.active : ''} ${slot.maxBookings === 0 ? styles.disabled : ''}`}
                        onClick={() => slot.maxBookings > 0 && setSelectedSlot(slot)}
                        disabled={slot.maxBookings === 0}
                      >
                        {slot.time} {slot.maxBookings === 0 ? '(Full)' : ''}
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
    {/* ...existing code... */}
    <AppointmentsSidebar />
    </>
  );
};

export default Appointment;