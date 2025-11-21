import React, { useState, useEffect } from 'react';
import filterNoCatStyle from './FilterNoCategory.module.css';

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
      minPrice: minPrice === '' ? '' : minPrice,
      maxPrice: maxPrice === '' ? '' : maxPrice,
      location: location.trim() || '',
      minRating: Number(minRating) || 0,
      sortBy
    };
    if (onApply) onApply(filters);
  };

  return (
    <div className={filterNoCatStyle.filterNoCatContainer}>
      {/* Price */}
      <div className={filterNoCatStyle.filterNoCatSection}>
        <button className={filterNoCatStyle.filterNoCatSectionHeader} onClick={() => toggleSection('price')}>
          <span>PRICE</span>
          <span className={expandedSections.price ? filterNoCatStyle.filterNoCatArrowUp : filterNoCatStyle.filterNoCatArrowDown}>›</span>
        </button>
        {expandedSections.price && (
          <div className={filterNoCatStyle.filterNoCatSectionContent}>
            <div className={filterNoCatStyle.filterNoCatPriceRow}>
              <input 
                className={filterNoCatStyle.filterNoCatPriceInput} 
                type="number" 
                min="0" 
                value={minPrice} 
                onChange={(e) => setMinPrice(e.target.value)} 
                placeholder="Min" 
              />
              <span className={filterNoCatStyle.filterNoCatPriceDash}>-</span>
              <input 
                className={filterNoCatStyle.filterNoCatPriceInput} 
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
      <div className={filterNoCatStyle.filterNoCatSection}>
        <button className={filterNoCatStyle.filterNoCatSectionHeader} onClick={() => toggleSection('location')}>
          <span>LOCATION</span>
          <span className={expandedSections.location ? filterNoCatStyle.filterNoCatArrowUp : filterNoCatStyle.filterNoCatArrowDown}>›</span>
        </button>
        {expandedSections.location && (
          <div className={filterNoCatStyle.filterNoCatSectionContent}>
            <input 
              className={filterNoCatStyle.filterNoCatInput} 
              value={location} 
              onChange={(e) => setLocation(e.target.value)} 
              placeholder="City or area" 
            />
          </div>
        )}
      </div>

      {/* Rating */}
      <div className={filterNoCatStyle.filterNoCatSection}>
        <button className={filterNoCatStyle.filterNoCatSectionHeader} onClick={() => toggleSection('rating')}>
          <span>RATING</span>
          <span className={expandedSections.rating ? filterNoCatStyle.filterNoCatArrowUp : filterNoCatStyle.filterNoCatArrowDown}>›</span>
        </button>
        {expandedSections.rating && (
          <div className={filterNoCatStyle.filterNoCatSectionContent}>
            <div className={filterNoCatStyle.filterNoCatRatingGroup}>
              {[5,4,3,2,1].map(stars => (
                <label key={stars} className={filterNoCatStyle.filterNoCatRatingLabel}>
                  <input 
                    type="radio" 
                    name="rating"
                    className={filterNoCatStyle.filterNoCatRadio}
                    checked={minRating == stars}
                    onChange={() => setMinRating(stars)}
                  />
                  <span className={filterNoCatStyle.filterNoCatStars}>
                    {'⭐'.repeat(stars)}
                    <span className={filterNoCatStyle.filterNoCatAndUp}> & Up</span>
                  </span>
                </label>
              ))}
              <label className={filterNoCatStyle.filterNoCatRatingLabel}>
                <input 
                  type="radio" 
                  name="rating"
                  className={filterNoCatStyle.filterNoCatRadio}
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
      <div className={filterNoCatStyle.filterNoCatSection}>
        <button className={filterNoCatStyle.filterNoCatSectionHeader} onClick={() => toggleSection('sort')}>
          <span>SORT BY</span>
          <span className={expandedSections.sort ? filterNoCatStyle.filterNoCatArrowUp : filterNoCatStyle.filterNoCatArrowDown}>›</span>
        </button>
        {expandedSections.sort && (
          <div className={filterNoCatStyle.filterNoCatSectionContent}>
            <select className={filterNoCatStyle.filterNoCatSelect} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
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
      <div className={filterNoCatStyle.filterNoCatDrawerActions}>
        <button type="button" className={filterNoCatStyle.filterNoCatRemoveAllBtn} onClick={handleReset}>
          Remove all
        </button>
        <button type="button" className={filterNoCatStyle.filterNoCatApplyBtn} onClick={handleApply}>
          Apply
        </button>
      </div>
    </div>
  );
}