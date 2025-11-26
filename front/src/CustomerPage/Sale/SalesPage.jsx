import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import SalesStyle from './SalesPage.module.css';
import { Navbar } from '../MainPage/Navbar';
import { Footer } from '../MainPage/Footer';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faShoppingCart, faCalendarAlt } from '@fortawesome/free-solid-svg-icons';
import { FaMapMarkerAlt } from 'react-icons/fa';
import AppointmentsSidebar from '../ParlorSide/appointment/AppointmentsSidebar';
import CartSidebar from '../WeddingSide/cart sidebar/cartSidebar';
import RentalSidebar from '../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../Customization Side/customize sidebar/CustomizeSidebar';
import PopUpAddToCart from '../WeddingSide/pop up add  to cart/PopUpAddToCart';

export default function SalesPage() {
  const [salesData, setSalesData] = useState({
    parlorAppointments: [],
    rentalProducts: [],
    customizeProducts: [],
    weddingProducts: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const navigate = useNavigate();
  const [showCartPopup, setShowCartPopup] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartQuantity] = useState(1);

  useEffect(() => {
    const fetchSalesData = async () => {
      try {
        setLoading(true);
        const response = await fetch('http://localhost:5000/api/sales');
        if (!response.ok) {
          throw new Error('Failed to fetch sales data');
        }
        const data = await response.json();
        setSalesData(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSalesData();
  }, []);
  
  const getImageUrl = (url) => {
    if (url && url.startsWith('/')) {
      return `http://localhost:5000${url}`;
    }
    return url;
  };

  const toggleWishlist = (id) => {
    setWishlist(prev => 
      prev.includes(id) 
        ? prev.filter(itemId => itemId !== id)
        : [...prev, id]
    );
  };

  const renderProductCard = (item, type) => {
    let buttonText = 'Add to Cart';
    let buttonIcon = faShoppingCart;
    let quickViewHandler = () => {};
    let buttonHandler = () => {};

    switch (type) {
      case 'parlor':
        buttonText = 'Book Appointment';
        buttonIcon = faCalendarAlt;
        quickViewHandler = () => navigate(`/appointment/${item._id}`, { state: { gig: item } });
        buttonHandler = () => navigate(`/appointment/${item._id}`, { state: { gig: item } });
        break;
      case 'rental':
        buttonText = 'Rent Now';
        buttonIcon = faShoppingCart;
        quickViewHandler = () => navigate(`/rental/view-product/${item._id}`);
        buttonHandler = () => navigate(`/rental/view-product/${item._id}`);
        break;
      case 'customize':
        buttonText = 'Customize Now';
        buttonIcon = faShoppingCart;
        quickViewHandler = () => navigate(`/customize-details/${item._id}`);
        buttonHandler = () => navigate(`/customize-details/${item._id}`);
        break;
      case 'wedding':
        buttonText = 'Add to Cart';
        buttonIcon = faShoppingCart;
        quickViewHandler = () => navigate(`/wedding/view-product/${item._id}`);
        buttonHandler = async () => {
          try {
            const token = localStorage.getItem('token');
            if (!token) {
              navigate('/login');
              return;
            }
            const API_BASE = 'http://localhost:5000';
            await axios.post(
              `${API_BASE}/api/cart/add`,
              { productId: item._id, quantity: cartQuantity },
              { headers: { Authorization: `Bearer ${token}` } }
            );
            window.dispatchEvent(new Event('cart:updated'));
            window.dispatchEvent(new Event('cart:open'));
            setSelectedProduct(item);
            setShowCartPopup(true);
            setTimeout(() => setShowCartPopup(false), 5000);
          } catch (err) {
            const msg = err?.response?.data?.error || err.message;
            alert(`Add to cart failed: ${msg}`);
            console.error('Add to cart failed:', err?.response?.data || err.message);
          }
        };
        break;
      default:
        buttonText = 'View Item';
        buttonIcon = faEye;
    }

    return (
      <div key={item._id} className={SalesStyle.productCard}>
        <button
          type="button"
          className={`${SalesStyle.wishlistBtn} ${wishlist.includes(item._id) ? SalesStyle.active : ''}`}
          onClick={() => toggleWishlist(item._id)}
        >
          <FontAwesomeIcon icon={faHeart} />
        </button>

        <div className={SalesStyle.productImageWrapper}>
          <img src={getImageUrl(item.image)} alt={item.name} className={SalesStyle.productImage} />
          <div className={SalesStyle.quickViewOverlay}>
            <button className={SalesStyle.quickViewBtn} onClick={quickViewHandler}>
              <FontAwesomeIcon icon={faEye} /> Quick View
            </button>
          </div>
        </div>

        <div className={SalesStyle.productInfo}>
          <h4 className={SalesStyle.productTitle}>{item.name}</h4>
          
          <div className={SalesStyle.priceWrapper}>
            <span className={SalesStyle.currentPrice}>Rs.{item.price.toFixed(0)}</span>
            {item.originalPrice && <span className={SalesStyle.originalPrice}>Rs.{item.originalPrice.toFixed(0)}</span>}
            <span className={SalesStyle.discountBadge}>{item.salePercentage}% OFF</span>
          </div>

          <div className={SalesStyle.ratingWrapper}>
            <FaMapMarkerAlt className={SalesStyle.locationIcon} /> {item.location || 'N/A'}
          </div>

          <button className={SalesStyle.addToCartBtn} onClick={buttonHandler}>
            <FontAwesomeIcon icon={buttonIcon} /> {buttonText}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <Navbar />
      <div className={SalesStyle.salesContainer}>
        
        <header className={SalesStyle.grandBanner}>
          <div className={SalesStyle.bannerContent}>
            <h1>Grand Wedding Sale</h1>
            <p>Exclusive deals on our finest products and services for your special day.</p>
          </div>
        </header>

        {loading && <div className={SalesStyle.loading}>Loading...</div>}
        {error && <div className={SalesStyle.error}>{error}</div>}

        {!loading && !error && (
          <>
            {salesData.parlorAppointments && salesData.parlorAppointments.length > 0 && (
              <section className={SalesStyle.categorySection}>
                <div className={SalesStyle.categoryHeader}>
                  <h2 className={SalesStyle.categoryTitle}>Parlor Appointments on Sale</h2>
                  <p className={SalesStyle.categoryDescription}>Book professional beauty services with our expert stylists at a discount.</p>
                </div>
                <div className={SalesStyle.productsGrid}>
                  {salesData.parlorAppointments.map(item => renderProductCard(item, 'parlor'))}
                </div>
              </section>
            )}

            {salesData.rentalProducts && salesData.rentalProducts.length > 0 && (
              <section className={SalesStyle.categorySection}>
                <div className={SalesStyle.categoryHeader}>
                  <h2 className={SalesStyle.categoryTitle}>Rental Products on Sale</h2>
                  <p className={SalesStyle.categoryDescription}>Rent premium outfits and accessories for your special occasions.</p>
                </div>
                <div className={SalesStyle.productsGrid}>
                  {salesData.rentalProducts.map(item => renderProductCard(item, 'rental'))}
                </div>
              </section>
            )}

            {salesData.customizeProducts && salesData.customizeProducts.length > 0 && (
              <section className={SalesStyle.categorySection}>
                <div className={SalesStyle.categoryHeader}>
                  <h2 className={SalesStyle.categoryTitle}>Custom Products on Sale</h2>
                  <p className={SalesStyle.categoryDescription}>Personalized products crafted just for you, now on sale.</p>
                </div>
                <div className={SalesStyle.productsGrid}>
                  {salesData.customizeProducts.map(item => renderProductCard(item, 'customize'))}
                </div>
              </section>
            )}

            {salesData.weddingProducts && salesData.weddingProducts.length > 0 && (
              <section className={SalesStyle.categorySection}>
                <div className={SalesStyle.categoryHeader}>
                  <h2 className={SalesStyle.categoryTitle}>Wedding Products on Sale</h2>
                  <p className={SalesStyle.categoryDescription}>Complete wedding solutions and packages at discounted prices.</p>
                </div>
                <div className={SalesStyle.productsGrid}>
                  {salesData.weddingProducts.map(item => renderProductCard(item, 'wedding'))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
      <PopUpAddToCart
        isOpen={showCartPopup}
        onClose={() => setShowCartPopup(false)}
        product={selectedProduct || {}}
        quantity={cartQuantity}
        onViewCart={() => {
          window.dispatchEvent(new Event('cart:open'));
          setShowCartPopup(false);
        }}
        onCheckout={() => { navigate('/wedding/checkout'); }}
        onContinueShopping={() => setShowCartPopup(false)}
        getImageUrl={(u) => getImageUrl(u)}
      />
      <AppointmentsSidebar />
      <CartSidebar />
      <RentalSidebar />
      <CustomizeSidebar />
      <Footer />
    </>
  );
}