import React, { useRef, useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import style from './ParlorServices.module.css';

const ParlorServices = () => {

  // Dynamic services categories & counts
  const [serviceCards, setServiceCards] = useState([]); // { title, subtitle, image, items }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Map category -> image + subtitle (fallback if not matched)
  const categoryMeta = {
    'Henna': { subtitle: 'Traditional Designs', image: require('../assets/images/hena.jpg') },
    'Bridal Makeup': { subtitle: 'Complete Package', image: require('../assets/images/bridalMakeup.jpg') },
    'Facial': { subtitle: 'Luxury Treatments', image: require('../assets/images/facial.jpg') },
    'Hair Treatment': { subtitle: 'Styling & Care', image: require('../assets/images/HairTreatment.jpg') },
    'Nail Art': { subtitle: 'Creative Designs', image: require('../assets/images/nailart.webp') },
    'Groom Makeup': { subtitle: 'Complete Grooming', image: require('../assets/images/groommakeup.jpg') },
    'Manicure': { subtitle: 'Complete Manicure', image: require('../assets/images/menicure.jpg') },
    'Pedicure': { subtitle: 'Complete Pedicure', image: require('../assets/images/pedicure.jpg') },
    'Skin Treatment': { subtitle: 'Complete Skin Treatments', image: require('../assets/images/SkinTreatment.jpg') }
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        // Fetch all services (public listing) then aggregate by category
        const res = await axios.get('http://localhost:5000/api/services');
        const all = res.data || [];
        const counts = all.reduce((acc, svc) => {
          const key = (svc.category || 'Other').trim();
          acc[key] = (acc[key] || 0) + 1;
          return acc;
        }, {});
        const cards = Object.keys(counts)
          .sort((a,b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
          .map(cat => {
            const meta = categoryMeta[cat] || { subtitle: 'Beauty Service', image: require('../assets/images/bridalMakeup.jpg') };
            return {
              title: cat,
              subtitle: meta.subtitle,
              image: meta.image,
              items: counts[cat] + '+'
            };
          });
        setServiceCards(cards);
      } catch (err) {
        console.error('Failed to load services', err);
        setError('Failed to load services');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const scrollRef = useRef(null);
  const scrollLeft = () => { if (scrollRef.current) scrollRef.current.scrollBy({ left: -320, behavior: 'smooth' }); };
  const scrollRight = () => { if (scrollRef.current) scrollRef.current.scrollBy({ left: 320, behavior: 'smooth' }); };

  return (
    <div className={style.servicesContainer1}>
      <div className={style.servicesHeader1}>
        <h1 className={style.servicesMainTitle}>Our Services</h1>
        <h2 className={style.servicesSubTitle}>Premium Beauty Treatments</h2>
        <div className={style.headerDivider}></div>
      </div>
      <div className={style.carouselContainer}>
        <button className={`${style.scrollButton} ${style.left}`} onClick={scrollLeft}>&lt;</button>
        <div className={style.servicesScroll} ref={scrollRef}>
          {loading ? (
            <div className={style.loadingPlaceholder}>Loading services...</div>
          ) : error ? (
            <div className={style.errorPlaceholder}>{error}</div>
          ) : serviceCards.length === 0 ? (
            <div className={style.emptyPlaceholder}>No services found</div>
          ) : (
            serviceCards.map((service, index) => (
              <div key={index} className={style.serviceItem}>
                <Link to={`/services/${encodeURIComponent(service.title)}`} className={style.serviceCard1}>
                  <div className={style.cardImageContainer1}>
                    <img src={service.image} alt={service.title} className={style.cardImage1} loading="lazy" />
                    <span className={style.itemsBadge}>{service.items}</span>
                  </div>
                  <div className={style.cardContent1}>
                    <h3>{service.title}</h3>
                    <h4>{service.subtitle}</h4>
                    <div className={style.cardDivider1}></div>
                  </div>
                </Link>
              </div>
            ))
          )}
        </div>
        <button className={`${style.scrollButton} ${style.right}`} onClick={scrollRight}>&gt;</button>
      </div>
    </div>
  );
};

export default ParlorServices;
