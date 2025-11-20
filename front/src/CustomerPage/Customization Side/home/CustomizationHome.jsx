import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import styles from './CustomizationHome.module.css';
import parlorStyles from '../../ParlorSide/home/ParlorHome.module.css';
import homeStyles from '../../MainPage/Home.module.css';
import CustomizeGigs from './CustomizeGigs';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import RentalSidebar from '../../RentalSide/rental sidebar/RentalSidebar';
import CustomizeSidebar from '../customize sidebar/CustomizeSidebar';
import Filter from '../../Filter/Filter';

const CustomizationHome = () => {
  const scrollRef = useRef(null);

  // Dynamic customization categories
  const [customCategories, setCustomCategories] = useState([]); // { name, subtitle, imageUrl, count }
  const [catLoading, setCatLoading] = useState(true);
  const [catError, setCatError] = useState('');

  // Filter state
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState([]);
  const [currentFilters, setCurrentFilters] = useState({
    types: ['customize'],
    category: '',
    minPrice: '',
    maxPrice: '',
    location: '',
    minRating: 0,
    sortBy: 'relevance'
  });

  useEffect(() => {
    const load = async () => {
      try {
        setCatLoading(true); setCatError('');
        const res = await axios.get('http://localhost:5000/api/category/public/customization-categories-with-count');
        const list = res.data || [];
        const normalized = list.map(c => ({
          name: c.name,
          subtitle: c.subtitle,
          img: c.imageUrl && c.imageUrl.startsWith('http') ? c.imageUrl : `http://localhost:5000${c.imageUrl}`,
          items: (c.count || 0) + '+'
        }));
        setCustomCategories(normalized);
      } catch (err) {
        console.error('Failed to load customization categories', err);
        setCatError('Failed to load categories');
      } finally {
        setCatLoading(false);
      }
    };
    load();
  }, []);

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

  // Handle individual chip removal
  const handleRemoveChip = (chipKey) => {
    let updatedFilters = { ...currentFilters };
    
    if (chipKey.startsWith('type-')) {
      const typeToRemove = chipKey.replace('type-', '');
      updatedFilters.types = currentFilters.types.filter(t => t !== typeToRemove);
      if (updatedFilters.types.length === 0) {
        updatedFilters.types = ['customize'];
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

  // Placeholder handlers can be added when the UI needs them

  return (
    <div className={styles.customizationHomeWrapper}>
      <Navbar />

      <section className={`${parlorStyles['hero-main']} ${styles.customHero}`}>
        <div className={styles.bannerOverlay}>
          <Container>
            <div className={styles.bannerContent}>
              <h1 className={styles.bannerHeading}>Design Your Perfect Custom Piece</h1>
              <p className={styles.bannerText}>Bespoke designs for every style and budget</p>
              <div className={styles.bannerButtons}>
                <Button className={`${parlorStyles['cta-button']} ${styles.mainActionButton}`}>Start Customizing</Button>
                <Button className={styles.secondaryActionButton}>Browse Templates</Button>
              </div>
            </div>
          </Container>
        </div>
      </section>

      <section className={styles.customCollections}>
        <Container fluid className={styles.fullWidthContainer}>
          <div className={styles.collectionsHeader}>
            <h2 className={styles.collectionsTitle}>Customization Categories</h2>
            <h3 className={styles.collectionsSubtitle}>Choose a base to begin your design</h3>
            <div className={styles.headerDivider}></div>
          </div>

          <div className={styles.carouselContainer}>
            <button 
              className={`${styles.scrollButton} ${styles.scrollLeft}`} 
              onClick={scrollLeft}
            >
              &lt;
            </button>

            <div className={styles.categoriesScroll} ref={scrollRef}>
              {catLoading ? (
                <div className={styles.loadingPlaceholder}>Loading categories...</div>
              ) : catError ? (
                <div className={styles.errorPlaceholder}>{catError}</div>
              ) : customCategories.length === 0 ? (
                <div className={styles.emptyPlaceholder}>No categories found</div>
              ) : (
                customCategories.map((category, index) => (
                  <div key={index} className={styles.categoryItem}>
                    <Link
                      to={`/customize-products/${encodeURIComponent(category.name)}`}
                      state={{ categoryImage: category.img }}
                      className={styles.categoryLink}
                    >
                      <div className={styles.categoryImageBox}>
                        <img 
                          src={category.img} 
                          alt={category.name} 
                          className={styles.categoryImage}
                          loading="lazy"
                          onError={(e)=>{ e.currentTarget.src='http://localhost:5000/uploads/customize/default-placeholder.png'; e.currentTarget.onerror=null; }}
                        />
                        <span className={styles.itemsBadge}>{category.items}</span>
                      </div>
                      <div className={styles.categoryContent}>
                        <h4 className={styles.categoryName}>{category.name}</h4>
                        <p className={styles.categorySubtitle}>{category.subtitle}</p>
                        <div className={styles.categoryDivider}></div>
                      </div>
                    </Link>
                  </div>
                ))
              )}
            </div>

            <button 
              className={`${styles.scrollButton} ${styles.scrollRight}`} 
              onClick={scrollRight}
            >
              &gt;
            </button>
          </div>
        </Container>
      </section>

      <section className={styles.featuredSection}>
        <Container fluid className={styles.wide1400Container}>
          <div className={styles.collectionsHeader}>
            <h2 className={styles.collectionsTitle}>Featured Customizations</h2>
            <h3 className={styles.collectionsSubtitle}>Popular and curated custom pieces</h3>
            <div className={styles.headerDivider}></div>
          </div>

          {/* Filter Button and Active Filters */}
          <div className={homeStyles.filterButtonWrapper} style={{ paddingLeft: '50px', paddingRight: '20px' }}>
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

          {/* Active Filter Chips */}
          {activeFilters.length > 0 && (
            <div className={homeStyles.activeFiltersSection} style={{ paddingLeft: '50px', paddingRight: '20px' }}>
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
                  types: ['customize'],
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
          )}

          {/* Filter Drawer */}
          {filterOpen && (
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
                    productCats={customCategories.map(c => ({ name: c.name, title: c.name }))} 
                    serviceCats={[]}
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
                        types: ['customize'],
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
          )}

          <CustomizeGigs filters={currentFilters} />
        </Container>
      </section>

      <br />
      <br />
  <Footer />
  <AppointmentsSidebar />
  <CartSidebar />
  <RentalSidebar />
  <CustomizeSidebar />
    </div>
  );
};

export default CustomizationHome;