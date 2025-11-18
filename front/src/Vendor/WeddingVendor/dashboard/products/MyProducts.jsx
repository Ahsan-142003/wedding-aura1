import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../../sidebar/Sidebar';
import { useNavigate } from 'react-router-dom';
import { 
  FiRefreshCw, FiPlus, 
  FiEye, FiEdit, FiTrash2, 
  FiGrid, FiList, FiInbox, FiFilter,
  FiDollarSign, FiTag
} from 'react-icons/fi';
import { FaMoon, FaSun } from 'react-icons/fa';
import styles from './MyProducts.module.css';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const computeBasePrice = (product = {}) => {
  const primary = toNumber(product.basePrice, NaN);
  if (!Number.isNaN(primary)) {
    return primary;
  }

  if (Array.isArray(product.simpleColors) && product.simpleColors.length) {
    const pricedColor = product.simpleColors.find(color => Number.isFinite(Number(color?.price)));
    if (pricedColor) {
      return Number(pricedColor.price);
    }
  }

  if (Array.isArray(product.variations)) {
    for (const variation of product.variations) {
      const pricedColor = (variation?.colors || []).find(color => Number.isFinite(Number(color?.price)));
      if (pricedColor) {
        return Number(pricedColor.price);
      }
    }
  }

  return toNumber(product.price, 0);
};

const computeTotalStock = (product = {}) => {
  if (product.stockType === 'simple' && Array.isArray(product.simpleColors)) {
    return product.simpleColors.reduce((sum, color) => sum + toNumber(color?.stock), 0);
  }

  if (product.stockType === 'variations' && Array.isArray(product.variations)) {
    return product.variations.reduce((sum, variation) => {
      const variationStock = (variation?.colors || []).reduce((colorSum, color) => colorSum + toNumber(color?.stock), 0);
      return sum + variationStock;
    }, 0);
  }

  return toNumber(product.stock, 0);
};

const enrichProducts = (rawProducts = []) =>
  rawProducts.map(product => ({
    ...product,
    basePriceDisplay: computeBasePrice(product),
    totalStock: computeTotalStock(product)
  }));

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
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  
  const [productCategories, setProductCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');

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
      const normalized = enrichProducts(response.data || []);
      setProducts(normalized);
      setFilteredProducts(normalized);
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
  }, [navigate]);

  const applyFilters = () => {
    let filtered = [...products];
    
    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(product =>
        product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.category?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Category filter
    if (categoryFilter) {
      filtered = filtered.filter(product =>
        product.category?.toLowerCase() === categoryFilter.toLowerCase()
      );
    }
    
    // Price filters
    if (minPrice) {
      filtered = filtered.filter(product => 
        parseFloat(product.basePriceDisplay) >= parseFloat(minPrice)
      );
    }
    
    if (maxPrice) {
      filtered = filtered.filter(product => 
        parseFloat(product.basePriceDisplay) <= parseFloat(maxPrice)
      );
    }
    
    setFilteredProducts(filtered);
  };

  const resetFilters = () => {
    setCategoryFilter('');
    setMinPrice('');
    setMaxPrice('');
    setSearchTerm('');
    setFilteredProducts(products);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/products/${id}`);
      fetchProducts();
    } catch (err) {
      alert('Failed to delete product. Please try again.');
    }
  };

  // Auto apply filters when dependencies change
  useEffect(() => {
    applyFilters();
  }, [searchTerm, categoryFilter, minPrice, maxPrice, products]);

  const formatPrice = (price) => {
    const numericPrice = Number(price) || 0;
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0
    }).format(numericPrice);
  };

  return (
    <div className={styles.containerGrid}>
      <div className={styles.sidebarWrapper}>
        <Sidebar />
      </div>
      
      <main className={styles.mainContent}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h1>My Products</h1>
            <p className={styles.subtitle}>Manage your product inventory</p>
          </div>
          
          <div className={styles.headerRight}>
            <button 
              className={styles.themeToggle}
              onClick={toggleDarkMode}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDarkMode ? <FaSun /> : <FaMoon />}
            </button>
            
            <button 
              className={styles.refreshBtn}
              onClick={fetchProducts}
              disabled={isRefreshing}
            >
              <FiRefreshCw className={isRefreshing ? styles.refreshIconLoading : styles.refreshIcon} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </button>

            <div className={styles.userInfo}>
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
        </div>

        {/* Stats Cards */}
        <div className={styles.statsContainer}>
          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <FiInbox />
            </div>
            <div className={styles.statInfo}>
              <h3>{products.length}</h3>
              <p>Total Products</p>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <FiTag />
            </div>
            <div className={styles.statInfo}>
              <h3>{new Set(products.map(p => p.category)).size}</h3>
              <p>Categories</p>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <FiDollarSign />
            </div>
            <div className={styles.statInfo}>
              <h3>{formatPrice(products.reduce((sum, product) => sum + (parseFloat(product.basePriceDisplay) || 0), 0))}</h3>
              <p>Total Value</p>
            </div>
          </div>
        </div>

        {/* Filters Section */}
        <div className={styles.filtersSection}>
          <div className={styles.filtersHeader}>
            <h3>
              <FiFilter className={styles.filterIcon} />
              Filters & Search
            </h3>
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

          <div className={styles.filtersGrid}>
            <div className={styles.searchBox}>
              <input 
                type="text" 
                placeholder="Search products by name or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={styles.searchInput}
              />
            </div>

            <div className={styles.filterGroup}>
              <label>Category</label>
              <select 
                value={categoryFilter} 
                onChange={(e) => setCategoryFilter(e.target.value)} 
                className={styles.select}
              >
                <option value="">All Categories</option>
                {catLoading && <option disabled>Loading categories...</option>}
                {catError && !catLoading && <option disabled>{catError}</option>}
                {!catLoading && !catError && productCategories.length === 0 && (
                  <option disabled>No categories available</option>
                )}
                {!catLoading && !catError && productCategories.map(cat => (
                  <option key={cat._id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className={styles.filterGroup}>
              <label>Price Range</label>
              <div className={styles.priceFilter}>
                <input 
                  type="number" 
                  placeholder="Min" 
                  value={minPrice} 
                  onChange={(e) => setMinPrice(e.target.value)} 
                  className={styles.input} 
                />
                <span className={styles.priceSeparator}>-</span>
                <input 
                  type="number" 
                  placeholder="Max" 
                  value={maxPrice} 
                  onChange={(e) => setMaxPrice(e.target.value)} 
                  className={styles.input} 
                />
              </div>
            </div>

            <div className={styles.filterActions}>
              <button className={styles.resetBtn} onClick={resetFilters}>
                Clear Filters
              </button>
              <button 
                className={styles.addBtn} 
                onClick={() => navigate('/add-product')}
              >
                <FiPlus className={styles.btnIcon} />
                Add New Product
              </button>
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className={styles.resultsInfo}>
          Showing {filteredProducts.length} of {products.length} products
          {(categoryFilter || minPrice || maxPrice || searchTerm) && ' (filtered)'}
        </div>

        {/* Products Display */}
        {loading ? (
          <div className={styles.loadingContainer}>
            <div className={styles.loadingSpinner}></div>
            <p>Loading your products...</p>
          </div>
        ) : error ? (
          <div className={styles.errorContainer}>
            <p className={styles.errorText}>{error}</p>
            <button className={styles.retryBtn} onClick={fetchProducts}>
              Try Again
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyStateIconWrap}>
              <FiInbox className={styles.emptyStateIcon} />
            </div>
            <h3>No products found</h3>
            <p>Try adjusting your search filters or add a new product to get started</p>
            <button 
              className={styles.addBtn} 
              onClick={() => navigate('/add-product')}
            >
              <FiPlus className={styles.btnIcon} />
              Add Your First Product
            </button>
          </div>
        ) : viewMode === 'card' ? (
          <div className={styles.cardGrid}>
            {filteredProducts.map(product => (
              <div key={product._id} className={styles.productCard}>
                <div className={styles.cardImage}>
                  {product.image ? (
                    <img 
                      src={getImageUrl(product.image)} 
                      alt={product.name} 
                      className={styles.productImage} 
                    />
                  ) : (
                    <div className={styles.imagePlaceholder}>
                      <FiInbox className={styles.placeholderIcon} />
                    </div>
                  )}
                  <div className={styles.cardBadges}>
                    <span className={styles.priceBadge}>{formatPrice(product.basePriceDisplay)}</span>
                    {product.totalStock <= 5 && product.totalStock > 0 && (
                      <span className={styles.lowStockBadge}>Low Stock</span>
                    )}
                    {product.totalStock === 0 && (
                      <span className={styles.outOfStockBadge}>Out of Stock</span>
                    )}
                  </div>
                </div>
                
                <div className={styles.cardContent}>
                  <h3 className={styles.productTitle}>{product.name}</h3>
                  
                  <div className={styles.productMeta}>
                    <div className={styles.metaItem}>
                      <FiTag className={styles.metaIcon} />
                      <span>{product.category || 'Uncategorized'}</span>
                    </div>
                  </div>

                  <div className={styles.stockInfo}>
                    <div className={styles.stockRow}>
                      <span className={styles.stockLabel}>Base Price:</span>
                      <span className={styles.priceValue}>{formatPrice(product.basePriceDisplay)}</span>
                    </div>
                    <div className={styles.stockRow}>
                      <span className={styles.stockLabel}>Available Stock:</span>
                      <span className={
                        product.totalStock === 0 ? styles.stockZero :
                        product.totalStock <= 5 ? styles.stockLow : styles.stockGood
                      }>
                        {product.totalStock} units
                      </span>
                    </div>
                  </div>

                  {product.description && (
                    <p className={styles.productDescription}>
                      {product.description.length > 100 
                        ? `${product.description.substring(0, 100)}...` 
                        : product.description
                      }
                    </p>
                  )}
                </div>
                
                <div className={styles.cardActions}>
                  <button 
                    className={styles.viewBtn}
                    onClick={() => navigate(`/view-product/${product._id}`)}
                    title="View Details"
                  >
                    <FiEye />
                  </button>
                  <button 
                    className={styles.editBtn}
                    onClick={() => navigate(`/edit-product/${product._id}`)}
                    title="Edit Product"
                  >
                    <FiEdit />
                  </button>
                  <button 
                    className={styles.deleteBtn}
                    onClick={() => handleDelete(product._id)}
                    title="Delete Product"
                  >
                    <FiTrash2 />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.productsTable}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(product => (
                  <tr key={product._id} className={styles.tableRow}>
                    <td>
                      <div className={styles.productCell}>
                        {product.image ? (
                          <img 
                            src={getImageUrl(product.image)} 
                            alt={product.name} 
                            className={styles.tableImage} 
                          />
                        ) : (
                          <div className={styles.tableImagePlaceholder}>
                            <FiInbox />
                          </div>
                        )}
                        <div className={styles.productInfo}>
                          <div className={styles.productName}>{product.name}</div>
                          {product.description && (
                            <div className={styles.productDesc}>
                              {product.description.length > 50 
                                ? `${product.description.substring(0, 50)}...` 
                                : product.description
                              }
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={styles.categoryTag}>{product.category}</span>
                    </td>
                    <td className={styles.priceCell}>
                      {formatPrice(product.basePriceDisplay)}
                    </td>
                    <td>
                      <span className={
                        product.totalStock === 0 ? styles.stockZero :
                        product.totalStock <= 5 ? styles.stockLow : styles.stockGood
                      }>
                        {product.totalStock} units
                      </span>
                    </td>
                    <td>
                      <span className={
                        product.totalStock === 0 ? styles.statusOutOfStock :
                        product.totalStock <= 5 ? styles.statusLowStock : styles.statusInStock
                      }>
                        {product.totalStock === 0 ? 'Out of Stock' : 
                         product.totalStock <= 5 ? 'Low Stock' : 'In Stock'}
                      </span>
                    </td>
                    <td>
                      <div className={styles.tableActions}>
                        <button 
                          className={styles.viewBtn}
                          onClick={() => navigate(`/view-product/${product._id}`)}
                          title="View Details"
                        >
                          <FiEye />
                        </button>
                        <button 
                          className={styles.editBtn}
                          onClick={() => navigate(`/edit-product/${product._id}`)}
                          title="Edit Product"
                        >
                          <FiEdit />
                        </button>
                        <button 
                          className={styles.deleteBtn}
                          onClick={() => handleDelete(product._id)}
                          title="Delete Product"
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