import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { FiShoppingCart, FiCalendar, FiClock, FiMapPin, FiTag, FiUser, FiMail, FiPhone, FiStar } from 'react-icons/fi';
import { FaEye, FaMapMarkerAlt } from 'react-icons/fa';
import styles from './ViewRentalProduct.module.css';
import ViewRating from '../../Review and Rating/ViewRating';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import PopUpAddToCart from '../../WeddingSide/pop up add  to cart/PopUpAddToCart';
import gigStyle from '../../ParlorSide/home/Gigs.module.css';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';

const ViewRentalProduct = () => {
  const { id } = useParams();
  const [rental, setRental] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity] = useState(1);
  const [vendorInfo, setVendorInfo] = useState(null);
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [relatedRentals, setRelatedRentals] = useState([]);
  const [showBookingPopup, setShowBookingPopup] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);
  const [isRatingOpen, setIsRatingOpen] = useState(false);
  const [ratingData, setRatingData] = useState({ avgStars: 0, count: 0 });
  const [loadingRating, setLoadingRating] = useState(false);
    // Refetch product after booking to update stock
    useEffect(() => {
      if (createdBooking) {
        const fetchRental = async () => {
          try {
            const response = await axios.get(`http://localhost:5000/api/rentals/${id}`);
            setRental(response.data);
          } catch (err) {
            // silent fail
          }
        };
        fetchRental();
      }
    }, [createdBooking, id]);
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  const [email, setEmail] = useState(storedUser.email || '');
  const [cnic, setCnic] = useState('');
  const [cnicError, setCnicError] = useState('');
  const [fullName, setFullName] = useState(storedUser.fullName || '');
  const [phone, setPhone] = useState(storedUser.phone || '');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dateError, setDateError] = useState('');
  const [availability, setAvailability] = useState({ available: true, conflicts: [] });
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const todayStr = new Date().toISOString().split('T')[0];
  const maxFutureBookingDays = 10; // Customer can only book within 10 days from today
  const maxAllowedStartDate = React.useMemo(() => {
    const today = new Date();
    today.setDate(today.getDate() + maxFutureBookingDays);
    return today.toISOString().split('T')[0];
  }, [maxFutureBookingDays]);

  const navigate = useNavigate();
  const [maxAllowedEndDate, setMaxAllowedEndDate] = useState('');

  const calculatedDuration = React.useMemo(() => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime()); // Use getTime() for millisecond difference
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays + 1; // Include both start and end day
  }, [startDate, endDate]);

  useEffect(() => {
    // Validate startDate against maxFutureBookingDays
    if (startDate && new Date(startDate) > new Date(maxAllowedStartDate)) {
      setStartDate(maxAllowedStartDate); // Reset startDate to maxAllowedStartDate if it's out of bounds
    }

    if (startDate && rental?.maxRentalDuration) {
        const start = new Date(startDate);
        const maxEnd = new Date(start);
        maxEnd.setDate(start.getDate() + rental.maxRentalDuration - 1); // -1 because start date is included in duration
        const newMaxEndDateStr = maxEnd.toISOString().split('T')[0];
        setMaxAllowedEndDate(newMaxEndDateStr);

        // If current endDate is beyond the new maxAllowedEndDate, reset it
        if (endDate && new Date(endDate) > maxEnd) {
            setEndDate(newMaxEndDateStr);
        }
    } else {
        setMaxAllowedEndDate('');
    }
}, [startDate, rental?.maxRentalDuration, endDate, maxAllowedStartDate]); // endDate is a dependency to react when it changes externally

  useEffect(() => {
    const fetchRental = async () => {
      try {
        const response = await axios.get(`http://localhost:5000/api/rentals/${id}`);
        setRental(response.data);
      } catch (err) {
        console.error('Error fetching rental:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRental();
  }, [id]);

  // Fetch rating data when rental is loaded
  useEffect(() => {
    if (!rental || !rental._id) return;
    
    const fetchRatingData = async () => {
      setLoadingRating(true);
      try {
        const response = await fetch(`http://localhost:5000/api/ratings/product/rental/${rental._id}/summary`);
        if (response.ok) {
          const data = await response.json();
          console.log('Rental rating data fetched:', data);
          setRatingData(data);
        } else {
          console.warn('Failed to fetch rental rating summary:', response.status);
          setRatingData({ avgStars: 0, count: 0 });
        }
      } catch (error) {
        console.error('Error fetching rental rating data:', error);
        setRatingData({ avgStars: 0, count: 0 });
      } finally {
        setLoadingRating(false);
      }
    };

    fetchRatingData();
  }, [rental]);

  // Fetch vendor summary when rental loads
  useEffect(() => {
    if (!rental?.vendorId) return;
    let mounted = true;
    const fetchVendor = async () => {
      try {
        const raw = rental.vendorId;
        const vendorId = (typeof raw === 'object') ? (raw._id || raw) : raw;
        let vendorBasic = null;
        try {
          const res = await axios.get(`http://localhost:5000/api/vendor/${vendorId}`);
          vendorBasic = res.data && res.data.vendor ? res.data.vendor : res.data;
        } catch (err) {
          if (err.response && err.response.status === 404) {
            try {
              const dRes2 = await axios.get(`http://localhost:5000/api/vendor/details/id/${vendorId}`);
              const detailsDirect = dRes2.data && dRes2.data.vendor ? dRes2.data.vendor : dRes2.data;
              if (!mounted) return;
              setVendorInfo(detailsDirect);
              return;
            } catch (err2) {
              console.warn('Vendor details by id fallback also failed:', err2?.response?.status || err2.message);
            }
          }
          throw err;
        }
        if (!mounted) return;
        if (vendorBasic) {
          if (vendorBasic?.email) {
            try {
              const dRes = await axios.get(`http://localhost:5000/api/vendor/details/${encodeURIComponent(vendorBasic.email)}`);
              const details = dRes.data && dRes.data.vendor ? dRes.data.vendor : dRes.data;
              if (!mounted) return;
              setVendorInfo(details || vendorBasic);
              return;
            } catch (err) {
              if (!mounted) return;
              setVendorInfo(vendorBasic);
              return;
            }
          }
          setVendorInfo(vendorBasic);
        }
      } catch (err) {
        console.error('Failed to fetch vendor info for rental:', err?.response?.status, err?.message || err);
      }
    };
    fetchVendor();
    return () => { mounted = false; };
  }, [rental]);

  // Fetch related rentals once main rental is loaded
  useEffect(() => {
    if (!rental) return;
    let mounted = true;
    const controller = new AbortController();
    const fetchRelated = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/rentals', { signal: controller.signal });
        const data = await res.json();
        if (!mounted) return;
        let related = (Array.isArray(data) ? data : [])
          .filter(p => p.category === rental.category && p._id !== rental._id)
          .map(p => {
            if (p.image) p.image = getImageUrl(p.image);
            if (p.gallery && Array.isArray(p.gallery)) p.gallery = p.gallery.map(img => getImageUrl(img));
            return p;
          });

        for (let i = related.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [related[i], related[j]] = [related[j], related[i]];
        }

        setRelatedRentals(related);
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error('Failed to fetch related rentals:', err);
      }
    };

    fetchRelated();
    return () => { mounted = false; controller.abort(); };
  }, [rental]);

  const getImageUrl = (path) => {
    if (!path) return '';
    const raw = String(path);
    if (/^https?:\/\//i.test(raw)) return raw;
    let normalized = raw.replace(/\\/g, '/').replace(/^backend\//i, '');
    if (!normalized.startsWith('/')) normalized = '/' + normalized;
    return `http://localhost:5000${normalized}`;
  };

  const images = React.useMemo(() => {
    const cover = rental?.image ? [rental.image] : [];
    const gallery = Array.isArray(rental?.gallery) ? rental.gallery : [];
    return [...cover, ...gallery];
  }, [rental]);

  // small star renderer reused from Appointment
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

  const handleAddToCart = async (productId = id, qty = quantity) => {
    try {
      const looksLikeEvent = (obj) => {
        if (!obj || typeof obj !== 'object') return false;
        if (typeof obj.preventDefault === 'function') return true;
        if (obj.nativeEvent) return true;
        if (obj.currentTarget || obj.target) return true;
        return false;
      };

      if (looksLikeEvent(productId)) {
        productId = id;
        qty = quantity;
      }

  const token = localStorage.getItem('token');
  if (!token) { window.location.href = '/login'; return; }

      await axios.post('http://localhost:5000/api/cart/add', { productId: productId, quantity: qty }, { headers: { Authorization: `Bearer ${token}` } });
      window.dispatchEvent(new Event('cart:updated'));
      setShowCartPopup(true);
      setTimeout(() => setShowCartPopup(false), 5000);
      // If added successfully and this is a rental, also create a BookingRental record
      try {
        // prepare booking payload
        const bookingPayload = {
          rentalId: productId,
          customerName: fullName || storedUser.fullName || '',
          customerEmail: email || storedUser.email || '',
          customerPhone: phone || storedUser.phone || '',
          cnic: cnic || '',
          startDate: startDate || '',
          duration: calculatedDuration,
          quantity: qty || 1
        };

        // Only call booking endpoint when we have start/end dates (safeguard)
        if (bookingPayload.startDate) {
          await axios.post('http://localhost:5000/api/bookings/rental', bookingPayload, { headers: { Authorization: `Bearer ${token}` } });
          window.dispatchEvent(new Event('rentalBookings:updated'));
        }
      } catch (errBooking) {
        console.warn('Failed to create BookingRental record:', errBooking?.response?.data || errBooking.message || errBooking);
        // don't block user flow — cart add was successful
      }
    } catch (err) {
      const msg = err?.response?.data?.error || err.message;
      alert(`Add to cart failed: ${msg}`);
      console.error('Add to cart failed:', err?.response?.data || err.message);
    }
  };

  // New: Book now handler - save BookingRental to backend without adding to cart
  const handleBookNow = async () => {
    try {
      // client-side validation
      if (!startDate) { setDateError('Please select rental start date'); return; }
      if (!endDate) { setDateError('Please select rental end date'); return; }
      if (calculatedDuration <= 0) { setDateError('Rental end date must be after start date'); return; }
      setDateError('');

      if (!fullName || !email || !phone) {
        alert('Please provide your name, email and phone');
        return;
      }

      // CNIC validation before submit
      const cnicRe = /^\d{5}-\d{7}-\d{1}$/;
      if (cnic && !cnicRe.test(cnic)) {
        setCnicError('Invalid CNIC format. Use xxxxx-xxxxxxx-x');
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) { window.location.href = '/login'; return; }

      // Validate max rental duration
      if (rental.maxRentalDuration && calculatedDuration > rental.maxRentalDuration) {
        setDateError(`Rental duration exceeds maximum allowed: ${rental.maxRentalDuration} days.`);
        return;
      }

      const bookingPayload = {
        rentalId: id,
        customerName: fullName,
        customerEmail: email,
        customerPhone: phone,
        cnic: cnic || '',
        startDate,
        duration: calculatedDuration, // Use calculated duration
        endDate: new Date(endDate).toISOString().split('T')[0], // Use selected endDate
        quantity
      };

      const resp = await axios.post('http://localhost:5000/api/bookings/rental', bookingPayload, { headers: { Authorization: `Bearer ${token}` } });
      if (resp && (resp.status === 201 || resp.status === 200)) {
        const booking = resp.data?.booking || resp.data;
        setCreatedBooking(booking);
        window.dispatchEvent(new Event('rentalBookings:updated'));
        console.log('Booking status:', booking.status);
        // Redirect only if status is 'Advance Payment Requested'
        if (booking?._id && booking.status === 'Advance Payment Requested') {
          navigate(`/rental/booking/${booking._id}`);
        } else {
          setShowBookingPopup(true);
        }
      } else {
        alert('Booking was not created. Please try again.');
      }
    } catch (err) {
      console.error('Booking failed:', err?.response?.data || err.message || err);
      const msg = err?.response?.data?.error || err?.response?.data?.message || err.message;
      alert(`Booking failed: ${msg || 'Server error'}`);
    }
  };

  // Check availability whenever dates change
  useEffect(() => {
    if (!id || !startDate || !endDate || calculatedDuration <= 0) { // Add endDate to dependencies
      setAvailability({ available: true, conflicts: [] });
      return;
    }
    
    // Also validate maxRentalDuration before checking availability
    if (rental?.maxRentalDuration && calculatedDuration > rental.maxRentalDuration) {
      setDateError(`Rental duration exceeds maximum allowed: ${rental.maxRentalDuration} days.`);
      setAvailability({ available: false, conflicts: [] }); // Mark as unavailable due to duration
      return;
    }

    let mounted = true;
    const checkAvailability = async () => {
      try {
        const endDateString = new Date(endDate).toISOString().split('T')[0]; // Use endDate directly

        setCheckingAvailability(true);
        console.log('Frontend Debug: Checking availability for rental:', id, 'from', startDate, 'to', endDateString); // DEBUG
        const res = await axios.get(`http://localhost:5000/api/bookings/rental/check-availability`, {
          params: { rentalId: id, startDate, endDate: endDateString }
        });
        console.log('Frontend Debug: Availability API response:', res.data); // DEBUG
        if (mounted) {
          setAvailability(res.data || { available: true, conflicts: [] });
          console.log('Frontend Debug: Final availability state:', res.data || { available: true, conflicts: [] }); // DEBUG
          if (!res.data.available) {
            setDateError('These dates are unavailable - rental already booked');
          } else {
            setDateError('');
          }
        }
      } catch (err) {
        console.error('Availability check failed:', err);
        if (mounted) {
          setAvailability({ available: true, conflicts: [] }); // fail open
        }
      } finally {
        if (mounted) setCheckingAvailability(false);
      }
    };

    const debounceTimer = setTimeout(checkAvailability, 500); // debounce to avoid too many calls
    return () => { mounted = false; clearTimeout(debounceTimer); };
  }, [id, startDate, endDate, calculatedDuration, rental?.maxRentalDuration]); // Add endDate, calculatedDuration, and rental?.maxRentalDuration to dependencies

  const handleViewCart = () => { window.dispatchEvent(new Event('cart:open')); setShowCartPopup(false); };
  const handleCheckout = () => { window.location.href = '/checkout'; };
  const handleContinueShopping = () => { setShowCartPopup(false); };
  if (loading) {
    return <div className={styles.loading}>Loading rental details...</div>;
  }

  if (!rental) {
    return <div className={styles.loading}>Rental not found</div>;
  }

  return (
    <>
          <Navbar />
          <div className={styles.container}>
            <div className={styles.header}>
              <h1>Book Your Dresses</h1>
              <p>Fill in your details to secure your booking</p>
            </div>

            <div className={styles.content}>
              <div className={styles.serviceCard}>
                <div className={styles.imageCarousel}>
                  {images.length > 1 && (
                    <button className={styles.carouselBtn} onClick={() => setSelectedImage((s) => (s === 0 ? images.length - 1 : s - 1))}>&lt;</button>
                  )}

                  <div className={styles.serviceImage}>
                    {images.length > 0 && (
                      <img src={getImageUrl(images[selectedImage])} alt={rental.name} onError={(e)=>{e.target.onerror=null;e.target.src='https://via.placeholder.com/400x300?text=No+Image'}} />
                    )}
                  </div>

                  {images.length > 1 && (
                    <button className={styles.carouselBtn} onClick={() => setSelectedImage((s) => (s === images.length -1 ? 0 : s + 1))}>&gt;</button>
                  )}
                </div>

                <div className={styles.serviceInfo}>
                  <div style={{display:'flex', alignItems:'center', gap:12}}>
                    <h2 style={{margin:0}}>{rental.name}</h2>
                    <button
                      type="button"
                      className={styles.rentalRatingButton}
                      onClick={() => setIsRatingOpen(true)}
                      aria-label="View rental reviews"
                    >
                      <div className={styles.rentalStars}>
                        {(() => {
                          const rating = loadingRating ? 0 : (ratingData.avgStars || 0);
                          const filled = Math.round(Math.max(0, Math.min(5, rating)));
                          return [...Array(5)].map((_, i) => (
                            <FiStar
                              key={i}
                              className={
                                i < filled
                                  ? `${styles.rentalStar} ${styles.rentalStarFilled}`
                                  : `${styles.rentalStar} ${styles.rentalStarEmpty}`
                              }
                            />
                          ));
                        })()} 
                      </div>
                      <span className={styles.rentalReviewCount}>
                        {loadingRating 
                          ? 'Loading ratings...' 
                          : ratingData.count > 0 
                            ? `${ratingData.avgStars}/5 (${ratingData.count} reviews)`
                            : 'No reviews yet'
                        }
                      </span>
                    </button>
                  </div>
                  {(vendorInfo || rental.vendorId) && (
                    <p style={{ marginTop: 8 }}>
                      <strong>Visit Our Store: </strong>
                      <Link to={`/wedding/store/${vendorInfo?._id || rental.vendorId}`} style={{ color: '#c2185b', textDecoration: 'underline' }}>
                        {vendorInfo?.shopName || vendorInfo?.name || 'Store'}
                      </Link>
                    </p>
                  )}

                  <div className={styles.meta}>
                    <span><FiTag /> {rental.category}</span>
                    <span><FiMapPin /> {rental.location || '—'}</span>
                    <span><FiClock /> {rental.duration || 'Flexible'}</span>
                  </div>

                  {rental.color && (
                    <div className={styles.colors}>
                      <strong>Available Color:</strong>
                      <span className={styles.colorBadge}>{rental.color}</span>
                    </div>
                  )}

                  <p className={styles.description}>{rental.description}</p>
                  <div className={styles.price}>
                    {/* Show per day price if no dates selected, else show total price for selected duration */}
                    {(!startDate || !endDate) ? (
                      rental.isOnSale && rental.salePercentage > 0 ? (
                        <>
                          <span style={{textDecoration: 'line-through', color: '#999', marginRight: '8px', fontSize: '1rem'}}>
                            Rs {rental.price}
                          </span>
                          <span style={{color: '#e63946', fontWeight: 'bold', fontSize: '1.5rem'}}>
                            Rs {Math.round(Number(rental.price) - (Number(rental.price) * rental.salePercentage / 100))} / day
                          </span>
                          <span style={{marginLeft: '10px', background: '#e63946', color: 'white', padding: '4px 10px', borderRadius: '5px', fontSize: '0.9rem'}}>
                            {rental.salePercentage}% OFF
                          </span>
                        </>
                      ) : (
                        <span style={{color: '#e63946', fontWeight: 'bold', fontSize: '1.5rem'}}>
                          Rs {rental.price} / day
                        </span>
                      )
                    ) : (
                      rental.isOnSale && rental.salePercentage > 0 ? (
                        <>
                          <span style={{textDecoration: 'line-through', color: '#999', marginRight: '8px', fontSize: '1rem'}}>
                            Rs {rental.price * calculatedDuration}
                          </span>
                          <span style={{color: '#e63946', fontWeight: 'bold', fontSize: '1.5rem'}}>
                            Rs {Math.round(Number(rental.price * calculatedDuration) - (Number(rental.price * calculatedDuration) * rental.salePercentage / 100))}
                          </span>
                          <span style={{marginLeft: '10px', background: '#e63946', color: 'white', padding: '4px 10px', borderRadius: '5px', fontSize: '0.9rem'}}>
                            {rental.salePercentage}% OFF
                          </span>
                        </>
                      ) : (
                        <span style={{color: '#e63946', fontWeight: 'bold', fontSize: '1.5rem'}}>
                          Rs {rental.price * calculatedDuration}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>

                            {(!availability.available && !checkingAvailability) ? (
                              <div className={styles.unavailableMessage} style={{background:'#f3f4f6', color:'#333', border:'1px solid #e5e7eb'}}>
                                <p style={{fontWeight:'bold', color:'#c2185b', fontSize:'1.2rem'}}>Product not available</p>
                                <p style={{fontSize:'1rem'}}>This product has been rented by another customer. It will become available again once they return it.</p>
                                {availability.conflicts && availability.conflicts.length > 0 && availability.conflicts[0].endDate && (
                                  <p style={{fontSize:'1rem', color:'#c2185b', marginTop:'8px'}}>
                                    Expected available date: {(() => {
                                      const endDate = new Date(availability.conflicts[0].endDate);
                                      endDate.setDate(endDate.getDate() + 1);
                                      return endDate.toLocaleDateString();
                                    })()} (after current booking)
                                  </p>
                                )}
                                {availability.conflicts && availability.conflicts.length > 0 && (
                                  <p style={{fontSize:'0.9rem', color:'#6b7280'}}>Conflicts with {availability.conflicts.length} confirmed booking(s).</p>
                                )}
                              </div>
                            ) : (
                              <form className={styles.bookingForm} onSubmit={(e)=>{
                                  e.preventDefault();
                                  // delegate to book now handler (no cart operations)
                                  handleBookNow();
                                }}>
                                <div className={styles.formGroup}>
                                  <label><FiCalendar /> Rental Start Date</label>
                                  <input type="date" value={startDate} onChange={(e) => {
                                    const selectedDate = e.target.value;
                                    setStartDate(selectedDate);
                                    // Also clear endDate if startDate changes to maintain logical consistency
                                    if (endDate && selectedDate > endDate) {
                                      setEndDate('');
                                    }
                                  }} min={todayStr} max={maxAllowedStartDate} />
                                  {new Date(startDate) < new Date(todayStr) && (
                                    <small className={styles.error}>Start date cannot be in the past.</small>
                                  )}
                                  {new Date(startDate) > new Date(maxAllowedStartDate) && (
                                    <small className={styles.error}>Start date cannot be more than {maxFutureBookingDays} days from today.</small>
                                  )}
                                </div>
              
                                <div className={styles.formGroup}>
                                  <label><FiCalendar /> Rental End Date</label>
                                  <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    min={startDate || todayStr} // End date cannot be before start date or today
                                    max={maxAllowedEndDate} // Apply max allowed end date
                                  />
                                  {rental.maxRentalDuration && (
                                    <small>Maximum rental duration: {rental.maxRentalDuration} days</small>
                                  )}
                                </div>
                                {dateError && <span className={styles.error}>{dateError}</span>}
              
                                {/* Availability indicator */}
                                {checkingAvailability && (
                                  <div className={styles.availabilityMessage} style={{color:'#6b7280', fontSize:'0.9rem', marginTop:'0.5rem', padding:'0.5rem', background:'#f3f4f6', borderRadius:'0.5rem'}}>
                                    🔍 Checking availability...
                                  </div>
                                )}
                                {/* If not available and any conflict is confirmed, show Suit Unavailable and disable form */}
                                {!checkingAvailability && startDate && endDate && calculatedDuration > 0 && !availability.available && (
                                  <div className={styles.error} style={{marginTop:'0.5rem', padding:'0.75rem', background:'#fee2e2', border:'1px solid #fca5a5', borderRadius:'0.5rem'}}>
                                    <strong>❌ Suit Unavailable</strong>
                                    <p style={{margin:'0.5rem 0 0 0', fontSize:'0.9rem'}}>
                                      This rental is already confirmed for the selected dates.
                                      {availability.conflicts && availability.conflicts.length > 0 && (
                                        <span> Conflicts with {availability.conflicts.length} confirmed booking(s).</span>
                                      )}
                                    </p>
                                    <p style={{margin:'0.25rem 0 0 0', fontSize:'0.85rem', fontStyle:'italic'}}>
                                      You cannot book this suit for these dates.
                                    </p>
                                  </div>
                                )}
                                {!checkingAvailability && startDate && endDate && calculatedDuration > 0 && availability.available && (
                                  <div style={{color:'#10b981', fontSize:'0.9rem', marginTop:'0.5rem', padding:'0.5rem', background:'#d1fae5', borderRadius:'0.5rem', border:'1px solid #6ee7b7'}}>
                                    ✅ Available for selected dates
                                  </div>
                                )}
              
              
              
                                <div className={styles.formGroup}>
                                  <label><FiUser /> Full Name</label>
                                  <input
                                    type="text"
                                    name="fullName"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    placeholder="Full name"
                                    required
                                  />
                                </div>
              
                                <div className={styles.formGroup}>
                                  <label><FiMail /> Email Address</label>
                                  <input
                                    type="email"
                                    name="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    required
                                  />
                                </div>
              
                                <div className={styles.formGroup}>
                                  <label><FiPhone /> Phone</label>
                                  <input
                                    type="tel"
                                    name="phone"
                                    className={styles.cnicInput}
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="03XXXXXXXXX or 923XXXXXXXXX"
                                    required
                                  />
                                </div>
              
                                <div className={styles.formGroup}>
                                  <label><FiTag /> CNIC</label>
                                  <input
                                    type="text"
                                    name="cnic"
                                    className={styles.cnicInput}
                                    value={cnic}
                                    onChange={(e) => {
                                      let v = e.target.value;
                                      // Remove all non-digit characters
                                      v = v.replace(/\D/g, '');
                                      
                                      // Auto-format: add dashes at positions 5 and 12
                                      // Format: xxxxx-xxxxxxx-x (5 digits, 7 digits, 1 digit)
                                      if (v.length > 12) {
                                        v = v.slice(0, 13); // max 13 digits
                                      }
                                      
                                      let formatted = v;
                                      if (v.length > 5) {
                                        formatted = v.slice(0, 5) + '-' + v.slice(5);
                                      }
                                      if (v.length > 12) {
                                        formatted = v.slice(0, 5) + '-' + v.slice(5, 12) + '-' + v.slice(12);
                                      }
                                      
                                      setCnic(formatted);
                                      
                                      // validate CNIC format 5-7-1 digits
                                      const re = /^\d{5}-\d{7}-\d{1}$/;
                                      if (formatted && !re.test(formatted)) {
                                        if (formatted.replace(/\D/g, '').length === 13) {
                                          setCnicError(''); // complete but checking format
                                        } else {
                                          setCnicError('Invalid CNIC format. Use xxxxx-xxxxxxx-x');
                                        }
                                      } else {
                                        setCnicError('');
                                      }
                                    }}
                                    placeholder="xxxxx-xxxxxxx-x"
                                    maxLength="15"
                                  />
                                  {cnicError && <span className={styles.error}>{cnicError}</span>}
                                </div>
              
                                <button
                                  type="submit"
                                  className={styles.submitBtn}
                                  disabled={!availability.available || checkingAvailability}
                                >
                                  {checkingAvailability ? 'Checking...' : (!availability.available ? 'Suit Unavailable' : 'Book Now')}
                                </button>
                              </form>
                            )}            </div>
          </div>

          {showBookingPopup && (
            <div className={styles.modalOverlay} role="dialog" aria-modal="true" aria-labelledby="booking-modal-title">
              <div className={styles.modalContent} style={{ position: 'relative' }}>
                <button className={styles.closeX} aria-label="Close" onClick={() => setShowBookingPopup(false)}>×</button>
                <h3 id="booking-modal-title" className={styles.modalTitle}>Booking Submitted</h3>
                <p className={styles.modalMessage}>
                  Your booking has been submitted. Please wait for vendor approval.
                </p>
                {createdBooking?.startDate && (
                  <p className={styles.modalMessage}>
                    Date: {new Date(createdBooking.startDate).toLocaleDateString()}
                  </p>
                )}
                <div className={styles.modalActions}>
                  <button className={styles.primaryBtn} onClick={() => { setShowBookingPopup(false); }}>
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Related rentals */}
          {relatedRentals && relatedRentals.length > 0 && (
            <section className={gigStyle.gigsSection} style={{ paddingTop: 30, paddingBottom: 40 }}>
              <div className={gigStyle.container}>
                <h2 className={gigStyle.gigsMainTitle}>More in {rental?.category}</h2>
                <div className={gigStyle.productsGrid}>
                  {relatedRentals.map((gig) => (
                    <div key={gig._id} className={gigStyle.productCard + ' ' + gigStyle.hoverEffect}>
                      <div className={gigStyle.productImageWrapper}>
                        <img src={gig.image || 'https://via.placeholder.com/400x300?text=No+Image'} alt={gig.name} className={gigStyle.productImage} />
                        <div className={gigStyle.quickViewOverlay}>
                          <button type="button" className={gigStyle.quickViewBtn} onClick={() => navigate(`/rental/view-product/${gig._id}`)}>
                            <FaEye /> Quick View
                          </button>
                        </div>
                      </div>

                      <div className={gigStyle.productInfo}>
                        <h4 className={gigStyle.productTitle}>{gig.name}</h4>
                        <div className={gigStyle.priceWrapper}>
                          {gig.isOnSale && gig.salePercentage > 0 ? (
                            <>
                              <span style={{textDecoration: 'line-through', color: '#999', marginRight: '8px'}}>Rs.{gig.price ?? 'N/A'}</span>
                              <span className={gigStyle.currentPrice} style={{color: '#e63946'}}>Rs.{Math.round(Number(gig.price) - (Number(gig.price) * gig.salePercentage / 100))}</span>
                              <span style={{marginLeft: '8px', background: '#e63946', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '0.85rem'}}>{gig.salePercentage}% OFF</span>
                            </>
                          ) : (
                            <span className={gigStyle.currentPrice}>Rs.{gig.price ?? 'N/A'}</span>
                          )}
                        </div>
                        <div className={gigStyle.ratingWrapper}>
                          {gig.location && (
                            <>
                              <span className={gigStyle.locationInline}><FaMapMarkerAlt className={gigStyle.locationIcon} /> {gig.location}</span>
                              <span className={gigStyle.inlineDivider}></span>
                            </>
                          )}
                          <div className={gigStyle.starRating}>{renderSimpleStars(gig.rating)}</div>
                        </div>
                        <div className={gigStyle.cartBtnContainer}>
                          <button type="button" className={gigStyle.addToCartBtn} onClick={() => handleAddToCart(gig._id, 1)}>
                            <FiShoppingCart style={{ marginRight: 6 }} /> Book Now
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          <PopUpAddToCart isOpen={showCartPopup} onClose={() => setShowCartPopup(false)} product={rental} itemType={'Rental'} quantity={quantity} onViewCart={handleViewCart} onCheckout={handleCheckout} onContinueShopping={handleContinueShopping} getImageUrl={getImageUrl} />

          <AppointmentsSidebar />
          <CartSidebar />
          <RentalSidebar />
          <CustomizeSidebar />
          <ViewRating isOpen={isRatingOpen} onClose={() => setIsRatingOpen(false)} product={rental} itemType="rental" />
          <Footer />
        </>
      );
    };

    export default ViewRentalProduct;
