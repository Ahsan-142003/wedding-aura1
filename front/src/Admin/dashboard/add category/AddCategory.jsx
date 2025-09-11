import React, { useEffect, useState } from 'react';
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
  const [productView, setProductView] = useState('table'); // 'gallery' | 'table'
  const [serviceView, setServiceView] = useState('table'); // 'gallery' | 'table'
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

  // Fetch categories from the backend
  const fetchCategories = async () => {
    try {
      setLoading(true);
      const [prodRes, servRes] = await Promise.all([
        axios.get('http://localhost:5000/api/admin/categories/product'),
        axios.get('http://localhost:5000/api/admin/categories/service')
      ]);
      setProductCategories(prodRes.data || []);
      setServiceCategories(servRes.data || []);
    } catch (error) {
      showMessage('Failed to fetch categories', 'error');
    } finally {
      setLoading(false);
    }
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

  const handleAddCategory = async () => {
    const name = (newCategory.name || '').trim();
    const subtitle = (newCategory.subtitle || '').trim();
    const type = (newCategory.type || '').trim();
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
      formData.append('type', newCategory.type);
      if (newCategory.image) {
        formData.append('image', newCategory.image);
      }

  await axios.post('http://localhost:5000/api/admin/categories', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      showMessage('Category added successfully', 'success');
      setNewCategory({ name: '', subtitle: '', type: 'product', image: null });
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

  await axios.put(`http://localhost:5000/api/admin/categories/${editingCategory._id}`, formData, {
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
      await axios.delete(`http://localhost:5000/api/admin/categories/${id}`);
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
  };

  const cancelEditing = () => {
    setEditingCategory(null);
    setImagePreview(null);
    setImageName('');
  };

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

      <div className={styles.formAndPreview}>
        {/* Left: Form */}
        <div className={styles.formSection}>
          <div className={styles.formHeader}>
            <h2 className={styles.formTitle}>
              {editingCategory ? 'Edit Category' : 'Add New Category'}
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

              <div className={styles.formGroup}>
                <label className={styles.label}>Type</label>
                <div className={styles.typeSelector}>
                  <button
                    type="button"
                    className={`${styles.typeButton} ${(editingCategory ? editingCategory.type : newCategory.type) === 'product' ? styles.typeButtonActive : ''}`}
                    onClick={() => editingCategory
                      ? setEditingCategory({ ...editingCategory, type: 'product' })
                      : setNewCategory({ ...newCategory, type: 'product' })
                    }
                    disabled={!!editingCategory}
                  >
                    Product
                  </button>
                  <button
                    type="button"
                    className={`${styles.typeButton} ${(editingCategory ? editingCategory.type : newCategory.type) === 'service' ? styles.typeButtonActive : ''}`}
                    onClick={() => editingCategory
                      ? setEditingCategory({ ...editingCategory, type: 'service' })
                      : setNewCategory({ ...newCategory, type: 'service' })
                    }
                    disabled={!!editingCategory}
                  >
                    Service
                  </button>
                </div>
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
              <div className={styles.previewCard}>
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
              </div>
            );
          })()}
        </div>
      </div>

      <div className={styles.categoriesContainer}>
        <div className={styles.categorySection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              Product Categories
            </h2>
            <div className={styles.sectionHeaderRight}>
              <div className={styles.sectionCount}>{productCategories.length} categories</div>
              <div className={styles.viewToggle}>
                <button className={productView === 'gallery' ? styles.viewActive : ''} onClick={() => setProductView('gallery')}>Gallery</button>
                <button className={productView === 'table' ? styles.viewActive : ''} onClick={() => setProductView('table')}>Table</button>
              </div>
            </div>
          </div>
          {productCategories.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📦</div>
              <p className={styles.emptyMessage}>No product categories yet</p>
              <p className={styles.emptySubtext}>Add your first product category above</p>
            </div>
          ) : (
            productView === 'table' ? (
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
                    {productCategories.map(category => (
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
                {productCategories.map(category => (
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
                    <div className={styles.cardActions}>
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
            )
          )}
        </div>

        <div className={styles.categorySection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              Service Categories
            </h2>
            <div className={styles.sectionHeaderRight}>
              <div className={styles.sectionCount}>{serviceCategories.length} categories</div>
              <div className={styles.viewToggle}>
                <button className={serviceView === 'gallery' ? styles.viewActive : ''} onClick={() => setServiceView('gallery')}>Gallery</button>
                <button className={serviceView === 'table' ? styles.viewActive : ''} onClick={() => setServiceView('table')}>Table</button>
              </div>
            </div>
          </div>
          {serviceCategories.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🔧</div>
              <p className={styles.emptyMessage}>No service categories yet</p>
              <p className={styles.emptySubtext}>Add your first service category above</p>
            </div>
          ) : (
            serviceView === 'table' ? (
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
                    {serviceCategories.map(category => (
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
                {serviceCategories.map(category => (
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
                    <div className={styles.cardActions}>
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
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default AddCategory;