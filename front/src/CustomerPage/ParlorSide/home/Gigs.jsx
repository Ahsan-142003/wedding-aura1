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
        <h2 className={style.gigsSubTitle}>Check Our Premium Beauty </h2>
      <div className={style.headerDivider}></div>
      <div className={style.container}>
        <div className={style.gigsGrid}>
          {gigsData.map((gig, index) => (
            <div className={style.gigCard} key={index}>
              <div className={style.gigImageWrapper}>
                <img src={getImageUrl(gig.image)} alt={gig.name} className={style.gigImage} />
                <div className={style.hoverOverlay} onClick={() => handleBookClick(gig)}>
                  <FaCalendarAlt className={style.overlayIcon} />
                  <span className={style.overlayText}>Book Now</span>
                </div>
              </div>

              <div className={style.gigDetails}>
                <h3 className={style.serviceName}>{gig.name}</h3>
                <p className={style.priceLocation}>
                  <span className={style.price}>Rs {gig.price}</span>
                  <span className={style.separator}> | </span>
                  <FaMapMarkerAlt className={style.locationIcon} />
                  <span>{gig.location}</span>
                </p>
                <div className={style.ratingContainer}>
                  {renderStars(gig.rating || 4.5)}
                  <span className={style.ratingCount}>({gig.ratedBy || 120})</span>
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