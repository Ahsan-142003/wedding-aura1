import React, { useEffect, useState } from 'react';
import style from './Gigs.module.css';
import { FaMapMarkerAlt, FaStar, FaStarHalfAlt, FaRegStar, FaCalendarAlt } from 'react-icons/fa';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const renderStars = (rating) => {
  const stars = [];
  const fullStars = Math.floor(rating);
  const halfStar = rating % 1 >= 0.5;

  for (let i = 0; i < fullStars; i++) {
    stars.push(<FaStar key={`full-${i}`} className={style.starFull} />);
  }

  if (halfStar) {
    stars.push(<FaStarHalfAlt key="half" className={style.starHalf} />);
  }

  while (stars.length < 5) {
    stars.push(<FaRegStar key={`empty-${stars.length}`} className={style.starEmpty} />);
  }

  return stars;
};

const Gigs = () => {
  const navigate = useNavigate();
  const [gigsData, setGigsData] = useState([]);

  useEffect(() => {
    const fetchGigs = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/services');
        setGigsData(response.data);
      } catch (error) {
        console.error('Error fetching gigs:', error);
      }
    };

    fetchGigs();
  }, []);

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

  const handleBookClick = (gig) => {
    navigate(`/appointment/${gig._id}`, { state: { gig } });
  };

  return (
    <section className={style.gigsSection}>
      <h1 className={style.gigsMainTitle}>OUR LATEST SERVICES</h1>
      <h2 className={style.gigsSubTitle}>Check Our Premium Beauty</h2>
      <div className={style.headerDivider}></div>
      <div className={style.container}>
        <div className={style.productsGrid}>
          {gigsData.map((gig, index) => (
            <div className={style.productCard + ' ' + style.hoverEffect} key={index}>
              <div className={style.productImageWrapper}>
                <img src={getImageUrl(gig.image)} alt={gig.name} className={style.productImage} />
                <div className={style.quickViewOverlay}>
                  <button
                    type="button"
                    className={style.quickViewBtn}
                    onClick={() => handleBookClick(gig)}
                  >
                    <FaCalendarAlt style={{ marginRight: 6 }} /> Book Now
                  </button>
                </div>
              </div>
              <div className={style.productInfo}>
                <h4 className={style.productTitle}>{gig.name}</h4>
                <div className={style.priceWrapper}>
                  <span className={style.currentPrice}>Rs.{gig.price}</span>
                  {gig.location && (
                    <span className={style.discountBadge}>{gig.location}</span>
                  )}
                </div>
                <div className={style.ratingWrapper}>
                  <div className={style.starRating}>{renderStars(gig.rating || 4.5)}</div>
                  <span className={style.reviewCount}>({gig.ratedBy || 120})</span>
                </div>
                <div className={style.cartBtnContainer}>
                  <button
                    type="button"
                    className={style.addToCartBtn}
                    onClick={() => handleBookClick(gig)}
                  >
                    Book Appointment
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Gigs;