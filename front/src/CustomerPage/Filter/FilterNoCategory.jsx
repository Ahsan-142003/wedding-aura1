import React, { useState, useEffect } from 'react';
import styles from './Filter.module.css';

const DEFAULT = {
  types: ['product','service','rental','customize'],
  minPrice: '',
  maxPrice: '',
  location: '',
  minRating: 0,
  sortBy: 'relevance'
};

export default function FilterNoCategory({ initialFilters, onApply, onReset }) {
  const [types] = useState(initialFilters?.types || DEFAULT.types);
  const [minPrice, setMinPrice] = useState(initialFilters?.minPrice || DEFAULT.minPrice);
  const [maxPrice, setMaxPrice] = useState(initialFilters?.maxPrice || DEFAULT.maxPrice);
  const [location, setLocation] = useState(initialFilters?.location || DEFAULT.location);
  const [minRating, setMinRating] = useState(initialFilters?.minRating || DEFAULT.minRating);
  const [sortBy, setSortBy] = useState(initialFilters?.sortBy || DEFAULT.sortBy);
  
  const [expandedSections, setExpandedSections] = useState({
    price: false,
    location: false,
    rating: false,
    sort: false
  });

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Sync with initialFilters when drawer reopens
  useEffect(() => {
    if (initialFilters) {
      setMinPrice(initialFilters.minPrice || DEFAULT.minPrice);
      setMaxPrice(initialFilters.maxPrice || DEFAULT.maxPrice);
      setLocation(initialFilters.location || DEFAULT.location);
      setMinRating(initialFilters.minRating || DEFAULT.minRating);
      setSortBy(initialFilters.sortBy || DEFAULT.sortBy);
    }
  }, [initialFilters]);

  const handleReset = () => {
    setMinPrice(DEFAULT.minPrice);
    setMaxPrice(DEFAULT.maxPrice);
    setLocation(DEFAULT.location);
    setMinRating(DEFAULT.minRating);
    setSortBy(DEFAULT.sortBy);
    if (onReset) onReset();
  };

  const handleApply = () => {
    const filters = {
      types,
      category: '', // No category filter in this version
      minPrice: minPrice === '' ? null : Number(minPrice),
      maxPrice: maxPrice === '' ? null : Number(maxPrice),
      location: location.trim() || null,
      minRating: Number(minRating) || 0,
      sortBy
    };
    if (onApply) onApply(filters);
  };

  return (
    <div className={styles.filterContainer}>
      {/* Price */}
      <div className={styles.filterSection}>
        <button className={styles.sectionHeader} onClick={() => toggleSection('price')}>
          <span>PRICE</span>
          <span className={expandedSections.price ? styles.arrowUp : styles.arrowDown}>›</span>
        </button>
        {expandedSections.price && (
          <div className={styles.sectionContent}>
            <div className={styles.priceRow}>
              <input 
                className={styles.priceInput} 
                type="number" 
                min="0" 
                value={minPrice} 
                onChange={(e) => setMinPrice(e.target.value)} 
                placeholder="Min" 
              />
              <span className={styles.priceDash}>-</span>
              <input 
                className={styles.priceInput} 
                type="number" 
                min="0" 
                value={maxPrice} 
                onChange={(e) => setMaxPrice(e.target.value)} 
                placeholder="Max" 
              />
            </div>
          </div>
        )}
      </div>

      {/* Location */}
      <div className={styles.filterSection}>
        <button className={styles.sectionHeader} onClick={() => toggleSection('location')}>
          <span>LOCATION</span>
          <span className={expandedSections.location ? styles.arrowUp : styles.arrowDown}>›</span>
        </button>
        {expandedSections.location && (
          <div className={styles.sectionContent}>
            <input 
              className={styles.input} 
              value={location} 
              onChange={(e) => setLocation(e.target.value)} 
              placeholder="City or area" 
            />
          </div>
        )}
      </div>

      {/* Rating */}
      <div className={styles.filterSection}>
        <button className={styles.sectionHeader} onClick={() => toggleSection('rating')}>
          <span>RATING</span>
          <span className={expandedSections.rating ? styles.arrowUp : styles.arrowDown}>›</span>
        </button>
        {expandedSections.rating && (
          <div className={styles.sectionContent}>
            <div className={styles.ratingGroup}>
              {[5,4,3,2,1].map(stars => (
                <label key={stars} className={styles.ratingLabel}>
                  <input 
                    type="radio" 
                    name="rating"
                    className={styles.radio}
                    checked={minRating == stars}
                    onChange={() => setMinRating(stars)}
                  />
                  <span className={styles.stars}>
                    {'⭐'.repeat(stars)}
                    <span className={styles.andUp}> & Up</span>
                  </span>
                </label>
              ))}
              <label className={styles.ratingLabel}>
                <input 
                  type="radio" 
                  name="rating"
                  className={styles.radio}
                  checked={minRating == 0}
                  onChange={() => setMinRating(0)}
                />
                <span>Any Rating</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Sort */}
      <div className={styles.filterSection}>
        <button className={styles.sectionHeader} onClick={() => toggleSection('sort')}>
          <span>SORT BY</span>
          <span className={expandedSections.sort ? styles.arrowUp : styles.arrowDown}>›</span>
        </button>
        {expandedSections.sort && (
          <div className={styles.sectionContent}>
            <select className={styles.select} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="relevance">Relevance</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              <option value="rating">Rating</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className={styles.drawerActions}>
        <button type="button" className={styles.removeAllBtn} onClick={handleReset}>
          Remove all
        </button>
        <button type="button" className={styles.applyBtn} onClick={handleApply}>
          Apply
        </button>
      </div>
    </div>
  );
}
