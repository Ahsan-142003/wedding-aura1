import React, { useState, useEffect } from 'react';
import axios from 'axios';
import styles from './ProductSales.module.css';
import TopLayout from '../sidebar/TopLayout';

const ProductSales = ({ onBack, showTopLayout }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [editingSale, setEditingSale] = useState({});
  const [selectedItems, setSelectedItems] = useState({});
  const [bulkSaleValue, setBulkSaleValue] = useState('');
  const [filterCategory, setFilterCategory] = useState("");
  const [filterMinPrice, setFilterMinPrice] = useState("");
  const [filterMaxPrice, setFilterMaxPrice] = useState("");
  const [filteredProducts, setFilteredProducts] = useState([]);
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

  useEffect(() => { fetchProducts(); }, []);
  useEffect(() => { setFilteredProducts(products); }, [products]);

  const fetchProducts = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/products?vendorId=${vendorId}`);
      setProducts(res.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setMessage('Failed to load products');
      setLoading(false);
    }
  };

  const bulkApplyProducts = async (salePercent) => {
    const ids = Object.keys(selectedItems);
    if (!salePercent || isNaN(Number(salePercent))) {
      setMessage('Enter a valid sale percentage for bulk apply');
      setTimeout(() => setMessage(''), 3000);
      return;
    }
    for (const id of ids) {
      try {
        await axios.put(`http://localhost:5000/api/products/sale/${id}`, {
          salePercentage: Number(salePercent),
          isOnSale: Number(salePercent) > 0
        });
      } catch (err) {
        console.error('Bulk apply error for', id, err);
      }
    }
    setMessage('Bulk sale applied');
    fetchProducts();
    setSelectedItems({});
    setBulkSaleValue('');
    setTimeout(() => setMessage(''), 3000);
  };

  const handleSaleChange = (productId, value) => {
    setEditingSale(prev => ({ ...prev, [productId]: value }));
  };

  const applySale = async (productId) => {
    const salePercentage = editingSale[productId] || 0;
    if (salePercentage < 0 || salePercentage > 100) {
      setMessage('Sale percentage must be between 0 and 100');
      return;
    }
    try {
      await axios.put(`http://localhost:5000/api/products/sale/${productId}`, {
        salePercentage: Number(salePercentage),
        isOnSale: salePercentage > 0
      });
      setMessage('Sale applied successfully!');
      fetchProducts();
      setEditingSale(prev => { const n = { ...prev }; delete n[productId]; return n; });
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error(err);
      setMessage('Failed to apply sale');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const removeSale = async (productId) => {
    try {
      await axios.put(`http://localhost:5000/api/products/remove-sale/${productId}`);
      setMessage('Sale removed successfully!');
      fetchProducts();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error(err);
      setMessage('Failed to remove sale');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const calculateDiscountedPrice = (price, salePercentage) => price - (price * salePercentage / 100);

  const applyFilters = () => {
    let filtered = products;
    if (filterCategory) filtered = filtered.filter(p => p.category === filterCategory);
    if (filterMinPrice) filtered = filtered.filter(p => Number(p.basePrice ?? p.price ?? 0) >= Number(filterMinPrice));
    if (filterMaxPrice) filtered = filtered.filter(p => Number(p.basePrice ?? p.price ?? 0) <= Number(filterMaxPrice));
    setFilteredProducts(filtered);
  };

  const resetFilters = () => {
    setFilterCategory(""); setFilterMinPrice(""); setFilterMaxPrice(""); setFilteredProducts(products);
  };

  if (loading) return (
    <div className={styles.loadingState}>
      <div className={styles.loadingSpinner}></div>
      <p>Loading products...</p>
    </div>
  );

  return (
    <div>
      {showTopLayout !== false && (
        <TopLayout title="Product Sales" subtitle="Boost your revenue with strategic discounts and promotions" />
      )}
      {message && <div className={styles.message}>{message}</div>}

      <div className={styles.filterSection}>
        <div className={styles.filterControls}>
          <select className={styles.filterDropdown} value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
            <option value="">All Categories</option>
            {[...new Set(products.map(p => p.category))].map(cat => <option key={cat} value={cat}>{cat}</option>)}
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
                checked={filteredProducts.length > 0 && Object.keys(selectedItems).length === filteredProducts.length}
                onChange={(e) => {
                  if (e.target.checked) {
                    const all = {};
                    filteredProducts.forEach(p => all[p._id] = true);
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
            <button className={styles.bulkSubmit} onClick={() => bulkApplyProducts(bulkSaleValue)}>Apply</button>
          </div>
        </div>
      )}

      {viewMode === 'grid' ? (
        <div className={styles.productsGrid}>
          {filteredProducts.length > 0 ? filteredProducts.map(product => (
            <div key={product._id} className={styles.productCard}>
              <input type="checkbox" className={styles.cardCheckbox} checked={!!selectedItems[product._id]} onChange={e => setSelectedItems(prev => { const copy = { ...prev }; if (e.target.checked) copy[product._id] = true; else delete copy[product._id]; return copy; })} />
              <div className={styles.cardImageContainer}>
                 <img src={getImageUrl(product.image)} alt={product.name} className={styles.cardImage} />
                {product.isOnSale && <span className={styles.saleTag}>{product.salePercentage}% OFF</span>}
              </div>
              <div className={styles.cardContent}>
                <h4 className={styles.cardTitle}>{product.name}</h4>
                <div className={styles.priceContainer}>
                  {product.isOnSale && product.salePercentage > 0 ? (
                    <>
                      <span className={styles.discountedPrice}>Rs.{Math.round(calculateDiscountedPrice(product.basePrice ?? product.price ?? 0, product.salePercentage))}</span>
                      <span className={styles.originalPrice}>Rs.{product.basePrice ?? product.price ?? 0}</span>
                      <span className={styles.discountLabel}>{product.salePercentage}% OFF</span>
                    </>
                  ) : (
                    <span className={styles.currentPrice}>Rs.{product.basePrice ?? product.price ?? 0}</span>
                  )}
                </div>
                <div className={styles.saleManagement}>
                  <div className={styles.saleInputGroup}><label>Sale Percentage</label>
                    <input type="number" min="0" max="100" placeholder="Enter % OFF" value={editingSale[product._id] !== undefined ? editingSale[product._id] : (product.isOnSale ? product.salePercentage : '')} onChange={e => handleSaleChange(product._id, e.target.value)} className={styles.percentageInput} />
                  </div>
                  <div className={styles.actionButtons}>
                    <button onClick={() => applySale(product._id)} className={styles.applyButton}>Apply Sale</button>
                    {product.isOnSale && <button onClick={() => removeSale(product._id)} className={styles.removeButton}>Remove Sale</button>}
                  </div>
                </div>
              </div>
            </div>
          )) : (
            <div className={styles.emptyResults}><div className={styles.emptyIcon}>📦</div><h3>No products found</h3><p>Try adjusting filters or add products</p></div>
          )}
        </div>
      ) : (
        <div className={styles.productsTable}>
          {filteredProducts.length > 0 ? (
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th><input type="checkbox" onChange={e => { if (e.target.checked) { const all = {}; filteredProducts.forEach(p => all[p._id] = true); setSelectedItems(all); } else { setSelectedItems({}); } }} checked={filteredProducts.length > 0 && Object.keys(selectedItems).length === filteredProducts.length} /></th>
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
                {filteredProducts.map(product => (
                  <tr key={product._id}>
                    <td><input type="checkbox" checked={!!selectedItems[product._id]} onChange={e => setSelectedItems(prev => { const copy = { ...prev }; if (e.target.checked) copy[product._id] = true; else delete copy[product._id]; return copy; })} /></td>
                    <td><img src={getImageUrl(product.image)} alt={product.name} className={styles.tableImage} /></td>
                    <td>{product.name}</td>
                    <td>{product.category}</td>
                    <td>Rs.{product.basePrice ?? product.price ?? 0}</td>
                    <td><input type="number" min="0" max="100" className={styles.tableInput} value={editingSale[product._id] !== undefined ? editingSale[product._id] : (product.isOnSale ? product.salePercentage : '')} onChange={e => handleSaleChange(product._id, e.target.value)} /></td>
                    <td>Rs.{product.isOnSale ? Math.round(calculateDiscountedPrice(product.basePrice ?? product.price ?? 0, product.salePercentage)) : (product.basePrice ?? product.price ?? 0)}</td>
                    <td>{(product.stock ?? '-')}</td>
                    <td><button className={styles.tableApply} onClick={() => applySale(product._id)}>Apply</button>{product.isOnSale && <button className={styles.tableRemove} onClick={() => removeSale(product._id)}>Remove</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className={styles.emptyResults}><div className={styles.emptyIcon}>📦</div><h3>No products found</h3><p>Try adjusting filters or add products</p></div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductSales;
