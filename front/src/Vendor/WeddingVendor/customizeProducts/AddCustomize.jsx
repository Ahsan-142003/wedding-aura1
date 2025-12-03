import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPlus, FaImage, FaImages, FaTrash, FaRuler, FaPalette, FaTextHeight } from 'react-icons/fa';

import customizeStyles from './AddCustomize.module.css';
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';

const STANDARD_SIZES = [
  'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL', '5XL',
  '28', '30', '32', '34', '36', '38', '40', '42', '44', '46', '48', '50',
  'Small', 'Medium', 'Large', 'Extra Large',
  '6', '8', '10', '12', '14', '16', '18', '20', '22', '24',
  'Petite', 'Regular', 'Tall', 'Plus Size',
  'One Size', 'Free Size', 'Universal'
];

const CustomizeProductForm = ({ onCustomizeAdded = () => {} }) => {
    const [vendorCity, setVendorCity] = useState('');
    useEffect(() => {
      // Fetch vendor details from backend using vendor email from localStorage
      const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
      if (vendorInfo && vendorInfo.email) {
        axios.get(`http://localhost:5000/api/vendor/details/${vendorInfo.email}`)
          .then(res => {
            if (res.data && res.data.city) {
              setVendorCity(res.data.city);
              setCustomization(prev => ({ ...prev, location: res.data.city }));
            }
          })
          .catch(() => {});
      }
    }, []);
  const navigate = useNavigate();
  
  // Use standard vendorDarkMode from localStorage for consistency
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return localStorage.getItem('vendorDarkMode') === 'true';
    } catch (e) {
      return false;
    }
  });

  // Theme toggle handler
  const handleThemeToggle = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);
    localStorage.setItem('vendorDarkMode', newDarkMode.toString());
    
    if (newDarkMode) {
      document.body.classList.add('vendorDarkMode');
    } else {
      document.body.classList.remove('vendorDarkMode');
    }
  };

  // Apply theme on component mount and sync with localStorage
  useEffect(() => {
    try {
      const darkModeEnabled = localStorage.getItem('vendorDarkMode') === 'true';
      setIsDarkMode(darkModeEnabled);
      if (darkModeEnabled) {
        document.body.classList.add('vendorDarkMode');
      } else {
        document.body.classList.remove('vendorDarkMode');
      }
    } catch (error) {
      console.error("Failed to sync theme:", error);
    }
  }, []);
  
  // Authentication check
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
  }, [navigate]);

  // States
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');
  
  const [customization, setCustomization] = useState({
    name: '',
    category: '',
  price: '',
    description: '',
  measurements: '',
  gender: 'Both',
    location: '',
    image: null,
    imageName: '',
    gallery: [],
    galleryCount: 0,
    stock: 0,
    deliveryFee: '',
    // Customization-specific fields
    customizationOptions: [
      {
        type: 'text',
        label: 'Personalized Text',
        placeholder: 'Enter text to personalize',
        required: false,
        maxLength: 100
      }
    ],
  availableColors: ['#FFFFFF', '#000000', '#FF0000', '#0000FF', '#FFFF00'],
  availableSizes: [],
  customSize: '',
    productionTime: 7, // days
    minOrderQuantity: 1,
    customizationInstructions: ''
  });

  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  // Customization option handlers
  const addCustomizationOption = () => {
    setCustomization(prev => ({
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
    setCustomization(prev => {
      const updatedOptions = [...prev.customizationOptions];
      updatedOptions[index] = { ...updatedOptions[index], [field]: value };
      return { ...prev, customizationOptions: updatedOptions };
    });
  };

  const removeCustomizationOption = (index) => {
    setCustomization(prev => ({
      ...prev,
      customizationOptions: prev.customizationOptions.filter((_, i) => i !== index)
    }));
  };

  const addColorOption = () => {
    setCustomization(prev => ({
      ...prev,
      availableColors: [...prev.availableColors, '#FFFFFF']
    }));
  };

  const updateColorOption = (index, color) => {
    setCustomization(prev => {
      const updatedColors = [...prev.availableColors];
      updatedColors[index] = color;
      return { ...prev, availableColors: updatedColors };
    });
  };

  const removeColorOption = (index) => {
    setCustomization(prev => ({
      ...prev,
      availableColors: prev.availableColors.filter((_, i) => i !== index)
    }));
  };

  const toggleSizeSelection = (sizeLabel) => {
    setCustomization(prev => {
      const alreadySelected = prev.availableSizes.includes(sizeLabel);
      const updatedSizes = alreadySelected
        ? prev.availableSizes.filter(s => s !== sizeLabel)
        : [...prev.availableSizes, sizeLabel];
      return { ...prev, availableSizes: updatedSizes };
    });
  };

  const handleCustomSizeChange = (value) => {
    setCustomization(prev => ({ ...prev, customSize: value }));
  };


  // Image handlers
  const handleRemoveCover = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImagePreviewUrl(null);
    setCustomization(prev => ({ ...prev, image: null, imageName: '' }));
  };

  const clearGallery = () => {
    galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    setGalleryPreviewUrls([]);
    setCustomization(prev => ({ ...prev, gallery: [], galleryCount: 0 }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCustomization(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      const newUrl = URL.createObjectURL(file);
      setCustomization(prev => ({ ...prev, image: file, imageName: file.name }));
      setImagePreviewUrl(newUrl);
    }
  };

  const handleGalleryChange = (e) => {
    const files = e.target.files;
    if (files.length > 10) {
      alert('You can only upload up to 10 gallery images.');
      e.target.value = '';
      galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
      setGalleryPreviewUrls([]);
      setCustomization(prev => ({ ...prev, gallery: [], galleryCount: 0 }));
      return;
    }
    galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    const newUrls = Array.from(files).map(f => URL.createObjectURL(f));
    setCustomization(prev => ({ ...prev, gallery: Array.from(files), galleryCount: files.length }));
    setGalleryPreviewUrls(newUrls);
  };

  const removeGalleryImage = (index) => {
    const updatedFiles = customization.gallery.filter((_, i) => i !== index);
    const updatedUrls = galleryPreviewUrls.filter((_, i) => i !== index);
    const removedUrl = galleryPreviewUrls[index];
    if (removedUrl) URL.revokeObjectURL(removedUrl);
    setCustomization(prev => ({ ...prev, gallery: updatedFiles, galleryCount: updatedFiles.length }));
    setGalleryPreviewUrls(updatedUrls);
  };

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
      const vendorId = vendorInfo?._id;
      if (!vendorId) {
        alert('Vendor not logged in. Please log in again.');
        setIsSubmitting(false);
        return;
      }
      
      const formData = new FormData();
      formData.append('name', customization.name);
      formData.append('category', customization.category);
  formData.append('price', customization.price);
  formData.append('measurements', customization.measurements);
  formData.append('gender', customization.gender);
      formData.append('description', customization.description);
      formData.append('location', customization.location);
      formData.append('stock', customization.stock);
      formData.append('vendorId', vendorId);
      formData.append('customizationOptions', JSON.stringify(customization.customizationOptions));
      formData.append('availableColors', JSON.stringify(customization.availableColors));
      const customSizeEntries = customization.customSize
        .split(',')
        .map(entry => entry.trim())
        .filter(Boolean);
      const submittedSizes = Array.from(new Set([
        ...customization.availableSizes,
        ...customSizeEntries
      ]));
      formData.append('availableSizes', JSON.stringify(submittedSizes));
      if (customSizeEntries.length > 0) {
        formData.append('customSize', customSizeEntries.join(', '));
      }
      formData.append('productionTime', customization.productionTime);
      formData.append('minOrderQuantity', customization.minOrderQuantity);
      formData.append('customizationInstructions', customization.customizationInstructions);
      
      if (customization.deliveryFee !== '') formData.append('deliveryFee', customization.deliveryFee);
      if (customization.image) formData.append('image', customization.image);
      customization.gallery.forEach(file => formData.append('gallery', file));

      const response = await axios.post('http://localhost:5000/api/customize/add', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      onCustomizeAdded(response.data);
      navigate('/wedding/customize');
    } catch (error) {
      console.error('Error adding customization:', error);
      alert('Failed to add customization. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`${customizeStyles.customizePageContainer} ${isDarkMode ? 'vendorDarkMode' : ''}`}>
      <div className={customizeStyles.sidebarSection}>
        <Sidebar isDarkMode={isDarkMode} />
      </div>

      <div className={customizeStyles.mainContentArea}>
        <TopLayout 
          title="Add Customizable Product" 
          subtitle="Create a new customizable product for your customers"
          isDarkMode={isDarkMode}
          onThemeToggle={handleThemeToggle}
        />
        
        <div className={customizeStyles.pageHeader}>
          <button 
            onClick={() => navigate('/wedding/customize')} 
            className={customizeStyles.navigationButton}
          >
            <FaArrowLeft className={customizeStyles.buttonIcon} /> 
            Back to My Customizations
          </button>
        </div>

        <form className={customizeStyles.customizeForm} onSubmit={handleSubmit}>
          {/* Basic Information Section */}
          <div className={customizeStyles.formSection}>
            <h3 className={customizeStyles.sectionHeading}>Basic Information</h3>
            <div className={customizeStyles.formColumns}>
              <div className={customizeStyles.formColumn}>
                <div className={customizeStyles.inputGroup}>
                  <label className={customizeStyles.inputLabel}>Product Name*</label>
                  <input 
                    type="text" 
                    className={customizeStyles.formInput} 
                    name="name" 
                    value={customization.name} 
                    onChange={handleChange} 
                    required 
                    placeholder="e.g. Personalized Wedding Invitation" 
                  />
                </div>

                <div className={customizeStyles.inputGroup}>
                  <label className={customizeStyles.inputLabel}>Category*</label>
                  <select 
                    className={customizeStyles.formSelect} 
                    name="category" 
                    value={customization.category} 
                    onChange={handleChange} 
                    required
                  >
                    <option value="">Select a category</option>
                    {catLoading && <option value="" disabled>Loading categories...</option>}
                    {catError && <option value="" disabled>{catError}</option>}
                    {!catLoading && !catError && categories.length === 0 && (
                      <option value="" disabled>No categories found</option>
                    )}
                    {categories.map(cat => (
                      <option key={cat._id} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div className={customizeStyles.inputGroup}>
                  <label className={customizeStyles.inputLabel}>Price (Rs)*</label>
                  <input 
                    type="number" 
                    className={customizeStyles.formInput} 
                    name="price" 
                    value={customization.price} 
                    onChange={handleChange} 
                    min="1" 
                    required 
                    placeholder="Starting price for customization" 
                  />
                </div>

                <div className={customizeStyles.inputGroup}>
                  <label className={customizeStyles.inputLabel}>Stock Quantity*</label>
                  <input 
                    type="number" 
                    className={customizeStyles.formInput} 
                    name="stock" 
                    value={customization.stock} 
                    onChange={handleChange} 
                    min="0" 
                    required 
                    placeholder="Available pieces" 
                  />
                </div>
              </div>

              <div className={customizeStyles.formColumn}>
                <div className={customizeStyles.inputGroup}>
                  <label className={customizeStyles.inputLabel}>Production Time (Days)*</label>
                  <input 
                    type="number" 
                    className={customizeStyles.formInput} 
                    name="productionTime" 
                    value={customization.productionTime} 
                    onChange={handleChange} 
                    min="1" 
                    required 
                    placeholder="Days needed to produce" 
                  />
                </div>

                <div className={customizeStyles.inputGroup}>
                  <label className={customizeStyles.inputLabel}>Minimum Order Quantity*</label>
                  <input 
                    type="number" 
                    className={customizeStyles.formInput} 
                    name="minOrderQuantity" 
                    value={customization.minOrderQuantity} 
                    onChange={handleChange} 
                    min="1" 
                    required 
                    placeholder="Minimum pieces per order" 
                  />
                </div>

                <div className={customizeStyles.inputGroup}>
                  <label className={customizeStyles.inputLabel}>Gender</label>
                  <select 
                    className={customizeStyles.formSelect} 
                    name="gender" 
                    value={customization.gender} 
                    onChange={handleChange}
                  >
                    <option value="Both">Both</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </div>

                {/* <div className={customizeStyles.inputGroup}>
                  <label className={customizeStyles.inputLabel}>Location*</label>
                  <input
                    type="text"
                    className={customizeStyles.formInput}
                    name="location"
                    value={vendorCity || customization.location}
                    readOnly
                    required
                    placeholder="Vendor City"
                  />
                </div> */}
              </div>
            </div>

            <div className={customizeStyles.inputGroup}>
              <label className={customizeStyles.inputLabel}>Product Description*</label>
              <textarea 
                className={customizeStyles.formTextarea} 
                name="description" 
                value={customization.description} 
                onChange={handleChange} 
                required 
                placeholder="Describe the product and its customization possibilities..." 
                rows="4"
              />
            </div>

            <div className={customizeStyles.inputGroup}>
              <label className={customizeStyles.inputLabel}>Customization Instructions</label>
              <textarea 
                className={customizeStyles.formTextarea} 
                name="customizationInstructions" 
                value={customization.customizationInstructions} 
                onChange={handleChange} 
                placeholder="Provide instructions for customers on how to customize this product..." 
                rows="3"
              />
            </div>

            <div className={customizeStyles.inputGroup}>
              <label className={customizeStyles.inputLabel}>
                <FaRuler className={customizeStyles.labelIcon} /> 
                Measurements/Specifications
              </label>
              <input
                type="text"
                className={customizeStyles.formInput}
                name="measurements"
                value={customization.measurements}
                onChange={handleChange}
                placeholder="e.g. dimensions, size details, material specifications"
              />
            </div>

            <div className={customizeStyles.inputGroup}>
              <label className={customizeStyles.inputLabel}>Delivery Fee (Rs)</label>
              <input 
                type="number" 
                className={customizeStyles.formInput} 
                name="deliveryFee" 
                value={customization.deliveryFee} 
                onChange={handleChange} 
                min="0" 
                placeholder="Optional delivery charge" 
              />
            </div>
          </div>
            {/* Size Options Removed */}
          {/* Customization Options Section */}
          <div className={customizeStyles.formSection}>
            <h3 className={customizeStyles.sectionHeading}>Customization Options</h3>
            
            {/* Customization Fields */}
            <div className={customizeStyles.customizationOptions}>
              <div className={customizeStyles.optionHeader}>
                <h4 className={customizeStyles.optionTitle}>
                  <FaTextHeight className={customizeStyles.optionIcon} />
                  Customization Fields
                </h4>
                <button 
                  type="button" 
                  className={customizeStyles.addOptionButton}
                  onClick={addCustomizationOption}
                >
                  <FaPlus /> Add Field
                </button>
              </div>
              
              {customization.customizationOptions.map((option, index) => (
                <div key={index} className={customizeStyles.optionRow}>
                  <div className={customizeStyles.optionInputs}>
                    <select
                      className={customizeStyles.optionSelect}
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
                      className={customizeStyles.optionInput}
                      placeholder="Field Label"
                      value={option.label}
                      onChange={(e) => updateCustomizationOption(index, 'label', e.target.value)}
                    />
                    
                    <input
                      type="text"
                      className={customizeStyles.optionInput}
                      placeholder="Placeholder text"
                      value={option.placeholder}
                      onChange={(e) => updateCustomizationOption(index, 'placeholder', e.target.value)}
                    />
                    
                    <div className={customizeStyles.optionCheckbox}>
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
                    className={customizeStyles.removeOptionButton}
                    onClick={() => removeCustomizationOption(index)}
                  >
                    <FaTrash />
                  </button>
                </div>
              ))}
            </div>

            {/* Color Options */}
            <div className={customizeStyles.colorOptions}>
              <div className={customizeStyles.optionHeader}>
                <h4 className={customizeStyles.optionTitle}>
                  <FaPalette className={customizeStyles.optionIcon} />
                  Available Colors
                </h4>
                <button 
                  type="button" 
                  className={customizeStyles.addOptionButton}
                  onClick={addColorOption}
                >
                  <FaPlus /> Add Color
                </button>
              </div>
              
              <div className={customizeStyles.colorGrid}>
                {customization.availableColors.map((color, index) => (
                  <div key={index} className={customizeStyles.colorItem}>
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => updateColorOption(index, e.target.value)}
                      className={customizeStyles.colorInput}
                    />
                    <button
                      type="button"
                      className={customizeStyles.removeColorButton}
                      onClick={() => removeColorOption(index)}
                    >
                      <FaTrash />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            
          </div>

          {/* Media Section */}
          <div className={customizeStyles.formSection}>
            <h3 className={customizeStyles.sectionHeading}>Product Media</h3>
            <div className={customizeStyles.mediaColumns}>
              <div className={customizeStyles.mediaColumn}>
                <div className={customizeStyles.inputGroup}>
                  <label className={customizeStyles.inputLabel}>
                    <FaImage className={customizeStyles.labelIcon} /> 
                    Cover Image*
                  </label>
                  <label className={customizeStyles.fileUploadLabel}>
                    <input 
                      type="file" 
                      className={customizeStyles.fileInput} 
                      accept="image/*" 
                      onChange={handleImageChange} 
                      required 
                    />
                    Choose Cover Image
                  </label>
                  {customization.imageName && (
                    <p className={customizeStyles.fileName}>Selected: {customization.imageName}</p>
                  )}
                  {imagePreviewUrl && (
                    <div className={customizeStyles.imagePreviewContainer}>
                      <img src={imagePreviewUrl} alt="Cover Preview" />
                      <button 
                        type="button" 
                        className={customizeStyles.removeImageButton} 
                        onClick={handleRemoveCover}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className={customizeStyles.mediaColumn}>
                <div className={customizeStyles.inputGroup}>
                  <label className={customizeStyles.inputLabel}>
                    <FaImages className={customizeStyles.labelIcon} /> 
                    Gallery Images (max 10)
                  </label>
                  <label className={customizeStyles.fileUploadLabel}>
                    <input 
                      type="file" 
                      className={customizeStyles.fileInput} 
                      name="gallery" 
                      multiple 
                      accept="image/*" 
                      onChange={handleGalleryChange} 
                    />
                    Choose Gallery Images
                  </label>
                  {customization.galleryCount > 0 && (
                    <p className={customizeStyles.fileName}>
                      {customization.galleryCount} image(s) selected
                    </p>
                  )}
                  {customization.galleryCount > 0 && (
                    <div className={customizeStyles.galleryPreviewArea}>
                      <div className={customizeStyles.galleryGrid}>
                        {Array.from(customization.gallery).map((file, index) => (
                          <div key={index} className={customizeStyles.galleryItem}>
                            <img src={galleryPreviewUrls[index]} alt={`gallery-${index}`} />
                            <button 
                              type="button" 
                              onClick={() => removeGalleryImage(index)} 
                              className={customizeStyles.removeGalleryImageButton}
                            >
                              <FaTrash />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className={customizeStyles.galleryActions}>
                        <button 
                          type="button" 
                          onClick={clearGallery} 
                          className={customizeStyles.clearGalleryButton}
                        >
                          <FaTrash /> Remove All Gallery Images
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Form Submission */}
          <div className={customizeStyles.formActions}>
            <button 
              type="submit" 
              className={customizeStyles.submitButton} 
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating Customizable Product...' : 'Create Customizable Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CustomizeProductForm;