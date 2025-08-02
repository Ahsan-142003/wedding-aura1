import React, { useEffect, useState } from 'react';
import AppointmentsSidebar from '../appointment/AppointmentsSidebar';
import { useParams, useNavigate } from 'react-router-dom';
import { FaMapMarkerAlt, FaStar, FaStarHalfAlt, FaRegStar, FaCalendarAlt } from 'react-icons/fa';
import { ParlorNavbar } from '../home/ParlorNavbar';
import ParlorFooter from '../home/ParlorFooter';
import styles from './ServiceDetailsPage.module.css';
import defaultImage from '../assets/images/bridalMakeup.jpg';

const renderStars = (rating) => {
  const stars = [];
  const fullStars = Math.floor(rating);
  const halfStar = rating % 1 >= 0.5;

  for (let i = 0; i < fullStars; i++) stars.push(<FaStar key={`full-${i}`} className={styles.starFull} />);
  if (halfStar) stars.push(<FaStarHalfAlt key="half" className={styles.starHalf} />);
  while (stars.length < 5) stars.push(<FaRegStar key={`empty-${stars.length}`} className={styles.starEmpty} />);
  return stars;
};

const ServiceDetailsPage = () => {
  const { category } = useParams();
  const [gigsData, setGigsData] = useState([]);
  const [image, setImage] = useState(defaultImage);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/services/category/${category}`);
        const data = await res.json();
        setGigsData(data);
      } catch (err) {
        console.error('Failed to fetch services:', err);
      }
    };

    const bannerMap = {
      'Bridal Makeup': require('../assets/images/bridalMakeup.jpg'),
      'Groom Makeup': require('../assets/images/groommakeup.jpg'),
      'Hair Treatment': require('../assets/images/HairTreatment.jpg'),
      'Facial': require('../assets/images/facial.jpg'),
      'Henna': require('../assets/images/hena.jpg'),
      'Nail Art': require('../assets/images/nailart.webp'),
      'Manicure': require('../assets/images/menicure.jpg'),
      'Pedicure': require('../assets/images/pedicure.jpg'),
      'Skin Treatment': require('../assets/images/SkinTreatment.jpg'),
    };
    setImage(bannerMap[decodeURIComponent(category)] || defaultImage);
    fetchServices();
  }, [category]);

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

  const handleBookClick = (gig) => {
    navigate(`/appointment/${gig._id}`, { state: { gig } });
  };

  return (
    <div>
      <ParlorNavbar />

      <section className={styles.heroBanner}>
  <div
    className={styles.heroBackground}
    style={{ backgroundImage: `url(${image})` }}
  >
    <div className={styles.heroOverlay}>
      <h1>{decodeURIComponent(category)}</h1>
      <p>Explore our premium {decodeURIComponent(category)} services</p>
    </div>
  </div>
</section>


      <section className={styles.gigsSection}>
        
       
        <div className={styles.container}>
          <div className={styles.gigsGrid}>
            {gigsData.map((gig, index) => (
              <div className={styles.gigCard} key={index}>
                <div className={styles.gigImageWrapper}>
                  <img src={getImageUrl(gig.image)} alt={gig.name} className={styles.gigImage} />
                  <div className={styles.hoverOverlay} onClick={() => handleBookClick(gig)}>
                    <FaCalendarAlt className={styles.overlayIcon} />
                    <span className={styles.overlayText}>Book Now</span>
                  </div>
                </div>
                <div className={styles.gigDetails}>
                  <h3 className={styles.serviceName}>{gig.name}</h3>
                  <p className={styles.priceLocation}>
                    <span className={styles.price}>Rs {gig.price}</span>
                    <span className={styles.separator}> | </span>
                    <FaMapMarkerAlt className={styles.locationIcon} />
                    <span>{gig.location}</span>
                  </p>
                  <div className={styles.ratingContainer}>
                    {renderStars(gig.rating || 4.5)}
                    <span className={styles.ratingCount}>({gig.ratedBy || 120})</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ParlorFooter />
      <AppointmentsSidebar />
    </div>
  );
};

export default ServiceDetailsPage;
