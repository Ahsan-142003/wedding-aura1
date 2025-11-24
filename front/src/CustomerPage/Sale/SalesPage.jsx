import React, { useState, useEffect } from 'react';
import SalesStyle from './SalesPage.module.css';
import { Navbar } from '../MainPage/Navbar';
import { Footer } from '../MainPage/Footer';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faEye, faShoppingCart, faCalendarAlt } from '@fortawesome/free-solid-svg-icons';
import { FaMapMarkerAlt } from 'react-icons/fa';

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

  useEffect(() => {
    // Simulating API call
    const sampleData = {
      parlorAppointments: [
        { _id: 'pa1', name: "Bridal Makeup Package", price: 15000, description: "Complete bridal makeup with trial session.", image: "https://images.unsplash.com/photo-1596495577881-499b66a87d79?q=80&w=2070&auto=format&fit=crop", isOnSale: true, salePercentage: 15, location: 'Lahore' },
        { _id: 'pa3', name: "Luxury Facial Treatment", price: 3000, description: "Rejuvenating facial with premium skincare products.", image: "https://images.unsplash.com/photo-1600804898289-198c58993a4a?q=80&w=2070&auto=format&fit=crop", isOnSale: true, salePercentage: 20, location: 'Karachi' },
      ],
      rentalProducts: [
        { _id: 'rp1', name: "Designer Lehenga", price: 8000, description: "Heavy embroidered lehenga for weddings.", image: "https://images.unsplash.com/photo-1628178652288-1c4b1a457a4b?q=80&w=1974&auto=format&fit=crop", isOnSale: true, salePercentage: 10, location: 'Islamabad' },
        { _id: 'rp3', name: "Bridal Jewelry Set", price: 12000, description: "Exquisite Kundan jewelry set.", image: "https://images.unsplash.com/photo-1611955379799-b14cf6eb7313?q=80&w=1974&auto=format&fit=crop", isOnSale: true, salePercentage: 15, location: 'Lahore' },
      ],
      customizeProducts: [
        { _id: 'cp2', name: "Personalized Perfume", price: 6800, description: "A custom fragrance crafted for you.", image: "https://images.unsplash.com/photo-1541643600914-78b084683601?q=80&w=1904&auto=format&fit=crop", isOnSale: true, salePercentage: 12, location: 'Faisalabad' },
        { _id: 'cp3', name: "Bespoke Skincare Kit", price: 7500, description: "Skincare products tailored to your skin type.", image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=1932&auto=format&fit=crop", isOnSale: true, salePercentage: 18, location: 'Karachi' },
      ],
      weddingProducts: [
        { _id: 'wp1', name: "Complete Wedding Package", price: 150000, description: "Full wedding services from makeup to styling.", image: "https://images.unsplash.com/photo-1597157639257-76332bcb4035?q=80&w=1974&auto=format&fit=crop", isOnSale: true, salePercentage: 20, location: 'Lahore' },
        { _id: 'wp3', name: "Bridal Party Package", price: 45000, description: "Beauty services for bridesmaids and family.", image: "https://images.unsplash.com/photo-1521571561633-5c33833b7a54?q=80&w=2070&auto=format&fit=crop", isOnSale: true, salePercentage: 15, location: 'Islamabad' },
      ]
    };
    setSalesData(sampleData);
    setLoading(false);
  }, []);

  const calculateDiscountedPrice = (price, salePercentage) => {
    return (price - (price * salePercentage / 100));
  };
  
  const toggleWishlist = (id) => {
    setWishlist(prev => 
      prev.includes(id) 
        ? prev.filter(itemId => itemId !== id)
        : [...prev, id]
    );
  };

  const renderProductCard = (item, type) => {
    const discountedPrice = calculateDiscountedPrice(item.price, item.salePercentage);
    let buttonText = 'Add to Cart';
    let buttonIcon = faShoppingCart;

    switch (type) {
      case 'parlor':
        buttonText = 'Book Appointment';
        buttonIcon = faCalendarAlt;
        break;
      case 'rental':
        buttonText = 'Add to Cart';
        buttonIcon = faShoppingCart;
        break;
      case 'customize':
        buttonText = 'Customize Now';
        buttonIcon = faShoppingCart;
        break;
      case 'wedding':
        buttonText = 'Add to Cart';
        buttonIcon = faShoppingCart;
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
          <img src={item.image} alt={item.name} className={SalesStyle.productImage} />
          <div className={SalesStyle.quickViewOverlay}>
            <button className={SalesStyle.quickViewBtn}>
              <FontAwesomeIcon icon={faEye} /> Quick View
            </button>
          </div>
        </div>

        <div className={SalesStyle.productInfo}>
          <h4 className={SalesStyle.productTitle}>{item.name}</h4>
          
          <div className={SalesStyle.priceWrapper}>
            <span className={SalesStyle.currentPrice}>Rs.{discountedPrice.toFixed(0)}</span>
            <span className={SalesStyle.originalPrice}>Rs.{item.price.toFixed(0)}</span>
            <span className={SalesStyle.discountBadge}>{item.salePercentage}% OFF</span>
          </div>

          <div className={SalesStyle.ratingWrapper}>
            <FaMapMarkerAlt className={SalesStyle.locationIcon} /> {item.location || 'N/A'}
          </div>

          <button className={SalesStyle.addToCartBtn}>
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
            <section className={SalesStyle.categorySection}>
              <div className={SalesStyle.categoryHeader}>
                <h2 className={SalesStyle.categoryTitle}>Parlor Appointments on Sale</h2>
                <p className={SalesStyle.categoryDescription}>Book professional beauty services with our expert stylists at a discount.</p>
              </div>
              <div className={SalesStyle.productsGrid}>
                {salesData.parlorAppointments.map(item => renderProductCard(item, 'parlor'))}
              </div>
            </section>

            <section className={SalesStyle.categorySection}>
              <div className={SalesStyle.categoryHeader}>
                <h2 className={SalesStyle.categoryTitle}>Rental Products on Sale</h2>
                <p className={SalesStyle.categoryDescription}>Rent premium outfits and accessories for your special occasions.</p>
              </div>
              <div className={SalesStyle.productsGrid}>
                {salesData.rentalProducts.map(item => renderProductCard(item, 'rental'))}
              </div>
            </section>

            <section className={SalesStyle.categorySection}>
              <div className={SalesStyle.categoryHeader}>
                <h2 className={SalesStyle.categoryTitle}>Custom Products on Sale</h2>
                <p className={SalesStyle.categoryDescription}>Personalized products crafted just for you, now on sale.</p>
              </div>
              <div className={SalesStyle.productsGrid}>
                {salesData.customizeProducts.map(item => renderProductCard(item, 'customize'))}
              </div>
            </section>

            <section className={SalesStyle.categorySection}>
              <div className={SalesStyle.categoryHeader}>
                <h2 className={SalesStyle.categoryTitle}>Wedding Products on Sale</h2>
                <p className={SalesStyle.categoryDescription}>Complete wedding solutions and packages at discounted prices.</p>
              </div>
              <div className={SalesStyle.productsGrid}>
                {salesData.weddingProducts.map(item => renderProductCard(item, 'wedding'))}
              </div>
            </section>
          </>
        )}
      </div>
      <Footer />
    </>
  );
}

