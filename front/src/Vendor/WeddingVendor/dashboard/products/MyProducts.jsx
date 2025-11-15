import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../../sidebar/Sidebar';
import { useNavigate } from 'react-router-dom';
import 
{ 
  FiRefreshCw, FiPlus, 
  FiEye, FiEdit, FiTrash2, FiMapPin, 
  FiGrid, FiList, FiInbox
} from 'react-icons/fi';
import { FaMoon, FaSun } from 'react-icons/fa';

import styles from './MyProducts.module.css';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const MyProducts = () => {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState('card');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const navigate = useNavigate();
  // Dynamic product categories from admin (type: product)
  const [productCategories, setProductCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');
  // Ensure vendor dark theme is applied based on saved preference
  useEffect(() => {
    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') {
      setIsDarkMode(true);
      document.body.classList.add('vendorDarkMode');
    } else {
      setIsDarkMode(false);
      document.body.classList.remove('vendorDarkMode');
    }
  }, []);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.body.classList.add('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'true');
    } else {
      document.body.classList.remove('vendorDarkMode');
      localStorage.setItem('vendorDarkMode', 'false');
    }
  };

  const fetchProductCategories = async () => {
    try {
      setCatLoading(true);
      setCatError('');
  const res = await axios.get('http://localhost:5000/api/category/categories/product');
  const sorted = (res.data || []).slice().sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  setProductCategories(sorted);
    } catch (err) {
      console.error('Failed to load product categories', err);
      setCatError('Failed to load categories');
    } finally {
      setCatLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      setIsRefreshing(true);
      setLoading(true);
      const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
      const vendorId = vendorInfo?._id;
      if (!vendorId) {
        setError('Vendor not logged in. Please log in again.');
        setLoading(false);
        setIsRefreshing(false);
        return;
      }
      const response = await axios.get(`http://localhost:5000/api/products?vendorId=${vendorId}`);
      setProducts(response.data);
      setFilteredProducts(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch products. Please try again.');
      console.error('Error fetching products:', err);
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
    if (vendorInfo.role !== 'Wedding Shop') {
      navigate('/parlor/dashboard', { replace: true });
      return;
    }
    fetchProducts();
    fetchProductCategories();
    // eslint-disable-next-line
  }, []);

  const applyFilters = () => {
  let filtered = [...products];
    
    if (categoryFilter) {
      filtered = filtered.filter(product =>
        product.category?.toLowerCase() === categoryFilter.toLowerCase()
      );
    }
    
    if (minPrice) {
      filtered = filtered.filter(product => 
        parseFloat(product.price) >= parseFloat(minPrice))
    }
    
    if (maxPrice) {
      filtered = filtered.filter(product => 
        parseFloat(product.price) <= parseFloat(maxPrice))
    }
    
  setFilteredProducts(filtered);
  };

  const resetFilters = () => {
    setCategoryFilter('');
    setMinPrice('');
    setMaxPrice('');
  setFilteredProducts(products);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/products/${id}`);
      fetchProducts(); // Refresh the list after deletion
    } catch (err) {
      alert('Failed to delete product. Please try again.');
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

  return (
    <div className={styles.containerGrid}>
      <div className={styles.sidebarWrapper}>
        <Sidebar />
      </div>
      
      <main className={styles.mainContent}>
    <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h2>My Products</h2>
            <button 
              className={styles.refreshBtn}
      onClick={fetchProducts}
              disabled={isRefreshing}
            >
              <FiRefreshCw className={isRefreshing ? styles.refreshIconLoading : styles.refreshIcon} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
          
          <div className={styles.userInfo}>
            <button 
              className={styles.themeToggle}
              onClick={toggleDarkMode}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDarkMode ? <FaSun /> : <FaMoon />}
            </button>
            {(() => {
              const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
              const profileUrl = vendorInfo.profilePicture
                ? `http://localhost:5000/uploads/vendorProfiles/${vendorInfo.profilePicture}`
                : 'https://i.pravatar.cc/40';
              const name = vendorInfo.firstName || vendorInfo.lastName
                ? `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim()
                : 'Wedding Vendor';
              return (
                <>
                  <img src={profileUrl} alt="Vendor" className={styles.userAvatar} />
                  <span className={styles.userName}>{name}</span>
                </>
              );
            })()}
          </div>
        </div>

        <div className={styles.filters}>
          <button 
            className={styles.addBtn} 
            onClick={() => navigate('/add-product')}
          >
            <FiPlus className={styles.btnIcon} />
            Add Product
          </button>
          
          <div className={styles.filterGroup}>
            <select 
              value={categoryFilter} 
              onChange={(e) => setCategoryFilter(e.target.value)} 
              className={styles.select}
            >
              <option value="">All Categories</option>
              {catLoading && <option disabled>Loading...</option>}
              {catError && !catLoading && <option disabled>{catError}</option>}
              {!catLoading && !catError && productCategories.length === 0 && (
                <option disabled>No categories</option>
              )}
              {!catLoading && !catError && productCategories.map(cat => (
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
            <p>Loading products...</p>
          </div>
        ) : error ? (
          <div className={styles.errorContainer}>
            <p className={styles.errorText}>{error}</p>
            <button className={styles.retryBtn} onClick={fetchProducts}>
              Retry
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyStateIconWrap}>
              <FiInbox className={styles.emptyStateIcon} />
            </div>
            <h3>No products found</h3>
            <p>Try adjusting your filters or add a new product</p>
            <button 
              className={styles.addBtn} 
              onClick={() => navigate('/add-product')}
            >
              <FiPlus className={styles.btnIcon} />
              Add Product
            </button>
          </div>
        ) : viewMode === 'card' ? (
          <div className={styles.cardGrid}>
            {filteredProducts.map(product => (
              <div key={product._id} className={styles.serviceCard}>
                <div className={styles.cardImage}>
                  {product.image ? (
                    <img 
                      src={getImageUrl(product.image)} 
                      alt={product.name} 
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
                    <h3 className={styles.serviceTitle}>{product.name}</h3>
                    <span className={styles.servicePrice}>Rs. {product.price}</span>
                  </div>
                  <div className={styles.serviceMeta}>
                    <span className={styles.serviceCategory}>{product.category}</span>
                  </div>
                  <div className={styles.serviceLocation}>
                    <FiMapPin /> {product.location}
                  </div>
                  {product.stock !== undefined && (
                    <div className={styles.slotInfo}>
                      <div className={styles.slotRow}>
                        <span>Stock:</span>
                        <span>{product.stock}</span>
                      </div>
                    </div>
                  )}
                </div>
                <div className={styles.cardActions}>
                  <button 
                    className={styles.viewBtn}
                    onClick={() => navigate(`/view-product/${product._id}`)}
                  >
                    <FiEye /> View
                  </button>
                  <button 
                    className={styles.editBtn}
                    onClick={() => navigate(`/edit-product/${product._id}`)}
                  >
                    <FiEdit /> Edit
                  </button>
                  <button 
                    className={styles.deleteBtn}
                    onClick={() => handleDelete(product._id)}
                  >
                    <FiTrash2 /> Delete
                  </button>
                </div>
              </div>
            ))}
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
                  <th>Location</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(product => (
                  <tr key={product._id}>
                    <td>
                      {product.image ? (
                        <img 
                          src={getImageUrl(product.image)} 
                          alt={product.name} 
                          className={styles.tableImage} 
                        />
                      ) : (
                        <div className={styles.tableImagePlaceholder}>
                          <FiGrid />
                        </div>
                      )}
                    </td>
                    <td>{product.name}</td>
                    <td>{product.category}</td>
                    <td>Rs {product.price}</td>
                    <td>{product.location}</td>
                    <td>{product.stock}</td>
                    <td>
                      <div className={styles.tableActions}>
                        <button 
                          className={styles.viewBtn}
                          onClick={() => navigate(`/view-product/${product._id}`)}
                          title="View"
                        >
                          <FiEye />
                        </button>
                        <button 
                          className={styles.editBtn}
                          onClick={() => navigate(`/edit-product/${product._id}`)}
                          title="Edit"
                        >
                          <FiEdit />
                        </button>
                        <button 
                          className={styles.deleteBtn}
                          onClick={() => handleDelete(product._id)}
                          title="Delete"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};

export default MyProducts;
