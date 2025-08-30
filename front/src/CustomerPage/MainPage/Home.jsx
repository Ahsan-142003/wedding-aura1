// Home.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faShoppingCart, faCalendarAlt, faMapMarkerAlt, faStar } from '@fortawesome/free-solid-svg-icons';
import styles from './Home.module.css';

const Home = () => {
  const [products, setProducts] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Sample appointments data
  const sampleAppointments = [
    { id: 1, service: 'Bridal Makeup', vendor: 'Luxury Bridals', date: '15 Oct 2023', time: '10:00 AM', status: 'Confirmed' },
    { id: 2, service: 'Hair Styling', vendor: 'Glamour Studio', date: '20 Oct 2023', time: '2:30 PM', status: 'Pending' },
    { id: 3, service: 'Facial Treatment', vendor: 'Skin Care Center', date: '25 Oct 2023', time: '11:15 AM', status: 'Confirmed' },
    { id: 4, service: 'Mehndi Art', vendor: 'Henna Masters', date: '28 Oct 2023', time: '4:00 PM', status: 'Completed' }
  ];

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/products');
        setProducts(res.data || []);
        setAppointments(sampleAppointments);
      } catch (e) {
        console.error('Failed to load products', e);
        setError('Failed to load products');
        // Use sample products if API fails
        setProducts([
          { _id: 1, name: 'Bridal Jewelry Set', price: '249', image: '/placeholder-jewelry.jpg', location: 'Lahore' },
          { _id: 2, name: 'Wedding Veil', price: '89', image: '/placeholder-veil.jpg', location: 'Karachi' },
          { _id: 3, name: 'Bridal Bouquet', price: '120', image: '/placeholder-bouquet.jpg', location: 'Islamabad' },
          { _id: 4, name: 'Groom\'s Boutonniere', price: '35', image: '/placeholder-boutonniere.jpg', location: 'Rawalpindi' },
          { _id: 5, name: 'Wedding Invitations', price: '150', image: '/placeholder-invitations.jpg', location: 'Faisalabad' },
          { _id: 6, name: 'Bridal Shoes', price: '180', image: '/placeholder-shoes.jpg', location: 'Multan' }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const getImageUrl = (path) => {
    if (!path) return '/placeholder-product.jpg';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

  const handleAddToCart = async (item) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }
      await axios.post(
        'http://localhost:5000/api/cart/add',
        { productId: item._id, quantity: 1 },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Refresh cart UI globally
      window.dispatchEvent(new Event('cart:updated'));
      alert('Product added to cart!');
    } catch (err) {
      const msg = err?.response?.data?.error || err.message;
      alert(`Add to cart failed: ${msg}`);
      console.error('Add to cart failed:', err?.response?.data || err.message);
    }
  };

  const handleQuickView = (item) => {
    if (!item?._id) return;
    navigate(`/wedding/view-product/${item._id}`);
  };

  const toggleWishlist = (id) => setWishlist((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  if (loading) return <div className={styles.loading}>Loading...</div>;
  if (error) return <div className={styles.error}>{error}</div>;

  return (
    <div className={styles.homeContainer}>
      {/* Hero Section */}
      <section className={styles.heroSection}>
        <div className={styles.heroContent}>
          <div className={styles.heroText}>
            <h1 className={styles.heroTitle}>Your Perfect Wedding Experience Starts Here</h1>
            <p className={styles.heroDesc}>Book appointments with top parlors and discover exquisite wedding products from trusted vendors</p>
            <div className={styles.heroCta}>
              <button className={styles.ctaPrimary}>Book Appointment</button>
              <button className={styles.ctaSecondary}>Shop Products</button>
            </div>
          </div>
          <div className={styles.heroImage}>
            <img src="/hero-wedding.jpg" alt="Happy couple" className={styles.heroImg} />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className={styles.statsSection}>
        <div className={styles.statsContainer}>
          <div className={styles.statItem}>
            <h3 className={styles.statNumber}>500+</h3>
            <p className={styles.statLabel}>Verified Vendors</p>
          </div>
          <div className={styles.statItem}>
            <h3 className={styles.statNumber}>10,000+</h3>
            <p className={styles.statLabel}>Happy Couples</p>
          </div>
          <div className={styles.statItem}>
            <h3 className={styles.statNumber}>2,500+</h3>
            <p className={styles.statLabel}>Wedding Products</p>
          </div>
          <div className={styles.statItem}>
            <h3 className={styles.statNumber}>100+</h3>
            <p className={styles.statLabel}>Cities</p>
          </div>
        </div>
      </section>

      {/* Appointments Section */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Your Appointments</h2>
          <a href="#" className={styles.viewAllLink}>View All</a>
        </div>
        <div className={styles.appointmentsGrid}>
          {appointments.map(appointment => (
            <div key={appointment.id} className={styles.appointmentCard}>
              <div className={styles.appointmentHeader}>
                <h3 className={styles.serviceName}>{appointment.service}</h3>
                <span className={`${styles.statusBadge} ${styles[appointment.status.toLowerCase()]}`}>
                  {appointment.status}
                </span>
              </div>
              <p className={styles.vendorName}>{appointment.vendor}</p>
              <div className={styles.appointmentDateTime}>
                <FontAwesomeIcon icon={faCalendarAlt} className={styles.dateIcon} />
                <span>{appointment.date} at {appointment.time}</span>
              </div>
              <div className={styles.appointmentActions}>
                <button className={styles.actionBtn}>Details</button>
                <button className={styles.actionBtnOutline}>Reschedule</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Products Section */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Featured Wedding Products</h2>
          <a href="#" className={styles.viewAllLink}>View All</a>
        </div>
        <div className={styles.productsGrid}>
          {products.map((item) => (
            <div key={item._id} className={`${styles.productCard} ${styles.hoverEffect}`}>
              {/* Wishlist Button */}
              <button
                type="button"
                className={`${styles.wishlistBtn} ${wishlist.includes(item._id) ? styles.activeWishlist : ''}`}
                onClick={() => toggleWishlist(item._id)}
              >
                <FontAwesomeIcon icon={faHeart} />
              </button>

              {/* Product Image */}
              <div className={styles.productImageWrapper}>
                <img
                  src={getImageUrl(item.image)}
                  alt={item.name}
                  className={styles.productImage}
                  loading="lazy"
                />
                {/* Quick View Overlay */}
                <div className={styles.quickViewOverlay}>
                  <button
                    className={styles.quickViewBtn}
                    onClick={() => handleQuickView(item)}
                  >
                    <FontAwesomeIcon icon={faEye} /> Quick View
                  </button>
                </div>
              </div>

              {/* Product Info */}
              <div className={styles.productInfo}>
                <h4 className={styles.productTitle}>{item.name}</h4>

                {/* Price Section with 20% OFF */}
                <div className={styles.priceWrapper}>
                  {(() => {
                    const original = Number(item.price) || 0;
                    const discounted = Math.round(original * 0.8);
                    return (
                      <>
                        <span className={styles.currentPrice}>Rs.{discounted}</span>
                        {original > 0 && (
                          <span className={styles.originalPrice}>Rs.{original}</span>
                        )}
                        <span className={styles.discountBadge}>20% OFF</span>
                      </>
                    );
                  })()}
                </div>

                {/* Location + Rating */}
                <div className={styles.ratingWrapper}>
                  <span className={styles.locationInline}>
                    <FontAwesomeIcon icon={faMapMarkerAlt} className={styles.locationIcon} /> {item.location || '—'}
                  </span>
                  <span className={styles.inlineDivider}></span>
                  <div className={styles.starRating}>
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className={styles.emptyStar}>★</span>
                    ))}
                  </div>
                  <span className={styles.reviewCount}>(0)</span>
                </div>

                {/* Add to Cart Button */}
                <div className={styles.cartBtnContainer}>
                  <button
                    className={styles.addToCartBtn}
                    onClick={() => handleAddToCart(item)}
                  >
                    <FontAwesomeIcon icon={faShoppingCart} /> Add to Cart
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className={styles.ctaSection}>
        <div className={styles.ctaContainer}>
          <h2 className={styles.ctaTitle}>Ready for Your Special Day?</h2>
          <p className={styles.ctaText}>Join thousands of couples who have planned their perfect wedding with us</p>
          <div className={styles.ctaButtons}>
            <button className={styles.ctaPrimary}>Find Vendors</button>
            <button className={styles.ctaSecondary}>Explore Products</button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;