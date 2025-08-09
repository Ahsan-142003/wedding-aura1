import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import style from './ParlorServices.module.css';

const ParlorServices = () => {
  const scrollRef = useRef(null);

  const services = [
    { 
      title: "Henna", 
      subtitle: "Traditional Designs", 
      image: require('../assets/images/hena.jpg'), 
    },
    { 
      title: "Bridal Makeup", 
      subtitle: "Complete Package", 
      image: require('../assets/images/bridalMakeup.jpg'), 
    },
    { 
      title: "Facial", 
      subtitle: "Luxury Treatments", 
      image: require('../assets/images/facial.jpg'), 
    },
    { 
      title: "Hair Treatment", 
      subtitle: "Styling & Care", 
      image: require('../assets/images/HairTreatment.jpg'), 
    },
    { 
      title: "Nail Art", 
      subtitle: "Creative Designs", 
      image: require('../assets/images/nailart.webp'), 
    },
    { 
      title: "Groom Makeup", 
      subtitle: "Complete Grooming", 
      image: require('../assets/images/groommakeup.jpg'), 
    },
    { 
      title: "Manicure", 
      subtitle: "Complete Manicure", 
      image: require('../assets/images/menicure.jpg'), 
    },
    { 
      title: "Pedicure", 
      subtitle: "Complete Pedicure", 
      image: require('../assets/images/pedicure.jpg'), 
    },
    { 
      title: "Skin Treatment", 
      subtitle: "Complete Skin Treatments", 
      image: require('../assets/images/SkinTreatment.jpg'), 
    }
  ];

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -320, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 320, behavior: 'smooth' });
    }
  };

  return (
    <div className={style.servicesContainer1}>
      <div className={style.servicesHeader1}>
        <h1 className={style.servicesMainTitle}>Our Services</h1>
        <h2 className={style.servicesSubTitle}>Premium Beauty Treatments</h2>
        <div className={style.headerDivider}></div>
      </div>
      
      <div className={style.carouselWrapper}>
        <button className={`${style.scrollButton} ${style.left}`} onClick={scrollLeft}>
          &lt;
        </button>
        
        <div className={style.servicesScroll} ref={scrollRef}>
          {services.map((service, index) => (
            <div key={index} className={style.serviceCardContainer1}>
              <Link
                to={`/services/${encodeURIComponent(service.title)}`}
                className={style.serviceCard1}
              >
                <div className={style.cardImageContainer1}>
                  <img src={service.image} alt={service.title} className={style.cardImage1} />
                </div>
                <div className={style.cardContent1}>
                  <h3>{service.title}</h3>
                  <h4>{service.subtitle}</h4>
                  <div className={style.cardDivider1}></div>
                </div>
              </Link>
            </div>
          ))}
        </div>
        
        <button className={`${style.scrollButton} ${style.right}`} onClick={scrollRight}>
          &gt;
        </button>
      </div>
    </div>
  );
};

export default ParlorServices;
