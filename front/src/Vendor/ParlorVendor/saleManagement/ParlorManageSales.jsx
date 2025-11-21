import React, { useState, useEffect } from 'react';
import styles from './ParlorManageSales.module.css';
import serviceStyles from './ParlorServiceSales.module.css';
import Sidebar from '../sidebar/Sidebar';
import axios from 'axios';
import { useLocation } from 'react-router-dom';

const ParlorManageSales = () => {
  const location = useLocation();
  const [page, setPage] = useState(null); // null or 'service'

  useEffect(() => {
    if (location && location.state && Object.prototype.hasOwnProperty.call(location.state, 'page')) {
      setPage(location.state.page === 'landing' ? null : location.state.page);
    }
  }, [location]);

  return (
    <div className={styles.salesDashboard}>
      <Sidebar />
      <div className={styles.salesContent}>
        <div className={styles.salesHeader}>
          <h1 className={styles.salesTitle}>{page === 'service' ? 'Service Sales' : 'Manage Sales'}</h1>
          <p className={styles.salesSubtitle}>Create and manage discounts for your parlor services</p>
        </div>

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
    <div className={serviceStyles.loadingState}>
      <div className={serviceStyles.loadingSpinner}></div>
      <p>Loading services...</p>
    </div>
  );

  return (
    <div>
      {message && <div className={serviceStyles.message}>{message}</div>}

      <div className={serviceStyles.filterSection}>
        <div className={serviceStyles.filterControls}>
          <select className={serviceStyles.filterDropdown} value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
            <option value="">All Categories</option>
            {[...new Set(services.map(p => p.category))].map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
          <div className={serviceStyles.priceFilter}>
            <input type="number" className={serviceStyles.filterField} placeholder="Min Price" value={filterMinPrice} onChange={e => setFilterMinPrice(e.target.value)} />
            <span className={serviceStyles.priceSeparator}>-</span>
            <input type="number" className={serviceStyles.filterField} placeholder="Max Price" value={filterMaxPrice} onChange={e => setFilterMaxPrice(e.target.value)} />
          </div>
          <button className={serviceStyles.filterApply} onClick={applyFilters}>Apply</button>
          <button className={serviceStyles.filterReset} onClick={resetFilters}>Reset</button>
        </div>

        <div className={serviceStyles.viewOptions}>
          <div className={serviceStyles.viewToggle}>
            <button className={`${serviceStyles.viewButton} ${viewMode === 'grid' ? serviceStyles.viewButtonActive : ''}`} onClick={() => setViewMode('grid')} title="Grid view" aria-label="Grid view">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="3" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" fill="currentColor" />
              </svg>
            </button>
            <button className={`${serviceStyles.viewButton} ${viewMode === 'table' ? serviceStyles.viewButtonActive : ''}`} onClick={() => setViewMode('table')} title="Table view" aria-label="Table view">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="4" width="18" height="2" rx="1" fill="currentColor" />
                <rect x="3" y="10" width="18" height="2" rx="1" fill="currentColor" />
                <rect x="3" y="16" width="18" height="2" rx="1" fill="currentColor" />
              </svg>
            </button>
          </div>
          {viewMode === 'grid' && (
            <label className={serviceStyles.selectAll}>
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
                className={serviceStyles.checkboxInput}
              />
              <span>Select all</span>
            </label>
          )}
        </div>
      </div>

      {Object.keys(selectedItems).length > 0 && (
        <div className={serviceStyles.bulkActionBar}>
          <div className={serviceStyles.bulkInfo}>
            <span className={serviceStyles.bulkCount}>{Object.keys(selectedItems).length} selected</span>
            <button className={serviceStyles.bulkClear} onClick={() => { setSelectedItems({}); setBulkSaleValue(''); }}>Clear</button>
          </div>
          <div className={serviceStyles.bulkForm}>
            <input type="number" min="0" max="100" placeholder="Discount %" value={bulkSaleValue} onChange={e => setBulkSaleValue(e.target.value)} className={serviceStyles.bulkInput} />
            <button className={serviceStyles.bulkSubmit} onClick={() => bulkApplyServices(bulkSaleValue)}>Apply</button>
          </div>
        </div>
      )}

      {viewMode === 'grid' ? (
        <div className={serviceStyles.productsGrid}>
          {filteredServices.length > 0 ? filteredServices.map(service => (
            <div key={service._id} className={serviceStyles.productCard}>
              <input type="checkbox" className={serviceStyles.cardCheckbox} checked={!!selectedItems[service._id]} onChange={e => setSelectedItems(prev => { const copy = { ...prev }; if (e.target.checked) copy[service._id] = true; else delete copy[service._id]; return copy; })} />
              <div className={serviceStyles.cardImageContainer}>
                <img src={`http://localhost:5000${service.image}`} alt={service.name} className={serviceStyles.cardImage} />
                {service.isOnSale && <span className={serviceStyles.saleTag}>{service.salePercentage}% OFF</span>}
              </div>
              <div className={serviceStyles.cardContent}>
                <h4 className={serviceStyles.cardTitle}>{service.name}</h4>
                <div className={serviceStyles.priceContainer}>
                  {service.isOnSale && service.salePercentage > 0 ? (
                    <>
                      <span className={serviceStyles.discountedPrice}>Rs.{Math.round(calculateDiscountedPrice(service.price ?? 0, service.salePercentage))}</span>
                      <span className={serviceStyles.originalPrice}>Rs.{service.price ?? 0}</span>
                      <span className={serviceStyles.discountLabel}>{service.salePercentage}% OFF</span>
                    </>
                  ) : (
                    <span className={serviceStyles.currentPrice}>Rs.{service.price ?? 0}</span>
                  )}
                </div>
                <div className={serviceStyles.saleManagement}>
                  <div className={serviceStyles.saleInputGroup}><label>Sale Percentage</label>
                    <input type="number" min="0" max="100" placeholder="Enter % OFF" value={editingSale[service._id] !== undefined ? editingSale[service._id] : (service.isOnSale ? service.salePercentage : '')} onChange={e => handleSaleChange(service._id, e.target.value)} className={serviceStyles.percentageInput} />
                  </div>
                  <div className={serviceStyles.actionButtons}>
                    <button onClick={() => applySale(service._id)} className={serviceStyles.applyButton}>Apply Sale</button>
                    {service.isOnSale && <button onClick={() => removeSale(service._id)} className={serviceStyles.removeButton}>Remove Sale</button>}
                  </div>
                </div>
              </div>
            </div>
          )) : (
            <div className={serviceStyles.emptyResults}><div className={serviceStyles.emptyIcon}>💇‍♀️</div><h3>No services found</h3><p>Try adjusting filters or add services</p></div>
          )}
        </div>
      ) : (
        <div className={serviceStyles.productsTable}>
          {filteredServices.length > 0 ? (
            <table className={serviceStyles.dataTable}>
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
                    <td><img src={`http://localhost:5000${service.image}`} alt={service.name} className={serviceStyles.tableImage} /></td>
                    <td>{service.name}</td>
                    <td>{service.category}</td>
                    <td>Rs.{service.price ?? 0}</td>
                    <td><input type="number" min="0" max="100" className={serviceStyles.tableInput} value={editingSale[service._id] !== undefined ? editingSale[service._id] : (service.isOnSale ? service.salePercentage : '')} onChange={e => handleSaleChange(service._id, e.target.value)} /></td>
                    <td>Rs.{service.isOnSale ? Math.round(calculateDiscountedPrice(service.price ?? 0, service.salePercentage)) : (service.price ?? 0)}</td>
                    <td><button className={serviceStyles.tableApply} onClick={() => applySale(service._id)}>Apply</button>{service.isOnSale && <button className={serviceStyles.tableRemove} onClick={() => removeSale(service._id)}>Remove</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className={serviceStyles.emptyResults}><div className={serviceStyles.emptyIcon}>💇‍♀️</div><h3>No services found</h3><p>Try adjusting filters or add services</p></div>
          )}
        </div>
      )}
    </div>
  );
}
