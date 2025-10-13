import React, { useEffect, useState, useMemo } from 'react';
import styles from './AddCategory.module.css';
import axios from 'axios';

const AddCategory = () => {
  // Helper to convert relative image URLs (e.g. /uploads/...) to absolute
  const toAbsoluteUrl = (url) => {
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    return `http://localhost:5000${url.startsWith('/') ? url : '/' + url}`;
  };

  const [productCategories, setProductCategories] = useState([]);
  const [serviceCategories, setServiceCategories] = useState([]);
  const [rentalCategories, setRentalCategories] = useState([]);
  const [newCategory, setNewCategory] = useState({
    name: '',
    subtitle: '',
    type: 'product',
    image: null
  });
  const [editingCategory, setEditingCategory] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageName, setImageName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [activeSection, setActiveSection] = useState('dashboard');
  const [productView, setProductView] = useState('table');
  const [serviceView, setServiceView] = useState('table');
  const [rentalView, setRentalView] = useState('table');
  // toolbar controls (initially implementing for product; can mirror for service later)
  const [productSearch, setProductSearch] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [rentalSearch, setRentalSearch] = useState('');

  // Dashboard stats
  const [dashboardStats, setDashboardStats] = useState({
    totalCategories: 0,
    productCategories: 0,
    serviceCategories: 0,
    categoriesWithImages: 0,
    categoriesWithoutImages: 0
  });

  // Fetch categories from the backend
  const fetchCategories = async () => {
    try {
      setLoading(true);
      const [prodRes, servRes, rentalRes] = await Promise.all([
        axios.get('http://localhost:5000/api/category/categories/product'),
        axios.get('http://localhost:5000/api/category/categories/service'),
        axios.get('http://localhost:5000/api/category/categories/rental')
      ]);
      const sortedProducts = (prodRes.data || []).slice().sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
      const sortedServices = (servRes.data || []).slice().sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
      const sortedRentals = (rentalRes.data || []).slice().sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
      setProductCategories(sortedProducts);
      setServiceCategories(sortedServices);
      setRentalCategories(sortedRentals);
      
      // Update dashboard stats
      updateDashboardStats(prodRes.data || [], servRes.data || [], rentalRes.data || []);
    } catch (error) {
      showMessage('Failed to fetch categories', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Update dashboard statistics
  const updateDashboardStats = (productCats, serviceCats, rentalCats) => {
    const allCategories = [...productCats, ...serviceCats, ...(rentalCats || [])];
    const categoriesWithImages = allCategories.filter(cat => cat.imageUrl).length;
    
    setDashboardStats({
      totalCategories: allCategories.length,
      productCategories: productCats.length,
      serviceCategories: serviceCats.length,
      // rental count not included in dashboardStats object previously; keep compatibility by exposing total only
      categoriesWithImages: categoriesWithImages,
      categoriesWithoutImages: allCategories.length - categoriesWithImages
    });
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const showMessage = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3000);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageName(file.name);
      if (editingCategory) {
        setEditingCategory({ ...editingCategory, image: file });
      } else {
        setNewCategory({ ...newCategory, image: file });
      }
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddCategory = async (forceType) => {
    const name = (newCategory.name || '').trim();
    const subtitle = (newCategory.subtitle || '').trim();
    const type = (forceType || newCategory.type || '').trim();
    if (!name || !subtitle || !type) {
      showMessage('Name, subtitle and type are required', 'error');
      return;
    }
    if (!newCategory.image) {
      showMessage('Image is required', 'error');
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
  formData.append('name', newCategory.name);
  formData.append('subtitle', newCategory.subtitle);
  formData.append('type', type);
      if (newCategory.image) {
        formData.append('image', newCategory.image);
      }

  await axios.post('http://localhost:5000/api/category/categories', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      showMessage('Category added successfully', 'success');
  // Reset form keeping current active section type
  const resetType = activeSection === 'service' ? 'service' : (activeSection === 'rental' ? 'rental' : 'product');
  setNewCategory({ name: '', subtitle: '', type: resetType, image: null });
      setImagePreview(null);
      setImageName('');
      fetchCategories();
    } catch (error) {
      const msg = error?.response?.data?.message || 'Failed to add category';
      showMessage(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEditCategory = async () => {
    const name = (editingCategory.name || '').trim();
    const subtitle = (editingCategory.subtitle || '').trim();
    if (!name || !subtitle) {
      showMessage('Name and subtitle are required', 'error');
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('name', editingCategory.name);
      formData.append('subtitle', editingCategory.subtitle);
      if (editingCategory.image && typeof editingCategory.image !== 'string') {
        formData.append('image', editingCategory.image);
      }

  await axios.put(`http://localhost:5000/api/category/categories/${editingCategory._id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      showMessage('Category updated successfully', 'success');
      setEditingCategory(null);
      setImagePreview(null);
      setImageName('');
      fetchCategories();
    } catch (error) {
      const msg = error?.response?.data?.message || 'Failed to update category';
      showMessage(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;

    try {
      setLoading(true);
  await axios.delete(`http://localhost:5000/api/category/categories/${id}`);
      showMessage('Category deleted successfully', 'success');
      fetchCategories();
    } catch (error) {
      showMessage('Failed to delete category', 'error');
    } finally {
      setLoading(false);
    }
  };

  const startEditing = (category) => {
    setEditingCategory({ ...category });
    setImagePreview(category.imageUrl ? toAbsoluteUrl(category.imageUrl) : null);
    setImageName(category.imageUrl ? 'Current image' : '');
    // Switch to the appropriate section based on category type
    if (category.type === 'product') setActiveSection('product');
    else if (category.type === 'service') setActiveSection('service');
    else if (category.type === 'rental') setActiveSection('rental');
    
    // Scroll to top when editing
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditing = () => {
    setEditingCategory(null);
    setImagePreview(null);
    setImageName('');
  };

  const toggleSection = (section) => {
    if (activeSection === section) {
      setActiveSection('dashboard');
    } else {
      setActiveSection(section);
      // Clear editing when switching sections
      if (editingCategory) {
        cancelEditing();
      }
      // Ensure new category form type matches target section when not editing
      if (!editingCategory) {
        setNewCategory(prev => ({ ...prev, type: section === 'service' ? 'service' : 'product' }));
      }
    }
  };

  // Filtered product categories (simple client-side filter)
  const filteredProductCategories = useMemo(() => {
    return productCategories.filter(cat => {
      const text = cat.name.toLowerCase();
      return text.includes(productSearch.toLowerCase());
    });
  }, [productCategories, productSearch]);

  const filteredServiceCategories = useMemo(() => {
    return serviceCategories.filter(cat => {
      const text = cat.name.toLowerCase();
      return text.includes(serviceSearch.toLowerCase());
    });
  }, [serviceCategories, serviceSearch]);

  const filteredRentalCategories = useMemo(() => {
    return rentalCategories.filter(cat => {
      const text = cat.name.toLowerCase();
      return text.includes(rentalSearch.toLowerCase());
    });
  }, [rentalCategories, rentalSearch]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Category Management</h1>
        <p className={styles.subtitle}>Create and manage product and service categories</p>
        <div className={styles.titleBar}></div>
      </div>

      {message.text && (
        <div className={`${styles.message} ${styles[message.type]}`}>
          <span className={styles.messageIcon}>
            {message.type === 'success' ? '✓' : '⚠'}
          </span>
          {message.text}
        </div>
      )}

      {/* Dashboard Stats */}
      {activeSection === 'dashboard' && (
        <div className={styles.dashboard}>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statHeaderRow}>
                <span className={styles.statIcon}>💍</span>
                <span className={styles.statTitle}>Wedding Product Categories</span>
              </div>
              <h3 className={styles.statNumber}>{dashboardStats.productCategories}</h3>
              <button className={styles.statAction} onClick={() => toggleSection('product')}>
                Manage and View →
              </button>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statHeaderRow}>
                <span className={styles.statIcon}>💄</span>
                <span className={styles.statTitle}>Parlor Service Categories</span>
              </div>
              <h3 className={styles.statNumber}>{dashboardStats.serviceCategories}</h3>
              <button className={styles.statAction} onClick={() => toggleSection('service')}>
                Manage and View →
              </button>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statHeaderRow}>
                <span className={styles.statIcon}>🏷️</span>
                <span className={styles.statTitle}>Rental Categories</span>
              </div>
              <h3 className={styles.statNumber}>{rentalCategories.length}</h3>
              <button className={styles.statAction} onClick={() => toggleSection('rental')}>
                Manage and View →
              </button>
            </div>
          </div>

          <div className={styles.servicesOverview}>
            <div className={styles.servicesSection}>
              <h2 className={styles.servicesTitle}>Wedding Product Categories</h2>
              <div className={styles.servicesList}>
                {productCategories.length > 0 ? (
                  productCategories.map((category, index) => (
                    <div key={category._id} className={styles.serviceItem}>
                      <span className={styles.serviceNumber}>{index + 1}.</span>
                      <span className={styles.serviceName}>{category.name}</span>
                    </div>
                  ))
                ) : (
                  <p className={styles.noServices}>No product categories added yet</p>
                )}
              </div>
            </div>

            <div className={styles.servicesSection}>
              <h2 className={styles.servicesTitle}>Parlor Service Categories</h2>
              <div className={styles.servicesList}>
                {serviceCategories.length > 0 ? (
                  serviceCategories.map((category, index) => (
                    <div key={category._id} className={styles.serviceItem}>
                      <span className={styles.serviceNumber}>{index + 1}.</span>
                      <span className={styles.serviceName}>{category.name}</span>
                    </div>
                  ))
                ) : (
                  <p className={styles.noServices}>No service categories added yet</p>
                )}
              </div>
            </div>

            <div className={styles.servicesSection}>
              <h2 className={styles.servicesTitle}>Rental Categories</h2>
              <div className={styles.servicesList}>
                {rentalCategories.length > 0 ? (
                  rentalCategories.map((category, index) => (
                    <div key={category._id} className={styles.serviceItem}>
                      <span className={styles.serviceNumber}>{index + 1}.</span>
                      <span className={styles.serviceName}>{category.name}</span>
                    </div>
                  ))
                ) : (
                  <p className={styles.noServices}>No rental categories added yet</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Product Categories Section */}
      {activeSection === 'product' && (
        <div className={styles.categorySection}>
          <div className={styles.sectionHeader}>
            <button className={styles.backButton} onClick={() => setActiveSection('dashboard')}>
              ← Back 
            </button>
            <h2 className={styles.sectionTitle}>
              Product Categories
            </h2>
            <div className={styles.sectionHeaderRight}>
              <div className={styles.sectionCount}>{productCategories.length} categories</div>
            </div>
          </div>

          {/* (Toolbar moved below form; removed duplicate here) */}
          {/* Toolbar moved below form; removed from here */}

          <div className={styles.formAndPreview}>
            {/* Left: Form */}
            <div className={styles.formSection}>
              <div className={styles.formHeader}>
                <h2 className={styles.formTitle}>
                  {editingCategory ? 'Edit Category' : 'Add New Product Category'}
                </h2>
              </div>

              <div className={styles.formGrid}>
                {/* Left column: text fields */}
                <div className={styles.formCol}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Category Name</label>
                    <input
                      type="text"
                      placeholder="Enter category name"
                      className={styles.input}
                      value={editingCategory ? editingCategory.name : newCategory.name}
                      onChange={(e) => editingCategory
                        ? setEditingCategory({ ...editingCategory, name: e.target.value })
                        : setNewCategory({ ...newCategory, name: e.target.value })
                      }
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Subtitle</label>
                    <input
                      type="text"
                      placeholder="Enter category subtitle"
                      className={styles.input}
                      value={editingCategory ? editingCategory.subtitle : newCategory.subtitle}
                      onChange={(e) => editingCategory
                        ? setEditingCategory({ ...editingCategory, subtitle: e.target.value })
                        : setNewCategory({ ...newCategory, subtitle: e.target.value })
                      }
                    />
                  </div>
                </div>

                {/* Right column: image field */}
                <div className={styles.formCol}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Image</label>
                    <div className={styles.fileInputContainer}>
                      <input
                        id="catImage"
                        type="file"
                        accept="image/*"
                        className={styles.hiddenFileInput}
                        onChange={handleImageChange}
                      />
                      <label htmlFor="catImage" className={styles.fileButton}>
                        <span className={styles.fileButtonIcon}>📁</span>
                        Choose Image
                      </label>
                      {imageName && <span className={styles.imageName}>{imageName}</span>}
                    </div>
                    {imagePreview && (
                      <div className={styles.imagePreview}>
                        <img src={imagePreview} alt="Preview" />
                        <button
                          type="button"
                          className={styles.removeImageBtn}
                          onClick={() => {
                            setImagePreview(null);
                            setImageName('');
                            if (editingCategory) {
                              setEditingCategory({ ...editingCategory, image: null });
                            } else {
                              setNewCategory({ ...newCategory, image: null });
                            }
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.formActions}>
                {editingCategory ? (
                  <>
                    <button
                      className={styles.cancelButton}
                      onClick={cancelEditing}
                      disabled={loading}
                    >
                      Cancel
                    </button>
                    <button
                      className={styles.primaryButton}
                      onClick={handleEditCategory}
                      disabled={loading}
                    >
                      {loading ? <span className={styles.spinner}></span> : 'Update Category'}
                    </button>
                  </>
                ) : (
                  <button
                    className={styles.primaryButton}
                    onClick={handleAddCategory}
                    disabled={loading}
                  >
                    {loading ? <span className={styles.spinner}></span> : 'Add Category'}
                  </button>
                )}
              </div>
            </div>

            {/* Right: Live Preview */}
            <div className={styles.previewSection}>
              {(() => {
                const data = editingCategory || newCategory;
                const placeholderImg = '/profile.png';
                const imgSrc = imagePreview || (data.imageUrl ? toAbsoluteUrl(data.imageUrl) : placeholderImg);
                const title = data.name?.trim() || 'Category Name';
                const subtitle = data.subtitle?.trim() || 'Subtitle will appear here';
                
                return (
                  <div className={styles.card}>
                    <div className={styles.cardImage}>
                      {imgSrc ? (
                        <img src={imgSrc} alt="category" />
                      ) : (
                        <div className={styles.imagePlaceholder}>
                          <span className={styles.placeholderIcon}>📷</span>
                          No Image
                        </div>
                      )}
                    </div>
                    <div className={styles.cardContent}>
                      <h3 className={styles.cardTitle}>{title}</h3>
                      <p className={styles.cardSubtitle}>{subtitle}</p>
                      <div className={styles.cardDivider1}></div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Product Categories List */}
          <div className={styles.listToolbar}>
            <div className={styles.toolbarLeft}>
              <h3 className={styles.toolbarTitle}>All Categories</h3>
              <input
                type="text"
                placeholder="Search..."
                className={styles.searchInput}
                value={productSearch}
                onChange={(e)=>setProductSearch(e.target.value)}
              />
              {productSearch && (
                <button
                  type="button"
                  className={styles.clearSearchBtn}
                  onClick={()=>setProductSearch('')}
                  aria-label="Clear search"
                >×</button>
              )}
            </div>
            <div className={styles.toolbarRight}>
              <div className={styles.viewToggle}>
                <button 
                  className={productView === 'table' ? styles.viewActive : ''} 
                  onClick={() => setProductView('table')}
                >Table View</button>
                <button 
                  className={productView === 'gallery' ? styles.viewActive : ''} 
                  onClick={() => setProductView('gallery')}
                >Gallery View</button>
              </div>
            </div>
          </div>
          {filteredProductCategories.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📦</div>
              <p className={styles.emptyMessage}>No product categories yet</p>
              <p className={styles.emptySubtext}>Add your first product category above</p>
            </div>
          ) : productView === 'table' ? (
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Name</th>
                    <th>Subtitle</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProductCategories.map(category => (
                    <tr key={category._id}>
                      <td className={styles.tableImageCell}>
                        {category.imageUrl ? (
                          <img className={styles.tableThumb} src={toAbsoluteUrl(category.imageUrl)} alt={category.name} />
                        ) : (
                          <div className={styles.tableNoImg}>No Image</div>
                        )}
                      </td>
                      <td className={styles.tableName}>{category.name}</td>
                      <td className={styles.tableSubtitle}>{category.subtitle}</td>
                      <td className={styles.tableActions}>
                        <button className={styles.editButton} onClick={() => startEditing(category)} disabled={loading}>
                          <span className={styles.buttonIcon}>✏️</span> Edit
                        </button>
                        <button className={styles.deleteButton} onClick={() => handleDeleteCategory(category._id)} disabled={loading}>
                          <span className={styles.buttonIcon}>🗑️</span> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={styles.cardsGrid}>
              {filteredProductCategories.map(category => (
                <div key={category._id} className={styles.card}>
                  <div className={styles.cardImage}>
                    {category.imageUrl ? (
                      <img src={toAbsoluteUrl(category.imageUrl)} alt={category.name} />
                    ) : (
                      <div className={styles.imagePlaceholder}>
                        <span className={styles.placeholderIcon}>📷</span>
                        No Image
                      </div>
                    )}
                  </div>
                  <div className={styles.cardContent}>
                    <h3 className={styles.cardTitle}>{category.name}</h3>
                    <p className={styles.cardSubtitle}>{category.subtitle}</p>
                    <div className={styles.cardDivider1}></div>
                  </div>
                  <div className={styles.galleryCardActions}>
                    <button className={styles.editButton} onClick={() => startEditing(category)} disabled={loading}>
                      <span className={styles.buttonIcon}>✏️</span> Edit
                    </button>
                    <button className={styles.deleteButton} onClick={() => handleDeleteCategory(category._id)} disabled={loading}>
                      <span className={styles.buttonIcon}>🗑️</span> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Service Categories Section */}
      {activeSection === 'service' && (
        <div className={styles.categorySection}>
          <div className={styles.sectionHeader}>
            <button className={styles.backButton} onClick={() => setActiveSection('dashboard')}>
              ← Back 
            </button>
            <h2 className={styles.sectionTitle}>
              Service Categories
            </h2>
            <div className={styles.sectionHeaderRight}>
              <div className={styles.sectionCount}>{serviceCategories.length} categories</div>
            </div>
          </div>

          <div className={styles.formAndPreview}>
            {/* Left: Form */}
            <div className={styles.formSection}>
              <div className={styles.formHeader}>
                <h2 className={styles.formTitle}>
                  {editingCategory ? 'Edit Category' : 'Add New Service Category'}
                </h2>
              </div>

              <div className={styles.formGrid}>
                {/* Left column: text fields */}
                <div className={styles.formCol}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Category Name</label>
                    <input
                      type="text"
                      placeholder="Enter category name"
                      className={styles.input}
                      value={editingCategory ? editingCategory.name : newCategory.name}
                      onChange={(e) => editingCategory
                        ? setEditingCategory({ ...editingCategory, name: e.target.value })
                        : setNewCategory({ ...newCategory, name: e.target.value })
                      }
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Subtitle</label>
                    <input
                      type="text"
                      placeholder="Enter category subtitle"
                      className={styles.input}
                      value={editingCategory ? editingCategory.subtitle : newCategory.subtitle}
                      onChange={(e) => editingCategory
                        ? setEditingCategory({ ...editingCategory, subtitle: e.target.value })
                        : setNewCategory({ ...newCategory, subtitle: e.target.value })
                      }
                    />
                  </div>
                </div>

                {/* Right column: image field */}
                <div className={styles.formCol}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Image</label>
                    <div className={styles.fileInputContainer}>
                      <input
                        id="catImage"
                        type="file"
                        accept="image/*"
                        className={styles.hiddenFileInput}
                        onChange={handleImageChange}
                      />
                      <label htmlFor="catImage" className={styles.fileButton}>
                        <span className={styles.fileButtonIcon}>📁</span>
                        Choose Image
                      </label>
                      {imageName && <span className={styles.imageName}>{imageName}</span>}
                    </div>
                    {imagePreview && (
                      <div className={styles.imagePreview}>
                        <img src={imagePreview} alt="Preview" />
                        <button
                          type="button"
                          className={styles.removeImageBtn}
                          onClick={() => {
                            setImagePreview(null);
                            setImageName('');
                            if (editingCategory) {
                              setEditingCategory({ ...editingCategory, image: null });
                            } else {
                              setNewCategory({ ...newCategory, image: null });
                            }
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.formActions}>
                {editingCategory ? (
                  <>
                    <button
                      className={styles.cancelButton}
                      onClick={cancelEditing}
                      disabled={loading}
                    >
                      Cancel
                    </button>
                    <button
                      className={styles.primaryButton}
                      onClick={handleEditCategory}
                      disabled={loading}
                    >
                      {loading ? <span className={styles.spinner}></span> : 'Update Category'}
                    </button>
                  </>
                ) : (
                  <button
                    className={styles.primaryButton}
                    onClick={handleAddCategory}
                    disabled={loading}
                  >
                    {loading ? <span className={styles.spinner}></span> : 'Add Category'}
                  </button>
                )}
              </div>
            </div>

            {/* Right: Live Preview */}
            <div className={styles.previewSection}>
              {(() => {
                const data = editingCategory || newCategory;
                const placeholderImg = '/profile.png';
                const imgSrc = imagePreview || (data.imageUrl ? toAbsoluteUrl(data.imageUrl) : placeholderImg);
                const title = data.name?.trim() || 'Category Name';
                const subtitle = data.subtitle?.trim() || 'Subtitle will appear here';
                
                return (
                  <div className={styles.card}>
                    <div className={styles.cardImage}>
                      {imgSrc ? (
                        <img src={imgSrc} alt="category" />
                      ) : (
                        <div className={styles.imagePlaceholder}>
                          <span className={styles.placeholderIcon}>📷</span>
                          No Image
                        </div>
                      )}
                    </div>
                    <div className={styles.cardContent}>
                      <h3 className={styles.cardTitle}>{title}</h3>
                      <p className={styles.cardSubtitle}>{subtitle}</p>
                      <div className={styles.cardDivider1}></div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Service Categories List */}
          <div className={styles.listToolbar}>
            <div className={styles.toolbarLeft}>
              <h3 className={styles.toolbarTitle}>All Categories</h3>
              <input
                type="text"
                placeholder="Search..."
                className={styles.searchInput}
                value={serviceSearch}
                onChange={(e)=>setServiceSearch(e.target.value)}
              />
              {serviceSearch && (
                <button
                  type="button"
                  className={styles.clearSearchBtn}
                  onClick={()=>setServiceSearch('')}
                  aria-label="Clear search"
                >×</button>
              )}
            </div>
            <div className={styles.toolbarRight}>
              <div className={styles.viewToggle}>
                <button 
                  className={serviceView === 'table' ? styles.viewActive : ''} 
                  onClick={() => setServiceView('table')}
                >Table View</button>
                <button 
                  className={serviceView === 'gallery' ? styles.viewActive : ''} 
                  onClick={() => setServiceView('gallery')}
                >Gallery View</button>
              </div>
            </div>
          </div>
          {filteredServiceCategories.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🔧</div>
              <p className={styles.emptyMessage}>No service categories yet</p>
              <p className={styles.emptySubtext}>Add your first service category above</p>
            </div>
          ) : serviceView === 'table' ? (
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Name</th>
                    <th>Subtitle</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredServiceCategories.map(category => (
                    <tr key={category._id}>
                      <td className={styles.tableImageCell}>
                        {category.imageUrl ? (
                          <img className={styles.tableThumb} src={toAbsoluteUrl(category.imageUrl)} alt={category.name} />
                        ) : (
                          <div className={styles.tableNoImg}>No Image</div>
                        )}
                      </td>
                      <td className={styles.tableName}>{category.name}</td>
                      <td className={styles.tableSubtitle}>{category.subtitle}</td>
                      <td className={styles.tableActions}>
                        <button className={styles.editButton} onClick={() => startEditing(category)} disabled={loading}>
                          <span className={styles.buttonIcon}>✏️</span> Edit
                        </button>
                        <button className={styles.deleteButton} onClick={() => handleDeleteCategory(category._id)} disabled={loading}>
                          <span className={styles.buttonIcon}>🗑️</span> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={styles.cardsGrid}>
              {filteredServiceCategories.map(category => (
                <div key={category._id} className={styles.card}>
                  <div className={styles.cardImage}>
                    {category.imageUrl ? (
                      <img src={toAbsoluteUrl(category.imageUrl)} alt={category.name} />
                    ) : (
                      <div className={styles.imagePlaceholder}>
                        <span className={styles.placeholderIcon}>📷</span>
                        No Image
                      </div>
                    )}
                  </div>
                  <div className={styles.cardContent}>
                    <h3 className={styles.cardTitle}>{category.name}</h3>
                    <p className={styles.cardSubtitle}>{category.subtitle}</p>
                    <div className={styles.cardDivider1}></div>
                  </div>
                  <div className={styles.galleryCardActions}>
                    <button className={styles.editButton} onClick={() => startEditing(category)} disabled={loading}>
                      <span className={styles.buttonIcon}>✏️</span> Edit
                    </button>
                    <button className={styles.deleteButton} onClick={() => handleDeleteCategory(category._id)} disabled={loading}>
                      <span className={styles.buttonIcon}>🗑️</span> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* Rental Categories Section */}
      {activeSection === 'rental' && (
        <div className={styles.categorySection}>
          <div className={styles.sectionHeader}>
            <button className={styles.backButton} onClick={() => setActiveSection('dashboard')}>
              ← Back 
            </button>
            <h2 className={styles.sectionTitle}>
              Rental Categories
            </h2>
            <div className={styles.sectionHeaderRight}>
              <div className={styles.sectionCount}>{rentalCategories.length} categories</div>
            </div>
          </div>

          <div className={styles.formAndPreview}>
            {/* Left: Form */}
            <div className={styles.formSection}>
              <div className={styles.formHeader}>
                <h2 className={styles.formTitle}>
                  {editingCategory ? 'Edit Category' : 'Add New Rental Category'}
                </h2>
              </div>

              <div className={styles.formGrid}>
                {/* Left column: text fields */}
                <div className={styles.formCol}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Category Name</label>
                    <input
                      type="text"
                      placeholder="Enter category name"
                      className={styles.input}
                      value={editingCategory ? editingCategory.name : newCategory.name}
                      onChange={(e) => editingCategory
                        ? setEditingCategory({ ...editingCategory, name: e.target.value })
                        : setNewCategory({ ...newCategory, name: e.target.value })
                      }
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Subtitle</label>
                    <input
                      type="text"
                      placeholder="Enter category subtitle"
                      className={styles.input}
                      value={editingCategory ? editingCategory.subtitle : newCategory.subtitle}
                      onChange={(e) => editingCategory
                        ? setEditingCategory({ ...editingCategory, subtitle: e.target.value })
                        : setNewCategory({ ...newCategory, subtitle: e.target.value })
                      }
                    />
                  </div>
                </div>

                {/* Right column: image field */}
                <div className={styles.formCol}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Image</label>
                    <div className={styles.fileInputContainer}>
                      <input
                        id="catImage"
                        type="file"
                        accept="image/*"
                        className={styles.hiddenFileInput}
                        onChange={handleImageChange}
                      />
                      <label htmlFor="catImage" className={styles.fileButton}>
                        <span className={styles.fileButtonIcon}>📁</span>
                        Choose Image
                      </label>
                      {imageName && <span className={styles.imageName}>{imageName}</span>}
                    </div>
                    {imagePreview && (
                      <div className={styles.imagePreview}>
                        <img src={imagePreview} alt="Preview" />
                        <button
                          type="button"
                          className={styles.removeImageBtn}
                          onClick={() => {
                            setImagePreview(null);
                            setImageName('');
                            if (editingCategory) {
                              setEditingCategory({ ...editingCategory, image: null });
                            } else {
                              setNewCategory({ ...newCategory, image: null });
                            }
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.formActions}>
                {editingCategory ? (
                  <>
                    <button
                      className={styles.cancelButton}
                      onClick={cancelEditing}
                      disabled={loading}
                    >
                      Cancel
                    </button>
                    <button
                      className={styles.primaryButton}
                      onClick={handleEditCategory}
                      disabled={loading}
                    >
                      {loading ? <span className={styles.spinner}></span> : 'Update Category'}
                    </button>
                  </>
                ) : (
                  <button
                    className={styles.primaryButton}
                    onClick={() => handleAddCategory('rental')}
                    disabled={loading}
                  >
                    {loading ? <span className={styles.spinner}></span> : 'Add Category'}
                  </button>
                )}
              </div>
            </div>

            {/* Right: Live Preview */}
            <div className={styles.previewSection}>
              {(() => {
                const data = editingCategory || newCategory;
                const placeholderImg = '/profile.png';
                const imgSrc = imagePreview || (data.imageUrl ? toAbsoluteUrl(data.imageUrl) : placeholderImg);
                const title = data.name?.trim() || 'Category Name';
                const subtitle = data.subtitle?.trim() || 'Subtitle will appear here';
                
                return (
                  <div className={styles.card}>
                    <div className={styles.cardImage}>
                      {imgSrc ? (
                        <img src={imgSrc} alt="category" />
                      ) : (
                        <div className={styles.imagePlaceholder}>
                          <span className={styles.placeholderIcon}>📷</span>
                          No Image
                        </div>
                      )}
                    </div>
                    <div className={styles.cardContent}>
                      <h3 className={styles.cardTitle}>{title}</h3>
                      <p className={styles.cardSubtitle}>{subtitle}</p>
                      <div className={styles.cardDivider1}></div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Rental Categories List */}
          <div className={styles.listToolbar}>
            <div className={styles.toolbarLeft}>
              <h3 className={styles.toolbarTitle}>All Categories</h3>
              <input
                type="text"
                placeholder="Search..."
                className={styles.searchInput}
                value={rentalSearch}
                onChange={(e)=>setRentalSearch(e.target.value)}
              />
              {rentalSearch && (
                <button
                  type="button"
                  className={styles.clearSearchBtn}
                  onClick={()=>setRentalSearch('')}
                  aria-label="Clear search"
                >×</button>
              )}
            </div>
            <div className={styles.toolbarRight}>
              <div className={styles.viewToggle}>
                <button 
                  className={rentalView === 'table' ? styles.viewActive : ''} 
                  onClick={() => setRentalView('table')}
                >Table View</button>
                <button 
                  className={rentalView === 'gallery' ? styles.viewActive : ''} 
                  onClick={() => setRentalView('gallery')}
                >Gallery View</button>
              </div>
            </div>
          </div>
          {filteredRentalCategories.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🏷️</div>
              <p className={styles.emptyMessage}>No rental categories yet</p>
              <p className={styles.emptySubtext}>Add your first rental category above</p>
            </div>
          ) : rentalView === 'table' ? (
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Name</th>
                    <th>Subtitle</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRentalCategories.map(category => (
                    <tr key={category._id}>
                      <td className={styles.tableImageCell}>
                        {category.imageUrl ? (
                          <img className={styles.tableThumb} src={toAbsoluteUrl(category.imageUrl)} alt={category.name} />
                        ) : (
                          <div className={styles.tableNoImg}>No Image</div>
                        )}
                      </td>
                      <td className={styles.tableName}>{category.name}</td>
                      <td className={styles.tableSubtitle}>{category.subtitle}</td>
                      <td className={styles.tableActions}>
                        <button className={styles.editButton} onClick={() => startEditing(category)} disabled={loading}>
                          <span className={styles.buttonIcon}>✏️</span> Edit
                        </button>
                        <button className={styles.deleteButton} onClick={() => handleDeleteCategory(category._id)} disabled={loading}>
                          <span className={styles.buttonIcon}>🗑️</span> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={styles.cardsGrid}>
              {filteredRentalCategories.map(category => (
                <div key={category._id} className={styles.card}>
                  <div className={styles.cardImage}>
                    {category.imageUrl ? (
                      <img src={toAbsoluteUrl(category.imageUrl)} alt={category.name} />
                    ) : (
                      <div className={styles.imagePlaceholder}>
                        <span className={styles.placeholderIcon}>📷</span>
                        No Image
                      </div>
                    )}
                  </div>
                  <div className={styles.cardContent}>
                    <h3 className={styles.cardTitle}>{category.name}</h3>
                    <p className={styles.cardSubtitle}>{category.subtitle}</p>
                    <div className={styles.cardDivider1}></div>
                  </div>
                  <div className={styles.galleryCardActions}>
                    <button className={styles.editButton} onClick={() => startEditing(category)} disabled={loading}>
                      <span className={styles.buttonIcon}>✏️</span> Edit
                    </button>
                    <button className={styles.deleteButton} onClick={() => handleDeleteCategory(category._id)} disabled={loading}>
                      <span className={styles.buttonIcon}>🗑️</span> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AddCategory;