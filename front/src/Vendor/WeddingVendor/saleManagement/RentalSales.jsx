import React, { useState, useEffect } from 'react';
import axios from 'axios';
import styles from './RentalSales.module.css';
import TopLayout from '../sidebar/TopLayout';

const RentalSales = ({ onBack, showTopLayout }) => {
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [editingSale, setEditingSale] = useState({});
  const [selectedItems, setSelectedItems] = useState({});
  const [bulkSaleValue, setBulkSaleValue] = useState('');
  const [filterCategory, setFilterCategory] = useState("");
  const [filterMinPrice, setFilterMinPrice] = useState("");
  const [filterMaxPrice, setFilterMaxPrice] = useState("");
  const [filteredRentals, setFilteredRentals] = useState([]);
  const [viewMode, setViewMode] = useState('grid');

  const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
  const vendorId = vendorInfo ? vendorInfo._id : null;

  const getImageUrl = (image) => {
    if (!image) return 'https://i.pravatar.cc/80';
    let img = image;
    if (Array.isArray(img)) img = img[0];
    if (typeof img !== 'string') return 'https://i.pravatar.cc/80';
    if (img.startsWith('http') || img.startsWith('data:')) return img;
    return img.startsWith('/') ? `http://localhost:5000${img}` : `http://localhost:5000/${img}`;
  };

  useEffect(() => { fetchRentals(); }, []);
  useEffect(() => { setFilteredRentals(rentals); }, [rentals]);

  const fetchRentals = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/rentals?vendorId=${vendorId}`);
      setRentals(res.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setMessage('Failed to load rentals');
      setLoading(false);
    }
  };

  const bulkApplyRentals = async (salePercent) => {
    const ids = Object.keys(selectedItems);
    if (!salePercent || isNaN(Number(salePercent))) {
      setMessage('Enter a valid sale percentage for bulk apply');
      setTimeout(() => setMessage(''), 3000);
      return;
    }
    for (const id of ids) {
      try {
        await axios.put(`http://localhost:5000/api/rentals/sale/${id}`, {
          salePercentage: Number(salePercent),
          isOnSale: Number(salePercent) > 0
        });
      } catch (err) {
        console.error('Bulk apply error for', id, err);
      }
    }
    setMessage('Bulk sale applied');
    fetchRentals();
    setSelectedItems({});
    setBulkSaleValue('');
    setTimeout(() => setMessage(''), 3000);
  };

  const handleSaleChange = (rentalId, value) => {
    setEditingSale(prev => ({ ...prev, [rentalId]: value }));
  };

  const applySale = async (rentalId) => {
    const salePercentage = editingSale[rentalId] || 0;
    if (salePercentage < 0 || salePercentage > 100) {
      setMessage('Sale percentage must be between 0 and 100');
      return;
    }
    try {
      await axios.put(`http://localhost:5000/api/rentals/sale/${rentalId}`, {
        salePercentage: Number(salePercentage),
        isOnSale: salePercentage > 0
      });
      setMessage('Sale applied successfully!');
      fetchRentals();
      setEditingSale(prev => { const n = { ...prev }; delete n[rentalId]; return n; });
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error(err);
      setMessage('Failed to apply sale');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const removeSale = async (rentalId) => {
    try {
      await axios.put(`http://localhost:5000/api/rentals/remove-sale/${rentalId}`);
      setMessage('Sale removed successfully!');
      fetchRentals();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error(err);
      setMessage('Failed to remove sale');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const calculateDiscountedPrice = (price, salePercentage) => price - (price * salePercentage / 100);

  const applyFilters = () => {
    let filtered = rentals;
    if (filterCategory) filtered = filtered.filter(r => r.category === filterCategory);
    if (filterMinPrice) filtered = filtered.filter(r => Number(r.price) >= Number(filterMinPrice));
    if (filterMaxPrice) filtered = filtered.filter(r => Number(r.price) <= Number(filterMaxPrice));
    setFilteredRentals(filtered);
  };

  const resetFilters = () => {
    setFilterCategory(""); setFilterMinPrice(""); setFilterMaxPrice(""); setFilteredRentals(rentals);
  };

  if (loading) return (
    <div className={styles.loadingState}>
      <div className={styles.loadingSpinner}></div>
      <p>Loading rentals...</p>
    </div>
  );

  return (
    <div>
      {showTopLayout !== false && (
        <TopLayout title="Rental Sales" subtitle="Manage rental inventory and seasonal discounts" />
      )}

      {message && <div className={styles.message}>{message}</div>}

      <div className={styles.filterSection}>
        <div className={styles.filterControls}>
          <select className={styles.filterDropdown} value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
            <option value="">All Categories</option>
            {[...new Set(rentals.map(r => r.category))].map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
          <div className={styles.priceFilter}>
            <input type="number" className={styles.filterField} placeholder="Min Price" value={filterMinPrice} onChange={e => setFilterMinPrice(e.target.value)} />
            <span className={styles.priceSeparator}>-</span>
            <input type="number" className={styles.filterField} placeholder="Max Price" value={filterMaxPrice} onChange={e => setFilterMaxPrice(e.target.value)} />
          </div>
          <button className={styles.filterApply} onClick={applyFilters}>Apply</button>
          <button className={styles.filterReset} onClick={resetFilters}>Reset</button>
        </div>

        <div className={styles.viewOptions}>
          <div className={styles.viewToggle}>
            <button
              className={`${styles.viewButton} ${viewMode === 'grid' ? styles.viewButtonActive : ''}`}
              onClick={() => setViewMode('grid')}
              title="Grid view"
              aria-label="Grid view"
            >
              {/* Grid icon: 4 squares */}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="3" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" fill="currentColor" />
              </svg>
            </button>
            <button
              className={`${styles.viewButton} ${viewMode === 'table' ? styles.viewButtonActive : ''}`}
              onClick={() => setViewMode('table')}
              title="Table view"
              aria-label="Table view"
            >
              {/* Table/list icon: three horizontal lines */}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="4" width="18" height="2" rx="1" fill="currentColor" />
                <rect x="3" y="10" width="18" height="2" rx="1" fill="currentColor" />
                <rect x="3" y="16" width="18" height="2" rx="1" fill="currentColor" />
              </svg>
            </button>
          </div>
          {viewMode === 'grid' && (
            <label className={styles.selectAll}>
              <input
                type="checkbox"
                checked={filteredRentals.length > 0 && Object.keys(selectedItems).length === filteredRentals.length}
                onChange={(e) => {
                  if (e.target.checked) {
                    const all = {};
                    filteredRentals.forEach(r => all[r._id] = true);
                    setSelectedItems(all);
                  } else {
                    setSelectedItems({});
                  }
                }}
                className={styles.checkboxInput}
              />
              <span>Select all</span>
            </label>
          )}
        </div>
      </div>

      {Object.keys(selectedItems).length > 0 && (
        <div className={styles.bulkActionBar}>
          <div className={styles.bulkInfo}>
            <span className={styles.bulkCount}>{Object.keys(selectedItems).length} selected</span>
            <button className={styles.bulkClear} onClick={() => { setSelectedItems({}); setBulkSaleValue(''); }}>Clear</button>
          </div>
          <div className={styles.bulkForm}>
            <input type="number" min="0" max="100" placeholder="Discount %" value={bulkSaleValue} onChange={e => setBulkSaleValue(e.target.value)} className={styles.bulkInput} />
            <button className={styles.bulkSubmit} onClick={() => bulkApplyRentals(bulkSaleValue)}>Apply</button>
          </div>
        </div>
      )}

      {viewMode === 'grid' ? (
        <div className={styles.productsGrid}>
          {filteredRentals.length > 0 ? filteredRentals.map(rental => (
            <div key={rental._id} className={styles.productCard}>
              <input type="checkbox" className={styles.cardCheckbox} checked={!!selectedItems[rental._id]} onChange={e => setSelectedItems(prev => { const copy = { ...prev }; if (e.target.checked) copy[rental._id] = true; else delete copy[rental._id]; return copy; })} />
              <div className={styles.cardImageContainer}>
                <img src={getImageUrl(rental.image)} alt={rental.name} className={styles.cardImage} />
                {rental.isOnSale && <span className={styles.saleTag}>{rental.salePercentage}% OFF</span>}
              </div>
              <div className={styles.cardContent}>
                <h4 className={styles.cardTitle}>{rental.name}</h4>
                <div className={styles.priceContainer}>
                  {rental.isOnSale && rental.salePercentage > 0 ? (
                    <>
                      <span className={styles.discountedPrice}>Rs.{Math.round(calculateDiscountedPrice(rental.price, rental.salePercentage))}</span>
                      <span className={styles.originalPrice}>Rs.{rental.price}</span>
                      <span className={styles.discountLabel}>{rental.salePercentage}% OFF</span>
                    </>
                  ) : (
                    <span className={styles.currentPrice}>Rs.{rental.price}</span>
                  )}
                </div>
                <div className={styles.saleManagement}>
                  <div className={styles.saleInputGroup}><label>Sale Percentage</label>
                    <input type="number" min="0" max="100" placeholder="Enter % OFF" value={editingSale[rental._id] !== undefined ? editingSale[rental._id] : (rental.isOnSale ? rental.salePercentage : '')} onChange={e => handleSaleChange(rental._id, e.target.value)} className={styles.percentageInput} />
                  </div>
                  <div className={styles.actionButtons}>
                    <button onClick={() => applySale(rental._id)} className={styles.applyButton}>Apply Sale</button>
                    {rental.isOnSale && <button onClick={() => removeSale(rental._id)} className={styles.removeButton}>Remove Sale</button>}
                  </div>
                </div>
              </div>
            </div>
          )) : (
            <div className={styles.emptyResults}><div className={styles.emptyIcon}>📊</div><h3>No rentals found</h3><p>Try adjusting filters or add rentals</p></div>
          )}
        </div>
      ) : (
        <div className={styles.productsTable}>
          {filteredRentals.length > 0 ? (
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th><input type="checkbox" onChange={e => { if (e.target.checked) { const all = {}; filteredRentals.forEach(r => all[r._id] = true); setSelectedItems(all); } else { setSelectedItems({}); } }} checked={filteredRentals.length > 0 && Object.keys(selectedItems).length === filteredRentals.length} /></th>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Sale %</th>
                  <th>Discounted</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRentals.map(rental => (
                  <tr key={rental._id}>
                    <td><input type="checkbox" checked={!!selectedItems[rental._id]} onChange={e => setSelectedItems(prev => { const copy = { ...prev }; if (e.target.checked) copy[rental._id] = true; else delete copy[rental._id]; return copy; })} /></td>
                    <td><img src={getImageUrl(rental.image)} alt={rental.name} className={styles.tableImage} /></td>
                    <td>{rental.name}</td>
                    <td>{rental.category}</td>
                    <td>Rs.{rental.price}</td>
                    <td><input type="number" min="0" max="100" className={styles.tableInput} value={editingSale[rental._id] !== undefined ? editingSale[rental._id] : (rental.isOnSale ? rental.salePercentage : '')} onChange={e => handleSaleChange(rental._id, e.target.value)} /></td>
                    <td>Rs.{rental.isOnSale ? Math.round(calculateDiscountedPrice(rental.price, rental.salePercentage)) : rental.price}</td>
                    <td>{rental.stock ?? '-'}</td>
                    <td><button className={styles.tableApply} onClick={() => applySale(rental._id)}>Apply</button>{rental.isOnSale && <button className={styles.tableRemove} onClick={() => removeSale(rental._id)}>Remove</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className={styles.emptyResults}><div className={styles.emptyIcon}>📊</div><h3>No rentals found</h3><p>Try adjusting filters or add rentals</p></div>
          )}
        </div>
      )}
    </div>
  );
};

export default RentalSales;
