import React, { useState, useEffect } from 'react';
import filterStyle from './Filter.module.css';

const DEFAULT = {
  types: ['product','service','rental','customize'],
  category: '',
  minPrice: '',
  maxPrice: '',
  location: '',
  minRating: 0,
  sortBy: 'relevance'
};

export default function Filter({ productCats = [], serviceCats = [], initialFilters, onApply, onReset, onClose }) {
  const [types, setTypes] = useState(initialFilters?.types || DEFAULT.types);
  const [category, setCategory] = useState(initialFilters?.category || DEFAULT.category);
  const [minPrice, setMinPrice] = useState(initialFilters?.minPrice || DEFAULT.minPrice);
  const [maxPrice, setMaxPrice] = useState(initialFilters?.maxPrice || DEFAULT.maxPrice);
  const [location, setLocation] = useState(initialFilters?.location || DEFAULT.location);
  const [minRating, setMinRating] = useState(initialFilters?.minRating || DEFAULT.minRating);
  const [sortBy, setSortBy] = useState(initialFilters?.sortBy || DEFAULT.sortBy);
  
  const [expandedSections, setExpandedSections] = useState({
    type: false,
    category: false,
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
      setTypes(initialFilters.types || DEFAULT.types);
      setCategory(initialFilters.category || DEFAULT.category);
      setMinPrice(initialFilters.minPrice || DEFAULT.minPrice);
      setMaxPrice(initialFilters.maxPrice || DEFAULT.maxPrice);
      setLocation(initialFilters.location || DEFAULT.location);
      setMinRating(initialFilters.minRating || DEFAULT.minRating);
      setSortBy(initialFilters.sortBy || DEFAULT.sortBy);
    }
  }, [initialFilters]);

  useEffect(() => {
    // keep category in sync (if category list changes)
    if (category) {
      const allCats = [...(productCats || []), ...(serviceCats || [])].map(c => (c.name || c.title || ''));
      if (!allCats.includes(category)) setCategory('');
    }
  }, [productCats, serviceCats]);

  const toggleType = (type) => {
    setTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };

  const handleReset = () => {
    setTypes(DEFAULT.types);
    setCategory(DEFAULT.category);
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
      category,
      minPrice: minPrice === '' ? '' : minPrice,
      maxPrice: maxPrice === '' ? '' : maxPrice,
      location: location.trim() || '',
      minRating: Number(minRating) || 0,
      sortBy
    };
    if (onApply) onApply(filters);
  };

  const categoryOptions = [
    { label: 'All Categories', value: '' },
    ...((types.includes('product') && productCats && productCats.length) ? (productCats.map(c => ({ label: c.name || c.title || 'Unknown', value: c.name || c.title })) ) : []),
    ...((types.includes('service') && serviceCats && serviceCats.length) ? (serviceCats.map(c => ({ label: c.name || c.title || 'Unknown', value: c.name || c.title })) ) : []),
    ...((types.includes('rental') && productCats && productCats.length) ? (productCats.map(c => ({ label: c.name || c.title || 'Unknown', value: c.name || c.title })) ) : []),
    ...((types.includes('customize') && productCats && productCats.length) ? (productCats.map(c => ({ label: c.name || c.title || 'Unknown', value: c.name || c.title })) ) : [])
  ];

  // Get active filters for chips display
  const getActiveFilters = () => {
    const active = [];
    
    // Types that are deselected
    const allTypes = ['product','service','rental','customize'];
    const deselectedTypes = allTypes.filter(t => !types.includes(t));
    if (deselectedTypes.length > 0 && types.length < allTypes.length) {
      types.forEach(t => {
        active.push({ key: `type-${t}`, label: t.charAt(0).toUpperCase() + t.slice(1), remove: () => toggleType(t) });
      });
    }
    
    if (category) {
      active.push({ key: 'category', label: category, remove: () => setCategory('') });
    }
    
    if (minPrice !== '') {
      active.push({ key: 'minPrice', label: `Min: Rs.${minPrice}`, remove: () => setMinPrice('') });
    }
    
    if (maxPrice !== '') {
      active.push({ key: 'maxPrice', label: `Max: Rs.${maxPrice}`, remove: () => setMaxPrice('') });
    }
    
    if (location.trim()) {
      active.push({ key: 'location', label: location, remove: () => setLocation('') });
    }
    
    if (minRating > 0) {
      active.push({ key: 'rating', label: `${minRating}⭐ & Up`, remove: () => setMinRating(0) });
    }
    
    if (sortBy !== 'relevance') {
      const sortLabels = {
        price_low: 'Price: Low to High',
        price_high: 'Price: High to Low',
        rating: 'Top Rated',
        newest: 'Newest'
      };
      active.push({ key: 'sort', label: sortLabels[sortBy] || sortBy, remove: () => setSortBy('relevance') });
    }
    
    return active;
  };

  const activeFilters = getActiveFilters();

  return (
    <>
    <div className={filterStyle.filterStyleContainer}>
      {/* Filter Header with Pink Background and White Text */}
      <div className={filterStyle.filterStyleHeader}>
        <h3 className={filterStyle.filterStyleHeaderTitle}>Filters</h3>
        <button className={filterStyle.filterStyleHeaderCloseBtn} onClick={onClose}>
          ×
        </button>
      </div>

      {/* Category */}
      <div className={filterStyle.filterStyleSection}>
        <button className={filterStyle.filterStyleSectionHeader} onClick={() => toggleSection('category')}>
          <span>CATEGORY</span>
          <span className={expandedSections.category ? filterStyle.filterStyleArrowUp : filterStyle.filterStyleArrowDown}>›</span>
        </button>
        {expandedSections.category && (
          <div className={filterStyle.filterStyleSectionContent}>
            <select className={filterStyle.filterStyleSelect} value={category} onChange={(e) => setCategory(e.target.value)}>
              {categoryOptions.map(opt => (
                <option key={opt.value || 'all'} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Price */}
      <div className={filterStyle.filterStyleSection}>
        <button className={filterStyle.filterStyleSectionHeader} onClick={() => toggleSection('price')}>
          <span>PRICE</span>
          <span className={expandedSections.price ? filterStyle.filterStyleArrowUp : filterStyle.filterStyleArrowDown}>›</span>
        </button>
        {expandedSections.price && (
          <div className={filterStyle.filterStyleSectionContent}>
            <div className={filterStyle.filterStylePriceRow}>
              <input 
                className={filterStyle.filterStylePriceInput} 
                type="number" 
                min="0" 
                value={minPrice} 
                onChange={(e) => setMinPrice(e.target.value)} 
                placeholder="Min" 
              />
              <span className={filterStyle.filterStylePriceDash}>-</span>
              <input 
                className={filterStyle.filterStylePriceInput} 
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
      <div className={filterStyle.filterStyleSection}>
        <button className={filterStyle.filterStyleSectionHeader} onClick={() => toggleSection('location')}>
          <span>LOCATION</span>
          <span className={expandedSections.location ? filterStyle.filterStyleArrowUp : filterStyle.filterStyleArrowDown}>›</span>
        </button>
        {expandedSections.location && (
          <div className={filterStyle.filterStyleSectionContent}>
            <input 
              className={filterStyle.filterStyleInput} 
              value={location} 
              onChange={(e) => setLocation(e.target.value)} 
              placeholder="City or area" 
            />
          </div>
        )}
      </div>

      {/* Rating */}
      <div className={filterStyle.filterStyleSection}>
        <button className={filterStyle.filterStyleSectionHeader} onClick={() => toggleSection('rating')}>
          <span>RATING</span>
          <span className={expandedSections.rating ? filterStyle.filterStyleArrowUp : filterStyle.filterStyleArrowDown}>›</span>
        </button>
        {expandedSections.rating && (
          <div className={filterStyle.filterStyleSectionContent}>
            <div className={filterStyle.filterStyleRatingGroup}>
              {[5,4,3,2,1].map(stars => (
                <label key={stars} className={filterStyle.filterStyleRatingLabel}>
                  <input 
                    type="radio" 
                    name="rating"
                    className={filterStyle.filterStyleRadio}
                    checked={minRating == stars}
                    onChange={() => setMinRating(stars)}
                  />
                  <span className={filterStyle.filterStyleStars}>
                    {'⭐'.repeat(stars)}
                    <span className={filterStyle.filterStyleAndUp}> & Up</span>
                  </span>
                </label>
              ))}
              <label className={filterStyle.filterStyleRatingLabel}>
                <input 
                  type="radio" 
                  name="rating"
                  className={filterStyle.filterStyleRadio}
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
      <div className={filterStyle.filterStyleSection}>
        <button className={filterStyle.filterStyleSectionHeader} onClick={() => toggleSection('sort')}>
          <span>SORT BY</span>
          <span className={expandedSections.sort ? filterStyle.filterStyleArrowUp : filterStyle.filterStyleArrowDown}>›</span>
        </button>
        {expandedSections.sort && (
          <div className={filterStyle.filterStyleSectionContent}>
            <select className={filterStyle.filterStyleSelect} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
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
      <div className={filterStyle.filterStyleDrawerActions}>
        <button type="button" className={filterStyle.filterStyleRemoveAllBtn} onClick={handleReset}>
          Remove all
        </button>
        <button type="button" className={filterStyle.filterStyleApplyBtn} onClick={handleApply}>
          Apply
        </button>
      </div>
    </div>
    
  
    </>
  );
}