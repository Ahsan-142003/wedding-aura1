import React, { useEffect, useState, useMemo, useCallback } from 'react';
import axios from 'axios';
import styles from './AddCategory.module.css';

const AddCategory = () => {
  const toAbsoluteUrl = (url) => {
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    return `http://localhost:5000${url.startsWith('/') ? url : '/' + url}`;
  };

  const [categories, setCategories] = useState({
    product: [],
    service: [],
    rental: [],
    customize: []
  });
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
  const [viewMode, setViewMode] = useState('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({
    total: 0,
    product: 0,
    service: 0,
    rental: 0,
    customize: 0
  });

  const categoryTypes = {
    product: { name: 'Product', icon: '💍', color: '#4f46e5' },
    service: { name: 'Service', icon: '💄', color: '#ec4899' },
    rental: { name: 'Rental', icon: '🏷️', color: '#f59e0b' },
    customize: { name: 'Customization', icon: '🎨', color: '#10b981' }
  };

  // Message helpers
  const showMessage = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4000);
  };

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const [prodRes, servRes, rentalRes, customizeRes] = await Promise.all([
        axios.get('http://localhost:5000/api/category/categories/product'),
        axios.get('http://localhost:5000/api/category/categories/service'),
        axios.get('http://localhost:5000/api/category/categories/rental'),
        axios.get('http://localhost:5000/api/category/categories/customize')
      ]);

      const productCats = (prodRes.data || []).sort((a, b) => a.name.localeCompare(b.name));
      const serviceCats = (servRes.data || []).sort((a, b) => a.name.localeCompare(b.name));
      const rentalCats = (rentalRes.data || []).sort((a, b) => a.name.localeCompare(b.name));
      const customizeCats = (customizeRes?.data || []).sort((a, b) => a.name.localeCompare(b.name));

      setCategories({
        product: productCats,
        service: serviceCats,
        rental: rentalCats,
        customize: customizeCats
      });

      const allCategories = [...productCats, ...serviceCats, ...rentalCats, ...customizeCats];
      setStats({
        total: allCategories.length,
        product: productCats.length,
        service: serviceCats.length,
        rental: rentalCats.length,
        customize: customizeCats.length
      });
    } catch (error) {
      setMessage({ text: 'Failed to fetch categories', type: 'error' });
      setTimeout(() => setMessage({ text: '', type: '' }), 4000);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageName(file.name);
      if (editingCategory) {
        setEditingCategory({ ...editingCategory, image: file });
      } else {
        setNewCategory({ ...newCategory, image: file });
      }
      
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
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
      formData.append('name', name);
      formData.append('subtitle', subtitle);
      formData.append('type', type);
      formData.append('image', newCategory.image);

      const adminToken = localStorage.getItem('adminToken');
      await axios.post('http://localhost:5000/api/category/categories', formData, {
        headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${adminToken}` }
      });

      showMessage('Category added successfully!', 'success');
      resetForm();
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
      formData.append('name', name);
      formData.append('subtitle', subtitle);
      if (editingCategory.image && typeof editingCategory.image !== 'string') {
        formData.append('image', editingCategory.image);
      }

      const adminToken = localStorage.getItem('adminToken');
      await axios.put(`http://localhost:5000/api/category/categories/${editingCategory._id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${adminToken}` }
      });

      showMessage('Category updated successfully!', 'success');
      cancelEditing();
      fetchCategories();
    } catch (error) {
      const msg = error?.response?.data?.message || 'Failed to update category';
      showMessage(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Are you sure you want to delete this category? This action cannot be undone.')) return;

    try {
      setLoading(true);
      const adminToken = localStorage.getItem('adminToken');
      await axios.delete(`http://localhost:5000/api/category/categories/${id}`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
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
    setActiveSection(category.type);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditing = () => {
    setEditingCategory(null);
    setImagePreview(null);
    setImageName('');
  };

  const resetForm = () => {
    setNewCategory({ name: '', subtitle: '', type: activeSection, image: null });
    setImagePreview(null);
    setImageName('');
  };

  const switchSection = (section) => {
    setActiveSection(section);
    if (!editingCategory) {
      setNewCategory(prev => ({ ...prev, type: section }));
    }
    setSearchTerm('');
    cancelEditing();
  };

  const currentCategories = useMemo(() => {
    const list = categories[activeSection] || [];
    if (!searchTerm) return list;
    return list.filter(cat => 
      cat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cat.subtitle.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [categories, activeSection, searchTerm]);

  const LoadingSpinner = () => (
    <div className={styles.loadingOverlay}>
      <div className={styles.spinnerContainer}>
        <div className={styles.loadingSpinner}></div>
        <p>Loading categories...</p>
      </div>
    </div>
  );

  return (
    <div className={styles.categoryManager}>
      {loading && <LoadingSpinner />}
      
      {/* Header */}
      <div className={styles.managerHeader}>
        <div className={styles.headerContent}>
          <h1 className={styles.managerTitle}>Category Management</h1>
          <p className={styles.managerSubtitle}>Organize and manage all your product and service categories</p>
          <div className={styles.headerGradient}></div>
        </div>
      </div>

      {/* Message Alert */}
      {message.text && (
        <div className={`${styles.messageAlert} ${styles[message.type]}`}>
          <span className={styles.messageIcon}>
            {message.type === 'success' ? '✓' : '⚠'}
          </span>
          <span className={styles.messageText}>{message.text}</span>
          <button 
            className={styles.messageClose}
            onClick={() => setMessage({ text: '', type: '' })}
          >
            ×
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className={styles.navigationTabs}>
        <button 
          className={`${styles.tab} ${activeSection === 'dashboard' ? styles.tabActive : ''}`}
          onClick={() => switchSection('dashboard')}
        >
          <span className={styles.tabIcon}>📊</span>
          Dashboard
        </button>
        {Object.entries(categoryTypes).map(([key, type]) => (
          <button
            key={key}
            className={`${styles.tab} ${activeSection === key ? styles.tabActive : ''}`}
            onClick={() => switchSection(key)}
            style={{ '--accent-color': type.color }}
          >
            <span className={styles.tabIcon}>{type.icon}</span>
            {type.name}
            <span className={styles.tabCount}>{categories[key]?.length || 0}</span>
          </button>
        ))}
      </div>

      {/* Main Content */}
      <div className={styles.mainContent}>
        {/* Dashboard View */}
        {activeSection === 'dashboard' && (
          <div className={styles.dashboardView}>
            {/* Stats Cards */}
            <div className={styles.statsGrid}>
              

              {Object.entries(categoryTypes).map(([key, type]) => (
                <div 
                  key={key} 
                  className={styles.statCard}
                  onClick={() => switchSection(key)}
                >
                  <div className={styles.statIconWrapper} style={{ background: type.color }}>
                    <span>{type.icon}</span>
                  </div>
                  <div className={styles.statInfo}>
                    <h3 className={styles.statNumber}>{stats[key]}</h3>
                    <p className={styles.statLabel}>{type.name} Categories</p>
                  </div>
                  <div className={styles.statArrow}>→</div>
                </div>
              ))}
            </div>

            {/* Quick Actions */}
            <div className={styles.quickActions}>
              <h2 className={styles.actionsTitle}>Quick Actions</h2>
              <div className={styles.actionButtons}>
                {Object.entries(categoryTypes).map(([key, type]) => (
                  <button
                    key={key}
                    className={styles.actionButton}
                    onClick={() => switchSection(key)}
                    style={{ '--action-color': type.color }}
                  >
                    <span className={styles.actionIcon}>+</span>
                    Add {type.name} Category
                  </button>
                ))}
              </div>
            </div>

            {/* Recent Categories */}
            <div className={styles.recentCategories}>
              <h2 className={styles.recentTitle}>Recent Categories</h2>
              <div className={styles.recentGrid}>
                {Object.entries(categories).map(([type, items]) =>
                  items.slice(0, 2).map((category, index) => (
                    <div key={category._id} className={styles.recentItem}>
                      <div className={styles.recentImage}>
                        {category.imageUrl ? (
                          <img src={toAbsoluteUrl(category.imageUrl)} alt={category.name} />
                        ) : (
                          <div className={styles.recentPlaceholder}>
                            {categoryTypes[type]?.icon}
                          </div>
                        )}
                      </div>
                      <div className={styles.recentInfo}>
                        <h4 className={styles.recentName}>{category.name}</h4>
                        <p className={styles.recentSubtitle}>{category.subtitle}</p>
                        <span 
                          className={styles.recentType}
                          style={{ color: categoryTypes[type]?.color }}
                        >
                          {categoryTypes[type]?.name}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Category Type View */}
        {activeSection !== 'dashboard' && (
          <div className={styles.categoryView}>
            {/* View Header */}
            <div className={styles.viewHeader}>
              <div className={styles.headerLeft}>
                <h2 className={styles.viewTitle}>
                  <span className={styles.typeIcon}>{categoryTypes[activeSection]?.icon}</span>
                  {categoryTypes[activeSection]?.name} Categories
                </h2>
                <p className={styles.viewSubtitle}>
                  Manage your {categoryTypes[activeSection]?.name.toLowerCase()} categories and their details
                </p>
              </div>
              <div className={styles.headerRight}>
                <div className={styles.viewControls}>
                  <div className={styles.searchBox}>
                    <span className={styles.searchIcon}>🔍</span>
                    <input
                      type="text"
                      placeholder="Search categories..."
                      className={styles.searchInput}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                      <button 
                        className={styles.clearSearch}
                        onClick={() => setSearchTerm('')}
                      >
                        ×
                      </button>
                    )}
                  </div>
                  <div className={styles.viewToggle}>
                    <button 
                      className={`${styles.viewOption} ${viewMode === 'table' ? styles.viewActive : ''}`}
                      onClick={() => setViewMode('table')}
                    >
                      📋 Table
                    </button>
                    <button 
                      className={`${styles.viewOption} ${viewMode === 'grid' ? styles.viewActive : ''}`}
                      onClick={() => setViewMode('grid')}
                    >
                      🖼️ Grid
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Category Form */}
            <div className={styles.categoryFormSection}>
              <div className={styles.formContainer}>
                <h3 className={styles.formTitle}>
                  {editingCategory ? '✏️ Edit Category' : '➕ Add New Category'}
                </h3>
                
                <div className={styles.formGrid}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Category Name</label>
                    <input
                      type="text"
                      placeholder="Enter category name"
                      className={styles.formInput}
                      value={editingCategory ? editingCategory.name : newCategory.name}
                      onChange={(e) => editingCategory
                        ? setEditingCategory({ ...editingCategory, name: e.target.value })
                        : setNewCategory({ ...newCategory, name: e.target.value })
                      }
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Subtitle</label>
                    <input
                      type="text"
                      placeholder="Enter descriptive subtitle"
                      className={styles.formInput}
                      value={editingCategory ? editingCategory.subtitle : newCategory.subtitle}
                      onChange={(e) => editingCategory
                        ? setEditingCategory({ ...editingCategory, subtitle: e.target.value })
                        : setNewCategory({ ...newCategory, subtitle: e.target.value })
                      }
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Category Image</label>
                    <div className={styles.fileUpload}>
                      <input
                        type="file"
                        accept="image/*"
                        className={styles.fileInput}
                        onChange={handleImageChange}
                        id="categoryImageInput"
                      />
                      <label htmlFor="categoryImageInput" className={styles.uploadButton}>
                        <span className={styles.uploadIcon}>📁</span>
                        Choose Image
                      </label>
                      {imageName && <span className={styles.fileName}>{imageName}</span>}
                    </div>
                  </div>
                </div>

                <div className={styles.formActions}>
                  {editingCategory ? (
                    <>
                      <button
                        className={styles.cancelBtn}
                        onClick={cancelEditing}
                        disabled={loading}
                      >
                        Cancel
                      </button>
                      <button
                        className={styles.saveBtn}
                        onClick={handleEditCategory}
                        disabled={loading}
                      >
                        {loading ? 'Updating...' : 'Update Category'}
                      </button>
                    </>
                  ) : (
                    <button
                      className={styles.addBtn}
                      onClick={() => handleAddCategory(activeSection)}
                      disabled={loading}
                    >
                      {loading ? 'Adding...' : 'Add Category'}
                    </button>
                  )}
                </div>
              </div>

              {/* Live Preview */}
              <div className={styles.previewContainer}>
                <h4 className={styles.previewTitle}>Live Preview</h4>
                <div className={styles.previewCard}>
                  <div className={styles.previewImage}>
                    {imagePreview ? (
                      <img src={imagePreview} alt="Preview" />
                    ) : (
                      <div className={styles.previewPlaceholder}>
                        <span>🖼️</span>
                        <p>Image Preview</p>
                      </div>
                    )}
                  </div>
                  <div className={styles.previewContent}>
                    <h5 className={styles.previewName}>
                      {(editingCategory?.name || newCategory.name) || 'Category Name'}
                    </h5>
                    <p className={styles.previewSubtitle}>
                      {(editingCategory?.subtitle || newCategory.subtitle) || 'Category subtitle will appear here'}
                    </p>
                    <div className={styles.previewBadge}>
                      {categoryTypes[activeSection]?.name}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Categories List */}
            <div className={styles.categoriesList}>
              <div className={styles.listHeader}>
                <h3 className={styles.listTitle}>
                  All {categoryTypes[activeSection]?.name} Categories ({currentCategories.length})
                </h3>
              </div>

              {currentCategories.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIllustration}>📝</div>
                  <h4 className={styles.emptyTitle}>No categories found</h4>
                  <p className={styles.emptyText}>
                    {searchTerm ? 'Try adjusting your search terms' : `Get started by adding your first ${categoryTypes[activeSection]?.name.toLowerCase()} category`}
                  </p>
                </div>
              ) : viewMode === 'table' ? (
                <div className={styles.tableContainer}>
                  <table className={styles.categoriesTable}>
                    <thead>
                      <tr>
                        <th>Image</th>
                        <th>Name</th>
                        <th>Subtitle</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentCategories.map(category => (
                        <tr key={category._id}>
                          <td className={styles.tableImage}>
                            {category.imageUrl ? (
                              <img src={toAbsoluteUrl(category.imageUrl)} alt={category.name} />
                            ) : (
                              <div className={styles.tablePlaceholder}>🖼️</div>
                            )}
                          </td>
                          <td className={styles.tableName}>
                            <strong>{category.name}</strong>
                          </td>
                          <td className={styles.tableSubtitle}>{category.subtitle}</td>
                          <td className={styles.tableActions}>
                            <button 
                              className={styles.editAction}
                              onClick={() => startEditing(category)}
                            >
                              Edit
                            </button>
                            <button 
                              className={styles.deleteAction}
                              onClick={() => handleDeleteCategory(category._id)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className={styles.gridContainer}>
                  {currentCategories.map(category => (
                    <div key={category._id} className={styles.gridCard}>
                      <div className={styles.cardImage}>
                        {category.imageUrl ? (
                          <img src={toAbsoluteUrl(category.imageUrl)} alt={category.name} />
                        ) : (
                          <div className={styles.cardPlaceholder}>
                            {categoryTypes[activeSection]?.icon}
                          </div>
                        )}
                      </div>
                      <div className={styles.cardContent}>
                        <h4 className={styles.cardTitle}>{category.name}</h4>
                        <p className={styles.cardSubtitle}>{category.subtitle}</p>
                        <div className={styles.cardActions}>
                          <button 
                            className={styles.cardEdit}
                            onClick={() => startEditing(category)}
                          >
                            ✏️ Edit
                          </button>
                          <button 
                            className={styles.cardDelete}
                            onClick={() => handleDeleteCategory(category._id)}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AddCategory;