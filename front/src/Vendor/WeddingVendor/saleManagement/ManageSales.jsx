import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import styles from './ManageSales.module.css';
import Sidebar from '../sidebar/Sidebar';

const ManageSales = () => {
  const [activeTab, setActiveTab] = useState('rental'); // 'product', 'rental', 'customize'
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [editingSale, setEditingSale] = useState({});
  const [selectedItems, setSelectedItems] = useState({}); // map of selected ids
  const [bulkSaleValue, setBulkSaleValue] = useState('');
  const [filterCategory, setFilterCategory] = useState("");
  const [filterMinPrice, setFilterMinPrice] = useState("");
  const [filterMaxPrice, setFilterMaxPrice] = useState("");
  const [filteredRentals, setFilteredRentals] = useState([]);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'table'

  const navigate = useNavigate();

  const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
  const vendorId = vendorInfo ? vendorInfo._id : null;

  useEffect(() => {
    if (activeTab === 'rental') {
      fetchRentals();
    }
  }, [activeTab]);

  useEffect(() => {
    setFilteredRentals(rentals);
  }, [rentals]);

  const fetchRentals = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/rentals?vendorId=${vendorId}`);
      setRentals(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching rentals:', error);
      setMessage('Failed to load rental products');
      setLoading(false);
    }
  };

  // Products (frontend expects product endpoints to exist)
  const [products, setProducts] = useState([]);
  const fetchProducts = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/products?vendorId=${vendorId}`);
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const applySaleProduct = async (productId, salePercentage) => {
    try {
      await axios.put(`http://localhost:5000/api/products/sale/${productId}`, {
        salePercentage: Number(salePercentage),
        isOnSale: salePercentage > 0
      });
      setMessage('Product sale applied successfully!');
      fetchProducts();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error applying product sale:', error);
      setMessage('Failed to apply product sale');
      setTimeout(() => setMessage(''), 3000);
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
    setEditingSale(prev => ({
      ...prev,
      [rentalId]: value
    }));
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
      
      // Clear the editing state for this rental
      setEditingSale(prev => {
        const newState = { ...prev };
        delete newState[rentalId];
        return newState;
      });

      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error applying sale:', error);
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
    } catch (error) {
      console.error('Error removing sale:', error);
      setMessage('Failed to remove sale');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const calculateDiscountedPrice = (price, salePercentage) => {
    return price - (price * salePercentage / 100);
  };

  const applyFilters = () => {
    let filtered = rentals;
    if (filterCategory) {
      filtered = filtered.filter(r => r.category === filterCategory);
    }
    if (filterMinPrice) {
      filtered = filtered.filter(r => Number(r.price) >= Number(filterMinPrice));
    }
    if (filterMaxPrice) {
      filtered = filtered.filter(r => Number(r.price) <= Number(filterMaxPrice));
    }
    setFilteredRentals(filtered);
  };

  const resetFilters = () => {
    setFilterCategory("");
    setFilterMinPrice("");
    setFilterMaxPrice("");
    setFilteredRentals(rentals);
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <Sidebar />
        <div className={styles.content}>
          <div className={styles.loadingContainer}>
            <div className={styles.loader}></div>
            <p>Loading your sales dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Sidebar />
      <div className={styles.content}>
        <div className={styles.header}>
          <h1 className={styles.title}>Manage Sales</h1>
          <p className={styles.subtitle}>Boost your revenue with strategic discounts and promotions</p>
        </div>
        
        {/* Tab Navigation */}
        <div className={styles.tabContainer}>
          <button
            className={`${styles.tab} ${activeTab === 'product' ? styles.activeTab : ''}`}
            onClick={() => { setActiveTab('product'); fetchProducts(); }}
          >
            <span className={styles.tabIcon}>📦</span>
            Product Sales
          </button>
                  <button
                    className={`${styles.tab} ${activeTab === 'rental' ? styles.activeTab : ''}`}
                    onClick={() => setActiveTab('rental')}
                  >
                    <span className={styles.tabIcon}>🏠</span>
                    Rental Sales
                  </button>
                  <button
                    className={`${styles.tab} ${activeTab === 'customize' ? styles.activeTab : ''} ${styles.disabledTab}`}
                    disabled
                    title="Coming Soon"
                  >
                    <span className={styles.tabIcon}>🎨</span>
                    Customization Sales
                    <span className={styles.comingSoon}>Coming Soon</span>
                  </button>
                </div>
                {message && (
                  <div className={`${styles.message} ${message.includes('Failed') ? styles.error : styles.success}`}>
                    <span className={styles.messageIcon}>
                      {message.includes('Failed') ? '⚠️' : '✅'}
                    </span>
                    {message}
                  </div>
                )}
                {/* Rental Sales Content */}
                {activeTab === 'rental' && (
                  <>
                    <div className={styles.filterBar}>
                      <select
                        className={styles.filterSelect}
                        value={filterCategory}
                        onChange={e => setFilterCategory(e.target.value)}
                      >
                        <option value="">All Categories</option>
                        {[...new Set(rentals.map(r => r.category))].map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        className={styles.filterInput}
                        placeholder="Min Price"
                        value={filterMinPrice}
                        onChange={e => setFilterMinPrice(e.target.value)}
                      />
                      <span className={styles.filterDash}>-</span>
                      <input
                        type="number"
                        className={styles.filterInput}
                        placeholder="Max Price"
                        value={filterMaxPrice}
                        onChange={e => setFilterMaxPrice(e.target.value)}
                      />
                      <button className={styles.applyFilterBtn} onClick={applyFilters}>Apply Filters</button>
                      <button className={styles.resetFilterBtn} onClick={resetFilters}>Reset</button>
                      <div className={styles.viewToggleGroup}>
                        <button
                          className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.activeViewBtn : ''}`}
                          onClick={() => setViewMode('grid')}
                          title="Grid View"
                        >
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect x="3" y="3" width="7" height="7" rx="1.5" fill="currentColor"/>
                            <rect x="14" y="3" width="7" height="7" rx="1.5" fill="currentColor"/>
                            <rect x="14" y="14" width="7" height="7" rx="1.5" fill="currentColor"/>
                            <rect x="3" y="14" width="7" height="7" rx="1.5" fill="currentColor"/>
                          </svg>
                        </button>
                        <button
                          className={`${styles.viewBtn} ${viewMode === 'table' ? styles.activeViewBtn : ''}`}
                          onClick={() => setViewMode('table')}
                          title="Table View"
                        >
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect x="3" y="4" width="18" height="3" rx="1" fill="currentColor"/>
                            <rect x="3" y="10" width="18" height="3" rx="1" fill="currentColor"/>
                            <rect x="3" y="16" width="18" height="3" rx="1" fill="currentColor"/>
                          </svg>
                        </button>
                      </div>
                      {/* Right-aligned controls (select-all placed here to avoid layout overflow) */}
                      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
                        {viewMode === 'grid' && (
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
                              className={styles.selectCheckbox}
                            />
                            <span style={{ color: '#fff', fontWeight: 600 }}>Select all</span>
                          </label>
                        )}
                        {/* keep space for view toggles alignment */}
                      </div>

                      {/* Bulk actions (appear when items selected) */}
                      {Object.keys(selectedItems).length > 0 && (
                        <div style={{ marginLeft: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="% OFF"
                            value={bulkSaleValue}
                            onChange={e => setBulkSaleValue(e.target.value)}
                            className={styles.filterInput}
                            style={{ width: 120 }}
                          />
                          <button className={styles.applyFilterBtn} onClick={() => bulkApplyRentals(bulkSaleValue)}>Apply to selected</button>
                          <button className={styles.resetFilterBtn} onClick={() => { setSelectedItems({}); setBulkSaleValue(''); }}>Clear selection ({Object.keys(selectedItems).length})</button>
                        </div>
                      )}
                    </div>
                    {viewMode === 'grid' ? (
                      <div className={styles.rentalGrid}>
                        {filteredRentals.map(rental => (
                          <div key={rental._id} className={styles.rentalCard}>
                            <input
                              type="checkbox"
                              className={styles.selectCheckbox}
                              style={{ position: 'absolute', top: 12, right: 12, zIndex: 5 }}
                              checked={!!selectedItems[rental._id]}
                              onChange={(e) => {
                                setSelectedItems(prev => {
                                  const copy = { ...prev };
                                  if (e.target.checked) copy[rental._id] = true; else delete copy[rental._id];
                                  return copy;
                                });
                              }}
                            />
                            <div className={styles.imageContainer}>
                              <img
                                src={`http://localhost:5000${rental.image}`}
                                alt={rental.name}
                                className={styles.rentalImage}
                              />
                              {rental.isOnSale && (
                                <span className={styles.saleBadge}>{rental.salePercentage}% OFF</span>
                              )}
                            </div>
                            <div className={styles.productInfo}>
                              <h4 className={styles.productTitle}>{rental.name}</h4>
                              <div className={styles.priceWrapper}>
                                {rental.isOnSale && rental.salePercentage > 0 ? (
                                  <>
                                    <span className={styles.currentPrice}>Rs.{Math.round(rental.price - (rental.price * rental.salePercentage / 100))}</span>
                                    <span className={styles.originalPrice}>Rs.{rental.price}</span>
                                    <span className={styles.discountBadge}>{rental.salePercentage}% OFF</span>
                                  </>
                                ) : (
                                  <span className={styles.currentPrice}>Rs.{rental.price}</span>
                                )}
                              </div>
                              <div className={styles.saleControls}>
                                <div className={styles.inputGroup}>
                                  <label>Sale Percentage</label>
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    placeholder="Enter % OFF"
                                    value={editingSale[rental._id] !== undefined ? editingSale[rental._id] : (rental.isOnSale ? rental.salePercentage : '')}
                                    onChange={(e) => handleSaleChange(rental._id, e.target.value)}
                                    className={styles.saleInput}
                                  />
                                </div>
                                <div className={styles.buttonGroup}>
                                  <button
                                    onClick={() => applySale(rental._id)}
                                    className={styles.applyBtn}
                                  >
                                    Apply Sale
                                  </button>
                                  {rental.isOnSale && (
                                    <button
                                      onClick={() => removeSale(rental._id)}
                                      className={styles.removeBtn}
                                    >
                                      Remove Sale
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className={styles.rentalTableWrapper}>
                        <table className={styles.rentalTable}>
                          <thead>
                            <tr>
                              <th>
                                <input type="checkbox" onChange={(e) => {
                                  if (e.target.checked) {
                                    const all = {};
                                    filteredRentals.forEach(r => all[r._id] = true);
                                    setSelectedItems(all);
                                  } else {
                                    setSelectedItems({});
                                  }
                                }} checked={filteredRentals.length > 0 && Object.keys(selectedItems).length === filteredRentals.length} />
                              </th>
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
                              <tr key={rental._id} className={styles.tableRow}>
                                <td className={styles.tableCell}><input type="checkbox" checked={!!selectedItems[rental._id]} onChange={(e) => {
                                      setSelectedItems(prev => {
                                        const copy = { ...prev };
                                        if (e.target.checked) copy[rental._id] = true; else delete copy[rental._id];
                                        return copy;
                                      });
                                }} /></td>
                                <td className={styles.tableCell}><img src={`http://localhost:5000${rental.image}`} alt={rental.name} className={styles.tableImage} /></td>
                                <td className={styles.tableCell}>{rental.name}</td>
                                <td className={styles.tableCell}>{rental.category}</td>
                                <td className={styles.tableCell}>Rs.{rental.price}</td>
                                <td className={styles.tableCell}>
                                  <input type="number" min="0" max="100" className={styles.tableInput}
                                    value={editingSale[rental._id] !== undefined ? editingSale[rental._id] : (rental.isOnSale ? rental.salePercentage : '')}
                                    onChange={(e) => handleSaleChange(rental._id, e.target.value)} />
                                </td>
                                <td className={styles.tableCell}>Rs.{rental.isOnSale ? Math.round(calculateDiscountedPrice(rental.price, rental.salePercentage)) : rental.price}</td>
                                <td className={styles.tableCell}>{rental.stock ?? '-'}</td>
                                <td className={styles.tableCell}>
                                  <button className={styles.applyBtn} onClick={() => applySale(rental._id)}>Apply</button>
                                  {rental.isOnSale && <button className={styles.removeBtn} onClick={() => removeSale(rental._id)}>Remove</button>}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}

        {/* Product Sales Content - Disabled */}
        {activeTab === 'product' && (
          <div className={styles.comingSoonContent}>
            <div className={styles.comingSoonIcon}>🚀</div>
            <h3>Product Sales Management</h3>
            <p>We're working hard to bring you product sales management features. Stay tuned!</p>
          </div>
        )}

        {/* Customization Sales Content - Disabled */}
        {activeTab === 'customize' && (
          <div className={styles.comingSoonContent}>
            <div className={styles.comingSoonIcon}>🎨</div>
            <h3>Customization Sales Management</h3>
            <p>Customization sales features are coming soon to help you boost your business!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageSales;