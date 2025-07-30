import React, { useState, useEffect, useMemo } from 'react';
import './CheckoutPage.css';
import { useParams } from 'react-router-dom';
import { FaMapMarkerAlt, FaClock, FaCalendarAlt, FaCheckCircle, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { GiLipstick, GiFlowerEmblem } from 'react-icons/gi';
import { ParlorNavbar } from '../home/ParlorNavbar';

import { useNavigate } from 'react-router-dom';


const CheckoutPage = () => {
  const navigate = useNavigate();

  const { id } = useParams();
  const [gig, setGig] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [isBookingConfirmed, setIsBookingConfirmed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Helper to get full image URL from relative path
  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

  // Fetch gig/service data on mount or id change
  useEffect(() => {
    const fetchGig = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`http://localhost:5000/api/services/${id}`);
        if (!response.ok) throw new Error('Service not found');
        const data = await response.json();
        setGig(data);
        setCurrentImageIndex(0);
      } catch (err) {
        setError(err.message);
        setGig(null);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchGig();
  }, [id]);

  const images = useMemo(() => {
    if (!gig) return [];
    return [gig.image, ...(Array.isArray(gig.gallery) ? gig.gallery : [])].filter(Boolean);
  }, [gig]);

  // Carousel navigation
  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    if (images.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [images]);

  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user')); // Get user info from localStorage

  const isLoggedIn = !!token;

  const handleConfirmBooking = async () => {
    if (!isLoggedIn) {
      alert('You must be logged in to book an appointment. Please login or signup first.');
      return;
    }
    if (!selectedDate || !selectedSlot) {
      alert('Please select a date and a time slot.');
      return;
    }
    if (!user || !user._id) {
      alert('Please login to book appointment.');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({
          userId: user._id,   // <-- send userId here
          serviceId: id,
          date: selectedDate,
          timeSlot: selectedSlot,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        alert('Booking failed: ' + (data.message || 'Unknown error'));
        return;
      }
      

      setIsBookingConfirmed(true);
    } catch (err) {
      alert('Booking failed: ' + err.message);
    }
  };

  if (loading) return <p className="loading-msg">Loading service...</p>;
  if (error) return <p className="error-msg">{error}</p>;
  if (!gig) return <p className="error-msg">Service data not found.</p>;

  const timeSlots = Array.isArray(gig.slots) ? gig.slots.map(slot => slot.time) : [];

  return (
    <>
      <ParlorNavbar />
      {isBookingConfirmed ? (
        <div className="confirmation-page" role="alert" aria-live="polite">
          <div className="confirmation-container">
            <div className="confirmation-icon-container" aria-hidden="true">
              <FaCheckCircle className="confirmation-icon" />
            </div>
            <h2>Booking Confirmed! 🎉</h2>
            <div className="confirmation-details">
              <div className="detail-card">
                <GiLipstick className="detail-icon" aria-hidden="true" />
                <div>
                  <p className="detail-label">Service</p>
                  <p className="detail-value">{gig.name}</p>
                </div>
              </div>
              <div className="detail-card">
                <FaCalendarAlt className="detail-icon" aria-hidden="true" />
                <div>
                  <p className="detail-label">Date & Time</p>
                  <p className="detail-value">{selectedDate} at {selectedSlot}</p>
                </div>
              </div>
              <div className="detail-card">
                <FaMapMarkerAlt className="detail-icon" aria-hidden="true" />
                <div>
                  <p className="detail-label">Location</p>
                  <p className="detail-value">{gig.location}</p>
                </div>
              </div>
            </div>
            <button
              className="back-btn"
              onClick={() => {
                setIsBookingConfirmed(false);
                setSelectedSlot(null);
                setSelectedDate('');
                 navigate('/'); // Redirect to homepage
              }}
            >
              Book Another Service
            </button> 
          </div>
        </div>
      ) : (
        <div className="checkout-page">
          <div className="decorative-background" aria-hidden="true">
            <GiFlowerEmblem className="deco-flower deco-1" />
            <GiFlowerEmblem className="deco-flower deco-2" />
          </div>

          <div className="service-header">
            <div className="header-content">
              <h1>{gig.name}</h1>
              <div className="price-tag">Rs {gig.price}</div>
            </div>
            <p className="parlor-location"><FaMapMarkerAlt aria-hidden="true" /> {gig.location}</p>
          </div>

          <div className="booking-container">
            <div className="image-section">
              {images.length > 1 && (
                <button className="carousel-btn left" onClick={prevImage} aria-label="Previous Image">
                  <FaChevronLeft />
                </button>
              )}

              <img
                src={getImageUrl(images[currentImageIndex])}
                alt={`${gig.name} - Image ${currentImageIndex + 1} of ${images.length}`}
                className="service-image"
              />

              {images.length > 1 && (
                <button className="carousel-btn right" onClick={nextImage} aria-label="Next Image">
                  <FaChevronRight />
                </button>
              )}

              <div className="image-overlay">
                <span className="rating" aria-label={`Rating ${gig.rating || 4.5} out of 5 stars`}>
                  {gig.rating || 4.5} ★
                </span>
              </div>
            </div>

            <div className="booking-details">
              <div className="description-card">
                <h3>Service Details</h3>
                <p>{gig.description}</p>
              </div>

              <div className="booking-form">
                <div className="time-picker-card">
                  <div className="form-header">
                    <FaClock className="form-icon" aria-hidden="true" />
                    <h4>Available Time Slots</h4>
                  </div>
                  <div className="time-grid">

  {Array.isArray(gig.slots) && gig.slots.length > 0 ? (
  gig.slots.map(({ time, maxBookings }, index) => (
    <button
      key={index}
      className={`time-slot ${selectedSlot === time ? 'selected' : ''}`}
      onClick={() => setSelectedSlot(time)}
      type="button"
      aria-pressed={selectedSlot === time}
      title={`Maximum bookings allowed: ${maxBookings}`}
      disabled={maxBookings === 0} // disable if maxBookings is 0
    >
      {time} {maxBookings === 0 ? '(Full)' : `(Max: ${maxBookings})`}
    </button>
  ))
) : (
  <p className="no-slots-msg">No time slots available</p>
)}



                  </div>
                  <label htmlFor="date-picker" className="sr-only">Select booking date</label>
                  <input
                    id="date-picker"
                    type="date"
                    className="date-picker"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]} // prevent past date selection
                    aria-required="true"
                  />
                </div>

                <button
                  className={`confirm-btn ${!selectedSlot || !selectedDate ? 'disabled' : ''}`}
                  onClick={handleConfirmBooking}
                  disabled={!selectedSlot || !selectedDate}
                >
                  Confirm Booking
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


     
    </>
  );


};


export default CheckoutPage;
