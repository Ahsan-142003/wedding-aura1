import React, { useState, useEffect } from 'react';
import styles from './ParlorManageSales.module.css';
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';
import axios from 'axios';
import { useLocation } from 'react-router-dom';

const ParlorManageSales = () => {
  const location = useLocation();
  const [page, setPage] = useState(null); // null or 'service'
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // Initialize from localStorage immediately to prevent flashing
    const saved = localStorage.getItem('vendorDarkMode');
    return saved === 'true';
  });

  // Theme management - consistent with other components
  useEffect(() => {
    console.log('ParlorManageSales mounted with theme:', isDarkMode ? 'dark' : 'light');
    
    const applyTheme = () => {
      // Remove both possible classes first to ensure clean state
      document.body.classList.remove('vendorDarkMode', 'darkMode');
      
      if (isDarkMode) {
        document.body.classList.add('vendorDarkMode');
        localStorage.setItem('vendorDarkMode', 'true');
      } else {
        localStorage.setItem('vendorDarkMode', 'false');
      }
    };
    applyTheme();
  }, [isDarkMode]);

  const handleThemeToggle = () => {
    setIsDarkMode(prev => {
      const newMode = !prev;
      console.log('ParlorManageSales theme toggled:', newMode ? 'dark' : 'light');
      return newMode;
    });
  };

  useEffect(() => {
    if (location && location.state && Object.prototype.hasOwnProperty.call(location.state, 'page')) {
      setPage(location.state.page === 'landing' ? null : location.state.page);
    }
  }, [location]);

  return (
    <div className={`${styles.salesDashboard} ${isDarkMode ? styles.darkMode : ''}`}>
      <Sidebar isDarkMode={isDarkMode} />
      <div className={styles.salesContent}>
        <TopLayout 
          onThemeToggle={handleThemeToggle} 
          isDarkMode={isDarkMode} 
          onRefresh={() => window.location.reload()} 
          title={page === 'service' ? 'Service Sales' : 'Manage Sales'} 
          subtitle={page === 'service' ? 'Apply sales and discounts to your services' : 'Manage sales and promotions'} 
        />

        {!page && (
          <div className={styles.salesTabs}>
            <button className={styles.salesTab} onClick={() => setPage('service')}>
              <span className={styles.tabEmoji}>🎨</span>
              Service Sales
            </button>
          </div>
        )}

        {page === 'service' && (
          <ParlorServiceSales onBack={() => setPage(null)} />
        )}
      </div>
    </div>
  );
};

export default ParlorManageSales;


/* Embedded ParlorServiceSales component - merged into this file to keep ManageSales single-file */
function ParlorServiceSales({ onBack }) {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [editingSale, setEditingSale] = useState({});
  const [selectedItems, setSelectedItems] = useState({});
  const [bulkSaleValue, setBulkSaleValue] = useState('');
  const [filterCategory, setFilterCategory] = useState("");
  const [filterMinPrice, setFilterMinPrice] = useState("");
  const [filterMaxPrice, setFilterMaxPrice] = useState("");
  const [filteredServices, setFilteredServices] = useState([]);
  const [viewMode, setViewMode] = useState('grid');

  const vendorInfo = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('vendorInfo') || 'null') : null;
  const vendorId = vendorInfo ? vendorInfo._id : null;

  useEffect(() => { fetchServices(); }, []);
  useEffect(() => { setFilteredServices(services); }, [services]);

  const fetchServices = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/services?vendorId=${vendorId}`);
      setServices(res.data || []);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setMessage('Failed to load services');
      setLoading(false);
    }
  };

  const bulkApplyServices = async (salePercent) => {
    const ids = Object.keys(selectedItems);
    if (!salePercent || isNaN(Number(salePercent))) {
      setMessage('Enter a valid sale percentage for bulk apply');
      setTimeout(() => setMessage(''), 3000);
      return;
    }
    for (const id of ids) {
      try {
        await axios.put(`http://localhost:5000/api/services/sale/${id}`, {
          salePercentage: Number(salePercent),
          isOnSale: Number(salePercent) > 0
        });
      } catch (err) {
        console.error('Bulk apply error for', id, err);
      }
    }
    setMessage('Bulk sale applied');
    fetchServices();
    setSelectedItems({});
    setBulkSaleValue('');
    setTimeout(() => setMessage(''), 3000);
  };

  const handleSaleChange = (serviceId, value) => {
    setEditingSale(prev => ({ ...prev, [serviceId]: value }));
  };

  const applySale = async (serviceId) => {
    const salePercentage = editingSale[serviceId] || 0;
    if (salePercentage < 0 || salePercentage > 100) {
      setMessage('Sale percentage must be between 0 and 100');
      return;
    }
    try {
      await axios.put(`http://localhost:5000/api/services/sale/${serviceId}`, {
        salePercentage: Number(salePercentage),
        isOnSale: salePercentage > 0
      });
      setMessage('Sale applied successfully!');
      fetchServices();
      setEditingSale(prev => { const n = { ...prev }; delete n[serviceId]; return n; });
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error(err);
      setMessage('Failed to apply sale');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const removeSale = async (serviceId) => {
    try {
      await axios.put(`http://localhost:5000/api/services/remove-sale/${serviceId}`);
      setMessage('Sale removed successfully!');
      fetchServices();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error(err);
      setMessage('Failed to remove sale');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const calculateDiscountedPrice = (price, salePercentage) => price - (price * salePercentage / 100);

  const applyFilters = () => {
    let filtered = services;
    if (filterCategory) filtered = filtered.filter(p => p.category === filterCategory);
    if (filterMinPrice) filtered = filtered.filter(p => Number(p.price ?? 0) >= Number(filterMinPrice));
    if (filterMaxPrice) filtered = filtered.filter(p => Number(p.price ?? 0) <= Number(filterMaxPrice));
    setFilteredServices(filtered);
  };

  const resetFilters = () => {
    setFilterCategory(""); setFilterMinPrice(""); setFilterMaxPrice(""); setFilteredServices(services);
  };

  if (loading) return (
    <div className={styles.loadingState}>
      <div className={styles.loadingSpinner}></div>
      <p>Loading services...</p>
    </div>
  );

  return (
    <div>
      {message && <div className={styles.message}>{message}</div>}

      <div className={styles.filterSection}>
        <div className={styles.filterControls}>
          <select className={styles.filterDropdown} value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
            <option value="">All Categories</option>
            {[...new Set(services.map(p => p.category))].map(cat => <option key={cat} value={cat}>{cat}</option>)}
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
            <button className={`${styles.viewButton} ${viewMode === 'grid' ? styles.viewButtonActive : ''}`} onClick={() => setViewMode('grid')} title="Grid view" aria-label="Grid view">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="3" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" fill="currentColor" />
              </svg>
            </button>
            <button className={`${styles.viewButton} ${viewMode === 'table' ? styles.viewButtonActive : ''}`} onClick={() => setViewMode('table')} title="Table view" aria-label="Table view">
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
                checked={filteredServices.length > 0 && Object.keys(selectedItems).length === filteredServices.length}
                onChange={(e) => {
                  if (e.target.checked) {
                    const all = {};
                    filteredServices.forEach(p => all[p._id] = true);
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
            <button className={styles.bulkSubmit} onClick={() => bulkApplyServices(bulkSaleValue)}>Apply</button>
          </div>
        </div>
      )}

      {viewMode === 'grid' ? (
        <div className={styles.productsGrid}>
          {filteredServices.length > 0 ? filteredServices.map(service => (
            <div key={service._id} className={styles.productCard}>
              <input type="checkbox" className={styles.cardCheckbox} checked={!!selectedItems[service._id]} onChange={e => setSelectedItems(prev => { const copy = { ...prev }; if (e.target.checked) copy[service._id] = true; else delete copy[service._id]; return copy; })} />
              <div className={styles.cardImageContainer}>
                <img src={`http://localhost:5000${service.image}`} alt={service.name} className={styles.cardImage} />
                {service.isOnSale && <span className={styles.saleTag}>{service.salePercentage}% OFF</span>}
              </div>
              <div className={styles.cardContent}>
                <h4 className={styles.cardTitle}>{service.name}</h4>
                <div className={styles.priceContainer}>
                  {service.isOnSale && service.salePercentage > 0 ? (
                    <>
                      <span className={styles.discountedPrice}>Rs.{Math.round(calculateDiscountedPrice(service.price ?? 0, service.salePercentage))}</span>
                      <span className={styles.originalPrice}>Rs.{service.price ?? 0}</span>
                      <span className={styles.discountLabel}>{service.salePercentage}% OFF</span>
                    </>
                  ) : (
                    <span className={styles.currentPrice}>Rs.{service.price ?? 0}</span>
                  )}
                </div>
                <div className={styles.saleManagement}>
                  <div className={styles.saleInputGroup}><label>Sale Percentage</label>
                    <input type="number" min="0" max="100" placeholder="Enter % OFF" value={editingSale[service._id] !== undefined ? editingSale[service._id] : (service.isOnSale ? service.salePercentage : '')} onChange={e => handleSaleChange(service._id, e.target.value)} className={styles.percentageInput} />
                  </div>
                  <div className={styles.actionButtons}>
                    <button onClick={() => applySale(service._id)} className={styles.applyButton}>Apply Sale</button>
                    {service.isOnSale && <button onClick={() => removeSale(service._id)} className={styles.removeButton}>Remove Sale</button>}
                  </div>
                </div>
              </div>
            </div>
          )) : (
            <div className={styles.emptyResults}><div className={styles.emptyIcon}>💇‍♀️</div><h3>No services found</h3><p>Try adjusting filters or add services</p></div>
          )}
        </div>
      ) : (
        <div className={styles.productsTable}>
          {filteredServices.length > 0 ? (
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th><input type="checkbox" onChange={e => { if (e.target.checked) { const all = {}; filteredServices.forEach(p => all[p._id] = true); setSelectedItems(all); } else { setSelectedItems({}); } }} checked={filteredServices.length > 0 && Object.keys(selectedItems).length === filteredServices.length} /></th>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Sale %</th>
                  <th>Discounted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredServices.map(service => (
                  <tr key={service._id}>
                    <td><input type="checkbox" checked={!!selectedItems[service._id]} onChange={e => setSelectedItems(prev => { const copy = { ...prev }; if (e.target.checked) copy[service._id] = true; else delete copy[service._id]; return copy; })} /></td>
                    <td><img src={`http://localhost:5000${service.image}`} alt={service.name} className={styles.tableImage} /></td>
                    <td>{service.name}</td>
                    <td>{service.category}</td>
                    <td>Rs.{service.price ?? 0}</td>
                    <td><input type="number" min="0" max="100" className={styles.tableInput} value={editingSale[service._id] !== undefined ? editingSale[service._id] : (service.isOnSale ? service.salePercentage : '')} onChange={e => handleSaleChange(service._id, e.target.value)} /></td>
                    <td>Rs.{service.isOnSale ? Math.round(calculateDiscountedPrice(service.price ?? 0, service.salePercentage)) : (service.price ?? 0)}</td>
                    <td><button className={styles.tableApply} onClick={() => applySale(service._id)}>Apply</button>{service.isOnSale && <button className={styles.tableRemove} onClick={() => removeSale(service._id)}>Remove</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className={styles.emptyResults}><div className={styles.emptyIcon}>💇‍♀️</div><h3>No services found</h3><p>Try adjusting filters or add services</p></div>
          )}
        </div>
      )}
    </div>
  );
}
