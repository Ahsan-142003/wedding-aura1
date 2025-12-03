import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../../sidebar/Sidebar';
import TopLayout from '../../sidebar/TopLayout';
import { useNavigate } from 'react-router-dom';
import 
{ 
  FiRefreshCw, FiPlus, 
  FiEye, FiEdit, FiTrash2, FiMapPin, 
  FiGrid, FiList, FiClock, 
  FiCalendar, FiInbox
} from 'react-icons/fi';

import parlorServiceStyles from './MyService.module.css';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const ParlorService = () => {
  const [serviceList, setServiceList] = useState([]);
  const [filteredServiceList, setFilteredServiceList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [minimumPrice, setMinimumPrice] = useState('');
  const [maximumPrice, setMaximumPrice] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [currentView, setCurrentView] = useState('card');
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // Initialize from localStorage immediately to match other components
    const saved = localStorage.getItem('vendorDarkMode');
    return saved === 'true';
  });

  const [serviceTypeCategories, setServiceTypeCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categoriesError, setCategoriesError] = useState('');

  const navigate = useNavigate();

  // Theme management - consistent with other components
  useEffect(() => {
    console.log('MyService mounted with theme:', isDarkMode ? 'dark' : 'light');
    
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
      console.log('MyService theme toggled:', newMode ? 'dark' : 'light');
      return newMode;
    });
  };

  const loadServiceCategories = async () => {
    try {
      setCategoriesLoading(true);
      setCategoriesError('');
      const response = await axios.get('http://localhost:5000/api/admin/categories/service');
      const sortedCategories = (response.data || []).slice().sort((a,b) => a.name.localeCompare(b.name, { sensitivity: 'base' }));
      setServiceTypeCategories(sortedCategories);
    } catch (err) {
      console.error('Failed to load service categories', err);
      setCategoriesError('Failed to load categories');
    } finally {
      setCategoriesLoading(false);
    }
  };

  const loadServices = async () => {
    try {
      setRefreshing(true);
      setIsLoading(true);
      const vendorData = JSON.parse(localStorage.getItem('vendorInfo'));
      const serviceResponse = await axios.get(`http://localhost:5000/api/services?vendorId=${vendorData._id}`);
      setServiceList(serviceResponse.data);
      setFilteredServiceList(serviceResponse.data);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage('Failed to fetch services. Please try again.');
      console.error('Error fetching services:', err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const vendorData = JSON.parse(localStorage.getItem('vendorInfo'));
    if (!vendorData) {
      navigate('/vendor/login', { replace: true });
      return;
    }
    if (vendorData.role !== 'Parlor') {
      navigate('/wedding/dashboard', { replace: true });
      return;
    }
    loadServices();
    loadServiceCategories();
  }, []);

  const filterServices = () => {
    let filtered = [...serviceList];
    
    if (selectedCategory) {
      filtered = filtered.filter(service =>
        service.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }
    
    if (minimumPrice) {
      filtered = filtered.filter(service => 
        parseFloat(service.price) >= parseFloat(minimumPrice))
    }
    
    if (maximumPrice) {
      filtered = filtered.filter(service => 
        parseFloat(service.price) <= parseFloat(maximumPrice))
    }
    
    setFilteredServiceList(filtered);
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setMinimumPrice('');
    setMaximumPrice('');
    setFilteredServiceList(serviceList);
  };

  const deleteService = async (id) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/services/${id}`);
      loadServices();
    } catch (err) {
      alert('Failed to delete service. Please try again.');
    }
  };

  const formatDisplayDate = (dateString) => {
    if (!dateString) return 'Not specified';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const calculateSlotCounts = (service) => {
    let commonSlotCount = 0;
    let customSlotCount = 0;
    
    if (service.commonSlots?.length > 0) {
      commonSlotCount = service.commonSlots.length;
    }
    
    if (service.customDaySlots) {
      Object.values(service.customDaySlots).forEach(slots => {
        if (slots?.length > 0) {
          customSlotCount += slots.length;
        }
      });
    }
    
    return {
      commonSlots: commonSlotCount,
      customSlots: customSlotCount,
      allSlots: commonSlotCount + customSlotCount
    };
  };

  const vendorData = JSON.parse(localStorage.getItem('vendorInfo')) || {};
  const vendorProfilePic = vendorData.profilePicture ? `http://localhost:5000/uploads/vendorProfiles/${vendorData.profilePicture}` : 'https://i.pravatar.cc/40';
  const vendorDisplayName = (vendorData.firstName || vendorData.lastName) ? `${vendorData.firstName || ''} ${vendorData.lastName || ''}`.trim() : 'Vendor';

  return (
    <div className={`${parlorServiceStyles.parlorServiceContainer} ${isDarkMode ? parlorServiceStyles.darkTheme : ''}`}>
      <div className={parlorServiceStyles.sidebarSection}>
        <Sidebar isDarkMode={isDarkMode}/>
      </div>
      
      <main className={parlorServiceStyles.mainSection}>
        <TopLayout 
          title="My Services" 
          subtitle="Manage your parlor services and appointments"
          onRefresh={loadServices} 
          onThemeToggle={handleThemeToggle} 
          isDarkMode={isDarkMode} 
        />

        <div className={parlorServiceStyles.filterContainer}>
          <button 
            className={parlorServiceStyles.addServiceButton} 
            onClick={() => navigate('/add-service')}
          >
            <FiPlus className={parlorServiceStyles.buttonIcon} />
            Add Service
          </button>
          
          <div className={parlorServiceStyles.filterSection}>
            <select 
              value={selectedCategory} 
              onChange={(e) => setSelectedCategory(e.target.value)} 
              className={parlorServiceStyles.categorySelect}
            >
              <option value="">All Categories</option>
              {categoriesLoading && (
                <option disabled>Loading...</option>
              )}
              {categoriesError && !categoriesLoading && (
                <option disabled>{categoriesError}</option>
              )}
              {!categoriesLoading && !categoriesError && serviceTypeCategories.length === 0 && (
                <option disabled>No categories</option>
              )}
              {!categoriesLoading && !categoriesError && serviceTypeCategories.map(category => (
                <option key={category._id} value={category.name}>{category.name}</option>
              ))}
            </select>
          </div>
          
          <div className={parlorServiceStyles.priceRangeFilter}>
            <input 
              type="number" 
              placeholder="Min Price" 
              value={minimumPrice} 
              onChange={(e) => setMinimumPrice(e.target.value)} 
              className={parlorServiceStyles.priceInput} 
            />
            <span>-</span>
            <input 
              type="number" 
              placeholder="Max Price" 
              value={maximumPrice} 
              onChange={(e) => setMaximumPrice(e.target.value)} 
              className={parlorServiceStyles.priceInput} 
            />
          </div>
          
          <button className={parlorServiceStyles.applyFilterButton} onClick={filterServices}>
            Apply Filters
          </button>
          
          <button className={parlorServiceStyles.clearFilterButton} onClick={clearFilters}>
            Reset
          </button>
          
          <div className={parlorServiceStyles.viewModeToggle}>
            <button
              className={`${parlorServiceStyles.viewModeButton} ${currentView === 'card' ? parlorServiceStyles.activeViewMode : ''}`}
              onClick={() => setCurrentView('card')}
              title="Card View"
            >
              <FiGrid />
            </button>
            <button
              className={`${parlorServiceStyles.viewModeButton} ${currentView === 'table' ? parlorServiceStyles.activeViewMode : ''}`}
              onClick={() => setCurrentView('table')}
              title="Table View"
            >
              <FiList />
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className={parlorServiceStyles.loadingState}>
            <div className={parlorServiceStyles.loadingAnimation}></div>
            <p>Loading services...</p>
          </div>
        ) : errorMessage ? (
          <div className={parlorServiceStyles.errorState}>
            <p className={parlorServiceStyles.errorText}>{errorMessage}</p>
            <button className={parlorServiceStyles.retryButton} onClick={loadServices}>
              Retry
            </button>
          </div>
        ) : filteredServiceList.length === 0 ? (
          <div className={parlorServiceStyles.emptyState}>
            <div className={parlorServiceStyles.emptyStateIconContainer}>
              <FiInbox className={parlorServiceStyles.emptyStateIcon} />
            </div>
            <h3>No services found</h3>
            <p>Try adjusting your filters or add a new service</p>
            <button
              className={parlorServiceStyles.addServiceButton}
              onClick={() => navigate('/add-service')}
            >
              <FiPlus className={parlorServiceStyles.buttonIcon} />
              Add Service
            </button>
          </div>
        ) : currentView === 'card' ? (
          <div className={parlorServiceStyles.serviceCardGrid}>
            {filteredServiceList.map(service => {
              const slotData = calculateSlotCounts(service);
              
              return (
                <div key={service._id} className={parlorServiceStyles.serviceCardItem}>
                  <div className={parlorServiceStyles.cardImageContainer}>
                    {service.image ? (
                      <img 
                        src={getImageUrl(service.image)} 
                        alt={service.name} 
                        className={parlorServiceStyles.serviceCardImage} 
                      />
                    ) : (
                      <div className={parlorServiceStyles.cardImageFallback}>
                        <FiGrid className={parlorServiceStyles.fallbackIcon} />
                      </div>
                    )}
                  </div>
                  
                  <div className={parlorServiceStyles.cardContentArea}>
                    <div className={parlorServiceStyles.cardHeaderSection}>
                      <h3 className={parlorServiceStyles.serviceName}>{service.name}</h3>
                      <span className={parlorServiceStyles.servicePriceTag}>Rs. {service.price}</span>
                    </div>
                    
                    <div className={parlorServiceStyles.serviceDetails}>
                      <span className={parlorServiceStyles.serviceCategoryTag}>
                        {service.category}
                      </span>
                      <span className={parlorServiceStyles.serviceDuration}>
                        <FiClock /> {service.duration} min
                      </span>
                    </div>
                    
                    <div className={parlorServiceStyles.serviceLocationInfo}>
                      <FiMapPin /> {service.location}
                    </div>
                    
                    <div className={parlorServiceStyles.serviceDateRange}>
                      <FiCalendar /> {formatDisplayDate(service.startDate)} to {formatDisplayDate(service.endDate)}
                    </div>
                    
                    <div className={parlorServiceStyles.slotInformation}>
                      <div className={parlorServiceStyles.slotDetailRow}>
                        <span>Common Slots:</span>
                        <span>{slotData.commonSlots}</span>
                      </div>
                      <div className={parlorServiceStyles.slotDetailRow}>
                        <span>Custom Slots:</span>
                        <span>{slotData.customSlots}</span>
                      </div>
                      <div className={parlorServiceStyles.slotDetailRow}>
                        <span>Total Slots:</span>
                        <span>{slotData.allSlots}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className={parlorServiceStyles.cardActionButtons}>
                    <button 
                      className={parlorServiceStyles.viewDetailButton}
                      onClick={() => navigate(`/view-service/${service._id}`)}
                    >
                      <FiEye /> View
                    </button>
                    <button 
                      className={parlorServiceStyles.editServiceButton}
                      onClick={() => navigate(`/edit-service/${service._id}`)}
                    >
                      <FiEdit /> Edit
                    </button>
                    <button 
                      className={parlorServiceStyles.removeServiceButton}
                      onClick={() => deleteService(service._id)}
                    >
                      <FiTrash2 /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={parlorServiceStyles.tableWrapper}>
            <table className={parlorServiceStyles.servicesTable}>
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
                {filteredServiceList.map(service => {
                  const slotData = calculateSlotCounts(service);
                  
                  return (
                    <tr key={service._id}>
                      <td>
                        {service.image ? (
                          <img 
                            src={getImageUrl(service.image)} 
                            alt={service.name} 
                            className={parlorServiceStyles.tableServiceImage} 
                          />
                        ) : (
                          <div className={parlorServiceStyles.tableImageFallback}>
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
                        {formatDisplayDate(service.startDate)} - {formatDisplayDate(service.endDate)}
                      </td>
                      <td>{slotData.commonSlots}</td>
                      <td>{slotData.customSlots}</td>
                      <td>{slotData.allSlots}</td>
                      <td>
                        <div className={parlorServiceStyles.tableActionButtons}>
                          <button 
                            className={parlorServiceStyles.viewDetailButton}
                            onClick={() => navigate(`/view-service/${service._id}`)}
                            title="View"
                          >
                            <FiEye />
                          </button>
                          <button 
                            className={parlorServiceStyles.editServiceButton}
                            onClick={() => navigate(`/edit-service/${service._id}`)}
                            title="Edit"
                          >
                            <FiEdit />
                          </button>
                          <button 
                            className={parlorServiceStyles.removeServiceButton}
                            onClick={() => deleteService(service._id)}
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

export default ParlorService;