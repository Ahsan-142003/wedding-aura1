import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../../sidebar/Sidebar';
import { useNavigate } from 'react-router-dom';
import 
{ 
  FiRefreshCw, FiPlus, 
  FiEye, FiEdit, FiTrash2, FiMapPin, 
  FiGrid, FiList, FiClock, 
  FiCalendar, FiInbox
} from 'react-icons/fi';

import styles from './MyService.module.css';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const MyService = () => {
  const [services, setServices] = useState([]);
  const [filteredServices, setFilteredServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState('card');
  const navigate = useNavigate();

  // Dynamic service categories fetched from admin service categories
  const [serviceCategories, setServiceCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');

  const fetchServiceCategories = async () => {
    try {
      setCatLoading(true);
      setCatError('');
  const res = await axios.get('http://localhost:5000/api/admin/categories/service');
  const sorted = (res.data || []).slice().sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  setServiceCategories(sorted);
    } catch (err) {
      console.error('Failed to load service categories', err);
      setCatError('Failed to load categories');
    } finally {
      setCatLoading(false);
    }
  };

  const fetchServices = async () => {
    try {
      setIsRefreshing(true);
      setLoading(true);
  const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
  const response = await axios.get(`http://localhost:5000/api/services?vendorId=${vendorInfo._id}`);
      setServices(response.data);
      setFilteredServices(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch services. Please try again.');
      console.error('Error fetching services:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
    if (!vendorInfo) {
      navigate('/vendor/login', { replace: true });
      return;
    }
    if (vendorInfo.role !== 'Parlor') {
      navigate('/wedding/dashboard', { replace: true });
      return;
    }
    fetchServices();
    fetchServiceCategories();
  }, []);

  const applyFilters = () => {
    let filtered = [...services];
    
    if (categoryFilter) {
      filtered = filtered.filter(service =>
        service.category.toLowerCase() === categoryFilter.toLowerCase()
      );
    }
    
    if (minPrice) {
      filtered = filtered.filter(service => 
        parseFloat(service.price) >= parseFloat(minPrice))
    }
    
    if (maxPrice) {
      filtered = filtered.filter(service => 
        parseFloat(service.price) <= parseFloat(maxPrice))
    }
    
    setFilteredServices(filtered);
  };

  const resetFilters = () => {
    setCategoryFilter('');
    setMinPrice('');
    setMaxPrice('');
    setFilteredServices(services);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/services/${id}`);
      fetchServices(); // Refresh the list after deletion
    } catch (err) {
      alert('Failed to delete service. Please try again.');
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  // Count slots by type
  const countSlots = (service) => {
    let commonSlotsCount = 0;
    let customSlotsCount = 0;
    
    // Count common slots
    if (service.commonSlots?.length > 0) {
      commonSlotsCount = service.commonSlots.length;
    }
    
    // Count custom slots
    if (service.customDaySlots) {
      Object.values(service.customDaySlots).forEach(slots => {
        if (slots?.length > 0) {
          customSlotsCount += slots.length;
        }
      });
    }
    
    return {
      common: commonSlotsCount,
      custom: customSlotsCount,
      total: commonSlotsCount + customSlotsCount
    };
  };

  // Get vendor info from localStorage
  const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
  const profilePic = vendorInfo.profilePicture ? `http://localhost:5000/uploads/vendorProfiles/${vendorInfo.profilePicture}` : 'https://i.pravatar.cc/40';
  const displayName = (vendorInfo.firstName || vendorInfo.lastName) ? `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim() : 'Vendor';

  return (
    <div className={styles.containerGrid}>
      <div className={styles.sidebarWrapper}>
        <Sidebar />
      </div>
      
      <main className={styles.mainContent}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h2>My Services</h2>
            <button 
              className={styles.refreshBtn}
              onClick={fetchServices}
              disabled={isRefreshing}
            >
              <FiRefreshCw className={isRefreshing ? styles.refreshIconLoading : styles.refreshIcon} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
          
          <div className={styles.userInfo}>
            <img src={profilePic} alt={displayName} className={styles.userAvatar} />
            <span className={styles.userName}>{displayName}</span>
          </div>
        </div>

        <div className={styles.filters}>
          <button 
            className={styles.addBtn} 
            onClick={() => navigate('/add-service')}
          >
            <FiPlus className={styles.btnIcon} />
            Add Service
          </button>
          
          <div className={styles.filterGroup}>
            <select 
              value={categoryFilter} 
              onChange={(e) => setCategoryFilter(e.target.value)} 
              className={styles.select}
            >
              <option value="">All Categories</option>
              {catLoading && (
                <option disabled>Loading...</option>
              )}
              {catError && !catLoading && (
                <option disabled>{catError}</option>
              )}
              {!catLoading && !catError && serviceCategories.length === 0 && (
                <option disabled>No categories</option>
              )}
              {!catLoading && !catError && serviceCategories.map(cat => (
                <option key={cat._id} value={cat.name}>{cat.name}</option>
              ))}
            </select>
          </div>
          
          <div className={styles.priceFilter}>
            <input 
              type="number" 
              placeholder="Min Price" 
              value={minPrice} 
              onChange={(e) => setMinPrice(e.target.value)} 
              className={styles.input} 
            />
            <span>-</span>
            <input 
              type="number" 
              placeholder="Max Price" 
              value={maxPrice} 
              onChange={(e) => setMaxPrice(e.target.value)} 
              className={styles.input} 
            />
          </div>
          
          <button className={styles.applyBtn} onClick={applyFilters}>
            Apply Filters
          </button>
          
          <button className={styles.resetBtn} onClick={resetFilters}>
            Reset
          </button>
          
          <div className={styles.viewToggle}>
            <button
              className={`${styles.viewToggleBtn} ${viewMode === 'card' ? styles.active : ''}`}
              onClick={() => setViewMode('card')}
              title="Card View"
            >
              <FiGrid />
            </button>
            <button
              className={`${styles.viewToggleBtn} ${viewMode === 'table' ? styles.active : ''}`}
              onClick={() => setViewMode('table')}
              title="Table View"
            >
              <FiList />
            </button>
          </div>
        </div>

        {loading ? (
          <div className={styles.loadingContainer}>
            <div className={styles.loadingSpinner}></div>
            <p>Loading services...</p>
          </div>
        ) : error ? (
          <div className={styles.errorContainer}>
            <p className={styles.errorText}>{error}</p>
            <button className={styles.retryBtn} onClick={fetchServices}>
              Retry
            </button>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyStateIconWrap}>
              <FiInbox className={styles.emptyStateIcon} />
            </div>
            <h3>No services found</h3>
            <p>Try adjusting your filters or add a new service</p>
            <button
              className={styles.addBtn}
              onClick={() => navigate('/add-service')}
            >
              <FiPlus className={styles.btnIcon} />
              Add Service
            </button>
          </div>
        ) : viewMode === 'card' ? (
          <div className={styles.cardGrid}>
            {filteredServices.map(service => {
              const slots = countSlots(service);
              
              return (
                <div key={service._id} className={styles.serviceCard}>
                  <div className={styles.cardImage}>
                    {service.image ? (
                      <img 
                        src={getImageUrl(service.image)} 
                        alt={service.name} 
                        className={styles.serviceImage} 
                      />
                    ) : (
                      <div className={styles.imagePlaceholder}>
                        <FiGrid className={styles.placeholderIcon} />
                      </div>
                    )}
                  </div>
                  
                  <div className={styles.cardContent}>
                    <div className={styles.cardHeader}>
                      <h3 className={styles.serviceTitle}>{service.name}</h3>
                      <span className={styles.servicePrice}>Rs. {service.price}</span>
                    </div>
                    
                    <div className={styles.serviceMeta}>
                      <span className={styles.serviceCategory}>
                        {service.category}
                      </span>
                      <span className={styles.serviceDuration}>
                        <FiClock /> {service.duration} min
                      </span>
                    </div>
                    
                    <div className={styles.serviceLocation}>
                      <FiMapPin /> {service.location}
                    </div>
                    
                    <div className={styles.dateRange}>
                      <FiCalendar /> {formatDate(service.startDate)} to {formatDate(service.endDate)}
                    </div>
                    
                    <div className={styles.slotInfo}>
                      <div className={styles.slotRow}>
                        <span>Common Slots:</span>
                        <span>{slots.common}</span>
                      </div>
                      <div className={styles.slotRow}>
                        <span>Custom Slots:</span>
                        <span>{slots.custom}</span>
                      </div>
                      <div className={styles.slotRow}>
                        <span>Total Slots:</span>
                        <span>{slots.total}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className={styles.cardActions}>
                    <button 
                      className={styles.viewBtn}
                      onClick={() => navigate(`/view-service/${service._id}`)}
                    >
                      <FiEye /> View
                    </button>
                    <button 
                      className={styles.editBtn}
                      onClick={() => navigate(`/edit-service/${service._id}`)}
                    >
                      <FiEdit /> Edit
                    </button>
                    <button 
                      className={styles.deleteBtn}
                      onClick={() => handleDelete(service._id)}
                    >
                      <FiTrash2 /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.serviceTable}>
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Duration</th>
                  <th>Location</th>
                  <th>Dates</th>
                  <th>Common Slots</th>
                  <th>Custom Slots</th>
                  <th>Total Slots</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredServices.map(service => {
                  const slots = countSlots(service);
                  
                  return (
                    <tr key={service._id}>
                      <td>
                        {service.image ? (
                          <img 
                            src={getImageUrl(service.image)} 
                            alt={service.name} 
                            className={styles.tableImage} 
                          />
                        ) : (
                          <div className={styles.tableImagePlaceholder}>
                            <FiGrid />
                          </div>
                        )}
                      </td>
                      <td>{service.name}</td>
                      <td>{service.category}</td>
                      <td>Rs {service.price}</td>
                      <td>{service.duration} min</td>
                      <td>{service.location}</td>
                      <td>
                        {formatDate(service.startDate)} - {formatDate(service.endDate)}
                      </td>
                      <td>{slots.common}</td>
                      <td>{slots.custom}</td>
                      <td>{slots.total}</td>
                      <td>
                        <div className={styles.tableActions}>
                          <button 
                            className={styles.viewBtn}
                            onClick={() => navigate(`/view-service/${service._id}`)}
                            title="View"
                          >
                            <FiEye />
                          </button>
                          <button 
                            className={styles.editBtn}
                            onClick={() => navigate(`/edit-service/${service._id}`)}
                            title="Edit"
                          >
                            <FiEdit />
                          </button>
                          <button 
                            className={styles.deleteBtn}
                            onClick={() => handleDelete(service._id)}
                            title="Delete"
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};

export default MyService;
