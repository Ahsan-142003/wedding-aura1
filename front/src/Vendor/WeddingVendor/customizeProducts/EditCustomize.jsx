import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiArrowLeft, FiUpload, FiMapPin, FiEdit, FiType } from 'react-icons/fi';
import { FaTrash, FaPlus, FaRuler, FaPalette } from 'react-icons/fa';
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';
import { useNavigate, useParams } from 'react-router-dom';
import styles from './EditCustomize.module.css';

const STANDARD_SIZES = [
  'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL', '5XL',
  '28', '30', '32', '34', '36', '38', '40', '42', '44', '46', '48', '50',
  'Small', 'Medium', 'Large', 'Extra Large',
  '6', '8', '10', '12', '14', '16', '18', '20', '22', '24',
  'Petite', 'Regular', 'Tall', 'Plus Size',
  'One Size', 'Free Size', 'Universal'
];

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const EditCustomize = () => {
    const [vendorCity, setVendorCity] = useState('');
    useEffect(() => {
      // Fetch vendor details from backend using vendor email from localStorage
      const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
      if (vendorInfo && vendorInfo.email) {
        axios.get(`http://localhost:5000/api/vendor/details/${vendorInfo.email}`)
          .then(res => {
            if (res.data && res.data.city) {
              setVendorCity(res.data.city);
              setFormData(prev => ({ ...prev, location: res.data.city }));
            }
          })
          .catch(() => {});
      }
    }, []);
  const { id } = useParams();
  const navigate = useNavigate();

  // Standardized theme management
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return localStorage.getItem('vendorDarkMode') === 'true';
    } catch (e) {
      return false;
    }
  });

  // Theme toggle handler
  const handleThemeToggle = () => {
    setIsDarkMode(prevMode => {
      const newMode = !prevMode;
      try {
        localStorage.setItem('vendorDarkMode', newMode.toString());
        if (newMode) {
          document.body.classList.add('vendorDarkMode');
        } else {
          document.body.classList.remove('vendorDarkMode');
        }
      } catch (error) {
        console.error('Failed to toggle theme:', error);
      }
      return newMode;
    });
  };

  // Apply theme on component mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('vendorDarkMode') === 'true';
      if (saved) {
        document.body.classList.add('vendorDarkMode');
      } else {
        document.body.classList.remove('vendorDarkMode');
      }
    } catch (error) {
      console.error('Failed to apply theme:', error);
    }
  }, []);

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    description: '',
    location: '',
  measurements: '',
  gender: 'Both',
    stock: 0,
    deliveryFee: '',
    // New customization fields
    productionTime: 7,
    minOrderQuantity: 1,
    customizationInstructions: '',
    customizationOptions: [],
    availableColors: [],
    availableSizes: [],
    customSize: ''
  });

  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);
  const [existingGallery, setExistingGallery] = useState([]);
  const [removedExistingImage, setRemovedExistingImage] = useState(false);

  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCatLoading(true);
        setCatError('');
  // Use customization categories (separate from product/wedding categories)
  const res = await axios.get('http://localhost:5000/api/category/categories/customize');
        const sorted = (res.data || []).slice().sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
        setCategories(sorted);
      } catch (err) {
        console.error('Failed to load categories', err);
        setCatError('Failed to load categories');
      } finally {
        setCatLoading(false);
      }
    };
    fetchCategories();
  }, []);

  // Fetch item data
  useEffect(() => {
    const fetchItem = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/customize/${id}`);
        const data = res.data;
        setItem(data);
        
        setFormData(prev => ({
          ...prev,
          name: data.name || '',
          category: data.category || '',
          price: data.price || '',
          description: data.description || '',
          location: data.location || '',
          measurements: data.measurements || '',
          gender: data.gender || data.targetGender || 'Both',
          stock: data.stock ?? 0,
          deliveryFee: data.deliveryFee || '',
          // New fields with fallbacks
          productionTime: data.productionTime || 7,
          minOrderQuantity: data.minOrderQuantity || 1,
          customizationInstructions: data.customizationInstructions || '',
          customizationOptions: data.customizationOptions || [],
          availableColors: data.availableColors || ['#FFFFFF', '#000000'],
          availableSizes: (data.availableSizes || []).filter(size => STANDARD_SIZES.includes(size)),
          customSize: data.customSize
            ? data.customSize
            : (data.availableSizes || [])
                .filter(size => !STANDARD_SIZES.includes(size))
                .join(', ')
        }));
        
        setImagePreviewUrl(data.image ? getImageUrl(data.image) : null);
        setExistingGallery(data.gallery || []);
        setGalleryPreviewUrls([]);
      } catch (err) {
        console.error(err);
        setError('Failed to load customization data');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchItem();
  }, [id]);

  // Customization options handlers
  const addCustomizationOption = () => {
    setFormData(prev => ({
      ...prev,
      customizationOptions: [
        ...prev.customizationOptions,
        {
          type: 'text',
          label: 'New Customization',
          placeholder: 'Enter details',
          required: false,
          maxLength: 50
        }
      ]
    }));
  };

  const updateCustomizationOption = (index, field, value) => {
    setFormData(prev => {
      const updatedOptions = [...prev.customizationOptions];
      updatedOptions[index] = { ...updatedOptions[index], [field]: value };
      return { ...prev, customizationOptions: updatedOptions };
    });
  };

  const removeCustomizationOption = (index) => {
    setFormData(prev => ({
      ...prev,
      customizationOptions: prev.customizationOptions.filter((_, i) => i !== index)
    }));
  };

  const addColorOption = () => {
    setFormData(prev => ({
      ...prev,
      availableColors: [...prev.availableColors, '#FFFFFF']
    }));
  };

  const updateColorOption = (index, color) => {
    setFormData(prev => {
      const updatedColors = [...prev.availableColors];
      updatedColors[index] = color;
      return { ...prev, availableColors: updatedColors };
    });
  };

  const removeColorOption = (index) => {
    setFormData(prev => ({
      ...prev,
      availableColors: prev.availableColors.filter((_, i) => i !== index)
    }));
  };

  const toggleSizeSelection = (sizeLabel) => {
    setFormData(prev => {
      const alreadySelected = prev.availableSizes.includes(sizeLabel);
      const nextSizes = alreadySelected
        ? prev.availableSizes.filter(size => size !== sizeLabel)
        : [...prev.availableSizes, sizeLabel];
      return { ...prev, availableSizes: nextSizes };
    });
  };

  const handleCustomSizeChange = (value) => {
    setFormData(prev => ({ ...prev, customSize: value }));
  };

  // Existing handlers
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      const newUrl = URL.createObjectURL(file);
      setFormData(prev => ({ ...prev, image: file, imageName: file.name }));
      setImagePreviewUrl(newUrl);
      setRemovedExistingImage(false);
    }
  };

  const removeCoverImage = () => {
    if (formData.image) {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
      setFormData(prev => ({ ...prev, image: null, imageName: '' }));
    } else {
      setRemovedExistingImage(true);
      setImagePreviewUrl(null);
    }
  };

  const handleGalleryChange = (e) => {
    const files = e.target.files;
    if (files.length > 10) {
      alert("You can only upload up to 10 gallery images.");
      e.target.value = "";
      setFormData(prev => ({ ...prev, gallery: [], galleryCount: 0 }));
      galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
      setGalleryPreviewUrls([]);
      return;
    }

    galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    const newUrls = Array.from(files).map(file => URL.createObjectURL(file));

    setFormData(prev => ({ ...prev, gallery: Array.from(files), galleryCount: files.length }));
    setGalleryPreviewUrls(newUrls);
    setExistingGallery([]);
  };

  const removeNewGalleryImage = (index) => {
    const updatedFiles = formData.gallery.filter((_, i) => i !== index);
    const removedUrl = galleryPreviewUrls[index];
    if (removedUrl) URL.revokeObjectURL(removedUrl);
    const updatedUrls = galleryPreviewUrls.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, gallery: updatedFiles, galleryCount: updatedFiles.length }));
    setGalleryPreviewUrls(updatedUrls);
  };

  const clearNewGallery = () => {
    galleryPreviewUrls.forEach(u => URL.revokeObjectURL(u));
    setGalleryPreviewUrls([]);
    setFormData(prev => ({ ...prev, gallery: [], galleryCount: 0 }));
  };

  const removeExistingGalleryImage = (index) => {
    setExistingGallery(prev => prev.filter((_, i) => i !== index));
  };

  const clearExistingGallery = () => setExistingGallery([]);

  // Submit handler with new fields
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const toSend = new FormData();
      toSend.append('name', formData.name);
      toSend.append('category', formData.category);
  toSend.append('price', formData.price);
  toSend.append('gender', formData.gender);
      toSend.append('measurements', formData.measurements);
      toSend.append('description', formData.description);
      toSend.append('location', formData.location);
      toSend.append('stock', formData.stock);
      toSend.append('deliveryFee', formData.deliveryFee);
      
      // New customization fields
      toSend.append('productionTime', formData.productionTime);
      toSend.append('minOrderQuantity', formData.minOrderQuantity);
      toSend.append('customizationInstructions', formData.customizationInstructions);
      toSend.append('customizationOptions', JSON.stringify(formData.customizationOptions));
      toSend.append('availableColors', JSON.stringify(formData.availableColors));
      const customSizes = formData.customSize
        .split(',')
        .map(entry => entry.trim())
        .filter(Boolean);
      const uniqueSizes = Array.from(new Set([...formData.availableSizes, ...customSizes]));
      toSend.append('availableSizes', JSON.stringify(uniqueSizes));
      toSend.append('customSize', customSizes.length > 0 ? customSizes.join(', ') : '');

      if (formData.image) toSend.append('image', formData.image);
      const galleryFiles = Array.isArray(formData.gallery) ? formData.gallery : [];
      galleryFiles.forEach(file => toSend.append('gallery', file));

      if (galleryFiles.length === 0) {
        toSend.append('retainGallery', JSON.stringify(existingGallery));
      }

      if (removedExistingImage && !formData.image) {
        toSend.append('removeImage', 'true');
      }

      await axios.put(`http://localhost:5000/api/customize/${id}`, toSend, { 
        headers: { 'Content-Type': 'multipart/form-data' } 
      });
      navigate('/wedding/customize');
    } catch (err) {
      console.error('Error updating customization:', err);
      alert('Failed to update customization. Please try again.');
    }
  };

  if (loading) return <div className={styles.loading}>Loading...</div>;
  if (error) return <div className={styles.error}>{error}</div>;

  return (
    <div className={`${styles.container} ${isDarkMode ? 'vendorDarkMode' : ''}`}>
      <div className={styles.sidebarWrapper}><Sidebar isDarkMode={isDarkMode} /></div>
      
      <div className={styles.mainContent}>
        <TopLayout 
          title="Edit Customization" 
          subtitle="Update your customizable product details"
          isDarkMode={isDarkMode}
          onThemeToggle={handleThemeToggle}
        />
        <div className={styles.header}>
          <button onClick={() => navigate('/wedding/customize')} className={styles.backButton}>
            <FiArrowLeft className={styles.backIcon} /> Back to My Customizations
          </button>
          <h1 className={styles.heading}>
            <FiEdit className={styles.headingIcon} /> Edit Customization
          </h1>
        </div>

        <form className={styles.editForm} onSubmit={handleSubmit}>
          {/* Basic Information Section */}
          <div className={styles.formSection}>
            <h3 className={styles.sectionTitle}>Basic Information</h3>
            
            <div className={styles.formColumns}>
              <div className={styles.formColumn}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Item Name*</label>
                  <input 
                    type="text" 
                    className={styles.input} 
                    name="name" 
                    value={formData.name} 
                    onChange={handleChange} 
                    required 
                    placeholder="e.g. Personalized Wedding Invite" 
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Category*</label>
                  <select 
                    className={styles.select} 
                    name="category" 
                    value={formData.category} 
                    onChange={handleChange} 
                    required
                  >
                    <option value="">Select a category</option>
                    {catLoading && <option value="" disabled>Loading categories...</option>}
                    {catError && <option value="" disabled>{catError}</option>}
                    {!catLoading && !catError && categories.length === 0 && (
                      <option value="" disabled>No categories found</option>
                    )}
                    {formData.category && !catLoading && !catError && categories.length > 0 && !categories.some(c => c.name === formData.category) && (
                      <option value={formData.category}>{formData.category} (current)</option>
                    )}
                    {categories.map(cat => (
                      <option key={cat._id} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Price (Rs)*</label>
                  <input 
                    type="number" 
                    className={styles.input} 
                    name="price" 
                    value={formData.price} 
                    onChange={handleChange} 
                    min="1" 
                    required 
                    placeholder="e.g. 2500" 
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Production Time (Days)*</label>
                  <input 
                    type="number" 
                    className={styles.input} 
                    name="productionTime" 
                    value={formData.productionTime} 
                    onChange={handleChange} 
                    min="1" 
                    required 
                    placeholder="Days needed to produce" 
                  />
                </div>
              </div>

              <div className={styles.formColumn}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Stock Quantity*</label>
                  <input 
                    type="number" 
                    className={styles.input} 
                    name="stock" 
                    value={formData.stock} 
                    onChange={handleChange} 
                    min="0" 
                    required 
                    placeholder="Available pieces" 
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Minimum Order Quantity*</label>
                  <input 
                    type="number" 
                    className={styles.input} 
                    name="minOrderQuantity" 
                    value={formData.minOrderQuantity} 
                    onChange={handleChange} 
                    min="1" 
                    required 
                    placeholder="Minimum pieces per order" 
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Gender</label>
                  <select 
                    className={styles.select} 
                    name="gender" 
                    value={formData.gender} 
                    onChange={handleChange}
                  >
                    <option value="Both">Both</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Delivery Fee (Rs)</label>
                  <input 
                    type="number" 
                    className={styles.input} 
                    name="deliveryFee" 
                    value={formData.deliveryFee} 
                    onChange={handleChange} 
                    min="0" 
                    placeholder="Optional delivery charge" 
                  />
                </div>
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Description*</label>
              <textarea 
                className={styles.textarea} 
                name="description" 
                value={formData.description} 
                onChange={handleChange} 
                required 
                placeholder="Describe the customization item..." 
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Customization Instructions</label>
              <textarea 
                className={styles.textarea} 
                name="customizationInstructions" 
                value={formData.customizationInstructions} 
                onChange={handleChange} 
                placeholder="Provide instructions for customers on how to customize this product..." 
                rows="3"
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FaRuler className={styles.labelIcon} /> 
                Measurements/Specifications
              </label>
              <input
                type="text"
                className={styles.input}
                name="measurements"
                value={formData.measurements}
                onChange={handleChange}
                placeholder="e.g. dimensions, size details, material specifications"
              />
            </div>

              {/* <div className={styles.formGroup}>
                <label className={styles.label}>
                  <FiMapPin className={styles.labelIcon} />
                  Location*
                </label>
                <input
                  type="text"
                  className={styles.input}
                  name="location"
                  value={vendorCity || formData.location}
                  readOnly
                  required
                  placeholder="Vendor City"
                />
              </div> */}
          </div>

          {/* Customization Options Section */}
          <div className={styles.formSection}>
            <h3 className={styles.sectionTitle}>Customization Options</h3>
            
            {/* Customization Fields */}
            <div className={styles.customizationOptions}>
              <div className={styles.optionHeader}>
                <h4 className={styles.optionTitle}>
                  <FiType className={styles.optionIcon} />
                  Customization Fields
                </h4>
                <button 
                  type="button" 
                  className={styles.addOptionBtn}
                  onClick={addCustomizationOption}
                >
                  <FaPlus /> Add Field
                </button>
              </div>
              
              {formData.customizationOptions.map((option, index) => (
                <div key={index} className={styles.optionRow}>
                  <div className={styles.optionInputs}>
                    <select
                      className={styles.optionSelect}
                      value={option.type}
                      onChange={(e) => updateCustomizationOption(index, 'type', e.target.value)}
                    >
                      <option value="text">Text</option>
                      <option value="number">Number</option>
                      <option value="date">Date</option>
                      <option value="file">File Upload</option>
                    </select>
                    
                    <input
                      type="text"
                      className={styles.optionInput}
                      placeholder="Field Label"
                      value={option.label}
                      onChange={(e) => updateCustomizationOption(index, 'label', e.target.value)}
                    />
                    
                    <input
                      type="text"
                      className={styles.optionInput}
                      placeholder="Placeholder text"
                      value={option.placeholder}
                      onChange={(e) => updateCustomizationOption(index, 'placeholder', e.target.value)}
                    />
                    
                    <div className={styles.optionCheckbox}>
                      <input
                        type="checkbox"
                        id={`required-${index}`}
                        checked={option.required}
                        onChange={(e) => updateCustomizationOption(index, 'required', e.target.checked)}
                      />
                      <label htmlFor={`required-${index}`}>Required</label>
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    className={styles.removeOptionBtn}
                    onClick={() => removeCustomizationOption(index)}
                  >
                    <FaTrash />
                  </button>
                </div>
              ))}
            </div>

            {/* Color Options */}
            <div className={styles.colorOptions}>
              <div className={styles.optionHeader}>
                <h4 className={styles.optionTitle}>
                  <FaPalette className={styles.optionIcon} />
                  Available Colors
                </h4>
                <button 
                  type="button" 
                  className={styles.addOptionBtn}
                  onClick={addColorOption}
                >
                  <FaPlus /> Add Color
                </button>
              </div>
              
              <div className={styles.colorGrid}>
                {formData.availableColors.map((color, index) => (
                  <div key={index} className={styles.colorItem}>
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => updateColorOption(index, e.target.value)}
                      className={styles.colorInput}
                    />
                    <button
                      type="button"
                      className={styles.removeColorBtn}
                      onClick={() => removeColorOption(index)}
                    >
                      <FaTrash />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Size Options */}
            {/* Size Options Removed */}
          </div>

          {/* Media Section */}
          <div className={styles.formSection}>
            <h3 className={styles.sectionTitle}>Product Media</h3>
            
            <div className={styles.mediaColumns}>
              <div className={styles.mediaColumn}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    <FiUpload className={styles.labelIcon} />
                    Cover Image*
                  </label>
                  <label className={styles.uploadLabel}>
                    <input 
                      type="file" 
                      className={styles.fileInput} 
                      name="image" 
                      accept="image/*" 
                      onChange={handleImageChange} 
                    />
                    Choose File
                  </label>
                  {formData.imageName && !removedExistingImage && (
                    <p className={styles.fileName}>Selected: {formData.imageName}</p>
                  )}
                  {!formData.imageName && imagePreviewUrl && item && item.image && !removedExistingImage && (
                    <p className={styles.fileName}>Current: {item.image.split('/').pop()}</p>
                  )}
                  {(imagePreviewUrl || (item && item.image)) && !removedExistingImage && (
                    <div className={styles.imagePreview}>
                      <img src={imagePreviewUrl || getImageUrl(item.image)} alt="Cover Preview" />
                      <button 
                        type="button" 
                        className={styles.removeImageBtn} 
                        onClick={removeCoverImage} 
                        title="Remove cover"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  )}
                  {removedExistingImage && !formData.image && (
                    <p className={styles.removedWarning}>
                      Cover image removed. Please upload a new one before saving.
                    </p>
                  )}
                </div>
              </div>

              <div className={styles.mediaColumn}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    <FiUpload className={styles.labelIcon} />
                    Gallery Images (max 10)
                  </label>
                  <label className={styles.uploadLabel}>
                    <input 
                      type="file" 
                      className={styles.fileInput} 
                      name="gallery" 
                      multiple 
                      accept="image/*" 
                      onChange={handleGalleryChange} 
                    />
                    Choose Files
                  </label>
                  {formData.galleryCount > 0 && (
                    <p className={styles.fileName}>{formData.galleryCount} image(s) selected</p>
                  )}
                  {formData.galleryCount === 0 && existingGallery.length > 0 && (
                    <p className={styles.fileName}>{existingGallery.length} current image(s)</p>
                  )}
                  {(galleryPreviewUrls.length > 0 || existingGallery.length > 0) && (
                    <div className={styles.galleryPreview}>
                      {galleryPreviewUrls.length > 0 ? (
                        galleryPreviewUrls.map((url, index) => (
                          <div key={`new-${index}`} className={styles.galleryImage}>
                            <img src={url} alt={`gallery-${index}`} />
                            <button 
                              type="button" 
                              className={styles.galleryDeleteBtn} 
                              onClick={() => removeNewGalleryImage(index)} 
                              title="Remove image"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        ))
                      ) : (
                        existingGallery.map((img, index) => (
                          <div key={`existing-${index}`} className={styles.galleryImage}>
                            <img src={getImageUrl(img)} alt={`gallery-${index}`} />
                            <button 
                              type="button" 
                              className={styles.galleryDeleteBtn} 
                              onClick={() => removeExistingGalleryImage(index)} 
                              title="Remove image"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        ))
                      )}
                      <div className={styles.galleryActionsRow}>
                        {galleryPreviewUrls.length > 0 ? (
                          <button 
                            type="button" 
                            className={styles.clearGalleryBtn} 
                            onClick={clearNewGallery}
                          >
                            Remove All New Images
                          </button>
                        ) : existingGallery.length > 0 ? (
                          <button 
                            type="button" 
                            className={styles.clearGalleryBtn} 
                            onClick={clearExistingGallery}
                          >
                            Remove All Current Images
                          </button>
                        ) : null}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className={styles.formFooter}>
            <button 
              type="submit" 
              className={styles.submitButton} 
              disabled={removedExistingImage && !formData.image}
            >
              {removedExistingImage && !formData.image ? 'Add New Cover Image First' : 'Update Customization'}
            </button>
            <p className={styles.formHint}>
              * Required fields. Make sure to review all information before saving.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditCustomize;