import React, { useRef, useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import style from './ParlorServices.module.css';
import catStyles from '../../WeddingSide/home/WeddingHome.module.css';
import homeStyles from '../../MainPage/Home.module.css';
import Filter from '../../Filter/Filter';

const ParlorServices = ({ filterButton, activeFiltersSection, filterDrawer }) => {

  // Dynamic services categories & counts (from backend public endpoint)
  const [serviceCards, setServiceCards] = useState([]); // { title, subtitle, imageUrl, count }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        // Fetch consolidated service categories with counts & images from backend
        const res = await axios.get('http://localhost:5000/api/category/public/service-categories-with-count');
        const list = res.data || [];
        const cards = list.map(c => {
          const relative = c.imageUrl || '';
          const normalized = relative.startsWith('http') ? relative : `http://localhost:5000${relative}`;
          return {
            title: c.name,
            subtitle: c.subtitle,
            imageUrl: normalized,
            items: (c.count || 0) + '+'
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

  // sync dark mode via custom event
  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') setDarkMode(true);
    const handler = (e) => {
      if (e && e.detail && typeof e.detail.dark === 'boolean') setDarkMode(e.detail.dark);
    };
    window.addEventListener('themeChange', handler);
    return () => window.removeEventListener('themeChange', handler);
  }, []);

  return (
    <div className={`${style.servicesContainer1} ${darkMode ? 'darkMode' : ''}`}>
      <div className={style.servicesHeader1}>
        <h1 className={style.servicesMainTitle}>Our Services</h1>
        <h2 className={style.servicesSubTitle}>Premium Beauty Treatments</h2>
        <div className={style.headerDivider}></div>
      </div>
      
      {/* Filter Controls */}
      {filterButton}
      {activeFiltersSection}
      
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
              <div key={index} className={catStyles.categoryItem}>
                <Link to={`/services/${encodeURIComponent(service.title)}`} className={catStyles.categoryLink}>
                  <div className={catStyles.categoryImageBox}>
                    <img 
                      src={service.imageUrl} 
                      alt={service.title} 
                      className={catStyles.categoryImage} 
                      loading="lazy" 
                      onError={(e)=>{ e.currentTarget.src = 'http://localhost:5000/uploads/categories/default-placeholder.png'; e.currentTarget.onerror=null; }}
                    />
                    <span className={catStyles.itemsBadge}>{service.items}</span>
                  </div>
                  <div className={catStyles.categoryContent}>
                    <h4 className={catStyles.categoryName}>{service.title}</h4>
                    <p className={catStyles.categorySubtitle}>{service.subtitle}</p>
                    <div className={catStyles.categoryDivider}></div>
                  </div>
                </Link>
              </div>
            ))
          )}
        </div>
        <button className={`${style.scrollButton} ${style.right}`} onClick={scrollRight}>&gt;</button>
      </div>
      
      {/* Filter Drawer */}
      {filterDrawer}
    </div>
  );
};

export default ParlorServices;
