import React, { useState, useEffect } from 'react';
import axios from 'axios';
import AppointmentsSidebar from '../appointment/AppointmentsSidebar';
import styles from './ParlorHome.module.css';
import homeStyles from '../../MainPage/Home.module.css';
import ParlorServices from './ParlorServices';
import Gigs from './Gigs';
import { Navbar as MainNavbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
// Correct RentalSidebar import path (previously pointed to customization sidebar)
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';
import Filter from '../../Filter/Filter';

export const ParlorHome = () => {
  const [darkMode, setDarkMode] = useState(false);

  // Service categories for filter
  const [serviceCats, setServiceCats] = useState([]);
  const [catsLoading, setCatsLoading] = useState(true);

  // Filter state
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState([]);
  const [currentFilters, setCurrentFilters] = useState({
    types: ['service'],
    category: '',
    minPrice: '',
    maxPrice: '',
    location: '',
    minRating: 0,
    sortBy: 'relevance'
  });

  // Sync dark mode with Navbar (no index.css changes)
  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') setDarkMode(true);
    const handler = (e) => {
      if (e && e.detail && typeof e.detail.dark === 'boolean') {
        setDarkMode(e.detail.dark);
      }
    };
    window.addEventListener('themeChange', handler);
    return () => window.removeEventListener('themeChange', handler);
  }, []);

  // Fetch service categories for filter dropdown
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCatsLoading(true);
        const res = await axios.get('http://localhost:5000/api/category/public/service-categories-with-count');
        const list = res.data || [];
        // Map to format expected by Filter component: { name, ... }
        const formatted = list.map(c => ({ 
          name: c.name, 
          subtitle: c.subtitle,
          count: c.count 
        }));
        setServiceCats(formatted);
      } catch (err) {
        console.error('Failed to load service categories for filter:', err);
        setServiceCats([]);
      } finally {
        setCatsLoading(false);
      }
    };
    fetchCategories();
  }, []);

  // Handle individual chip removal
  const handleRemoveChip = (chipKey) => {
    let updatedFilters = { ...currentFilters };
    
    if (chipKey.startsWith('type-')) {
      const typeToRemove = chipKey.replace('type-', '');
      updatedFilters.types = currentFilters.types.filter(t => t !== typeToRemove);
      if (updatedFilters.types.length === 0) {
        updatedFilters.types = ['service'];
      }
    } else if (chipKey === 'category') {
      updatedFilters.category = '';
    } else if (chipKey === 'minPrice') {
      updatedFilters.minPrice = '';
    } else if (chipKey === 'maxPrice') {
      updatedFilters.maxPrice = '';
    } else if (chipKey === 'location') {
      updatedFilters.location = '';
    } else if (chipKey === 'rating') {
      updatedFilters.minRating = 0;
    } else if (chipKey === 'sort') {
      updatedFilters.sortBy = 'relevance';
    }
    
    setCurrentFilters(updatedFilters);
    
    // Regenerate chips
    const newChips = generateChipsFromFilters(updatedFilters);
    setActiveFilters(newChips);
  };

  // Generate chips from filter values
  const generateChipsFromFilters = (filters) => {
    const chips = [];
    
    if (filters.category) {
      chips.push({ 
        key: 'category', 
        label: filters.category, 
        remove: () => handleRemoveChip('category') 
      });
    }
    
    if (filters.minPrice !== '' && filters.minPrice !== null) {
      chips.push({ 
        key: 'minPrice', 
        label: `Min: Rs.${filters.minPrice}`, 
        remove: () => handleRemoveChip('minPrice') 
      });
    }
    
    if (filters.maxPrice !== '' && filters.maxPrice !== null) {
      chips.push({ 
        key: 'maxPrice', 
        label: `Max: Rs.${filters.maxPrice}`, 
        remove: () => handleRemoveChip('maxPrice') 
      });
    }
    
    if (filters.location && filters.location.trim()) {
      chips.push({ 
        key: 'location', 
        label: filters.location, 
        remove: () => handleRemoveChip('location') 
      });
    }
    
    if (filters.minRating > 0) {
      chips.push({ 
        key: 'rating', 
        label: `${filters.minRating}⭐ & Up`, 
        remove: () => handleRemoveChip('rating') 
      });
    }
    
    if (filters.sortBy !== 'relevance') {
      const sortLabels = {
        price_low: 'Price: Low to High',
        price_high: 'Price: High to Low',
        rating: 'Top Rated',
        newest: 'Newest'
      };
      chips.push({ 
        key: 'sort', 
        label: sortLabels[filters.sortBy] || filters.sortBy, 
        remove: () => handleRemoveChip('sort') 
      });
    }
    
    return chips;
  };

  return (
    <>
      <div className={`${styles.content} ${darkMode ? 'darkMode' : ''}`}>
        <MainNavbar />

        {/* Hero Section */}
        <section className={`${styles.hero} ${styles['hero-main']}`}>
          <h1>Transform Your Beauty</h1>
          <p>Discover premium beauty services for your special day</p>
          <button type="button" className={styles['cta-button']}>
            Book Appointment
          </button>
        </section>

        {/* Parlor Services */}
        <ParlorServices />

        {/* Gigs Section with Filter Controls */}
        <Gigs 
          filters={currentFilters}
          filterButton={
            <div className={homeStyles.filterButtonWrapper}>
              <button className={homeStyles.filterButton} onClick={() => setFilterOpen(true)}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                FILTER
              </button>
              
              {/* Sort By Dropdown */}
              <select 
                className={homeStyles.sortBySelect}
                value={currentFilters.sortBy || 'relevance'}
                onChange={(e) => {
                  const newSort = e.target.value;
                  const updatedFilters = { ...currentFilters, sortBy: newSort };
                  setCurrentFilters(updatedFilters);
                  const chips = generateChipsFromFilters(updatedFilters);
                  setActiveFilters(chips);
                }}
              >
                <option value="relevance">Sort By: Relevance</option>
                <option value="price_low">Price: Low to High</option>
                <option value="price_high">Price: High to Low</option>
                <option value="rating">Rating</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          }
          activeFiltersSection={
            activeFilters.length > 0 && (
              <div className={homeStyles.activeFiltersSection}>
                <div className={homeStyles.activeFiltersChips}>
                  {activeFilters.map(filter => (
                    <div key={filter.key} className={homeStyles.filterChip}>
                      <span>{filter.label}</span>
                      <button 
                        type="button" 
                        className={homeStyles.chipRemove} 
                        onClick={filter.remove}
                        aria-label="Remove filter"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <button type="button" className={homeStyles.removeAllLink} onClick={() => {
                  setActiveFilters([]);
                  setCurrentFilters({
                    types: ['service'],
                    category: '',
                    minPrice: '',
                    maxPrice: '',
                    location: '',
                    minRating: 0,
                    sortBy: 'relevance'
                  });
                }}>
                  REMOVE ALL
                </button>
              </div>
            )
          }
          filterDrawer={
            filterOpen && (
              <>
                <div className={homeStyles.filterOverlay} onClick={() => setFilterOpen(false)} />
                <div className={homeStyles.filterDrawer}>
                  <div className={homeStyles.filterDrawerHeader}>
                    <h3>Filter</h3>
                    <button className={homeStyles.closeBtn} onClick={() => setFilterOpen(false)}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                    </button>
                  </div>
                  <div className={homeStyles.filterDrawerContent}>
                    <Filter
                      productCats={[]}
                      serviceCats={serviceCats}
                      initialFilters={currentFilters}
                      onApply={(filters) => {
                        setCurrentFilters(filters);
                        const chips = generateChipsFromFilters(filters);
                        setActiveFilters(chips);
                        setFilterOpen(false);
                      }}
                      onReset={() => {
                        setActiveFilters([]);
                        setCurrentFilters({
                          types: ['service'],
                          category: '',
                          minPrice: '',
                          maxPrice: '',
                          location: '',
                          minRating: 0,
                          sortBy: 'relevance'
                        });
                      }}
                    />
                  </div>
                </div>
              </>
            )
          }
        />
      </div>

  <Footer />
  <AppointmentsSidebar />
  <CartSidebar />
  <RentalSidebar />
  <CustomizeSidebar />
    </>
  );
};