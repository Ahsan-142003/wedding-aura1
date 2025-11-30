import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  FaArrowLeft, FaPlus, FaImage, FaImages, FaTrash, 
  FaRuler, FaPalette,  FaCut, FaEyeDropper 
} from 'react-icons/fa';

import style from './AddProducts.module.css';
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';

const AddProducts = ({ onProductAdded = () => {} }) => {
  const navigate = useNavigate();
  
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
    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') {
      document.body.classList.add('vendorDarkMode');
    } else {
      document.body.classList.remove('vendorDarkMode');
    }
  }, [navigate]);

  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');
  
  const [product, setProduct] = useState({
    name: '',
    category: '',
    basePrice: '',
    description: '',
    careInstructions: '',
    image: null,
    imageName: '',
    gallery: [],
    galleryCount: 0,
    
    // Stock Management
    stockType: 'simple',
    simpleStock: 0,
    
    // Colors for simple stock
    simpleColors: [
      { name: '', code: '#000000', stock: 0, price: '' }
    ],
    
    // Variations (for size-color combinations)
    variations: [
      {
        size: '',
        colors: [
          { name: '', code: '#000000', stock: 0, price: '' }
        ]
      }
    ],
    
    materials: [''],
    productionType: 'Not Applicable',
    brand: '',
    location: '' // will be set to vendor city
  });
  // Fetch vendor city from VendorDetails
  useEffect(() => {
    const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
    if (vendorInfo && vendorInfo.email) {
      axios.get(`http://localhost:5000/api/vendor/details/${vendorInfo.email}`)
        .then(res => {
          const city = res.data.city || '';
          setProduct(prev => ({ ...prev, location: city }));
        })
        .catch(() => {
          setProduct(prev => ({ ...prev, location: '' }));
        });
    }
  }, []);

  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCatLoading(true);
        setCatError('');
        const res = await axios.get('http://localhost:5000/api/category/categories/product');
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

  // Prevent mouse-wheel from changing number inputs when scrolling
  const stopScrollChange = (e) => {
    e.preventDefault();
    e.currentTarget.blur();
  };

  // Handle basic input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'basePrice') {
      setProduct(prev => ({
        ...prev,
        basePrice: value,
        simpleColors: prev.simpleColors.map(color => ({
          ...color,
          price: value
        })),
        variations: prev.variations.map(variation => ({
          ...variation,
          colors: variation.colors.map(color => ({
            ...color,
            price: value
          }))
        }))
      }));
    } else {
      setProduct(prev => ({ ...prev, [name]: value }));
    }
  };

  // Handle stock type change
  const handleStockTypeChange = (type) => {
    setProduct(prev => ({ ...prev, stockType: type }));
  };

  // Handle simple color changes
  const handleSimpleColorChange = (colorIndex, field, value) => {
    setProduct(prev => ({
      ...prev,
      simpleColors: prev.simpleColors.map((color, index) =>
        index === colorIndex ? { ...color, [field]: value } : color
      )
    }));
  };

  // Add simple color
  const addSimpleColor = () => {
    setProduct(prev => ({
      ...prev,
      simpleColors: [
        ...prev.simpleColors,
        { name: '', code: '#000000', stock: 0, price: prev.basePrice }
      ]
    }));
  };

  // Remove simple color
  const removeSimpleColor = (colorIndex) => {
    setProduct(prev => ({
      ...prev,
      simpleColors: prev.simpleColors.filter((_, index) => index !== colorIndex)
    }));
  };

  // Check for duplicate colors in simple stock
  const hasDuplicateSimpleColor = (currentIndex) => {
    const currentColor = product.simpleColors[currentIndex];
    if (!currentColor.name.trim() && !currentColor.code.trim()) return false;
    
    return product.simpleColors.some((color, index) => {
      if (index === currentIndex) return false;
      
      const nameMatch = currentColor.name.trim() && color.name.trim() && 
        color.name.trim().toLowerCase() === currentColor.name.trim().toLowerCase();
      
      const codeMatch = currentColor.code.trim() && color.code.trim() && 
        color.code.trim().toLowerCase() === currentColor.code.trim().toLowerCase();
      
      return nameMatch || codeMatch;
    });
  };

  // Check for duplicate colors within a size variation
  const hasDuplicateColorInSize = (sizeIndex, colorIndex) => {
    const currentColor = product.variations[sizeIndex].colors[colorIndex];
    if (!currentColor.name.trim() && !currentColor.code.trim()) return false;
    
    return product.variations[sizeIndex].colors.some((color, index) => {
      if (index === colorIndex) return false;
      
      const nameMatch = currentColor.name.trim() && color.name.trim() && 
        color.name.trim().toLowerCase() === currentColor.name.trim().toLowerCase();
      
      const codeMatch = currentColor.code.trim() && color.code.trim() && 
        color.code.trim().toLowerCase() === currentColor.code.trim().toLowerCase();
      
      return nameMatch || codeMatch;
    });
  };

  // Handle variation changes
  const handleSizeChange = (sizeIndex, value) => {
    setProduct(prev => ({
      ...prev,
      variations: prev.variations.map((variation, index) =>
        index === sizeIndex ? { ...variation, size: value } : variation
      )
    }));
  };

  const handleColorChange = (sizeIndex, colorIndex, field, value) => {
    setProduct(prev => ({
      ...prev,
      variations: prev.variations.map((variation, sIndex) =>
        sIndex === sizeIndex
          ? {
              ...variation,
              colors: variation.colors.map((color, cIndex) =>
                cIndex === colorIndex ? { ...color, [field]: value } : color
              )
            }
          : variation
      )
    }));
  };

  // Add new size variation
  const addSizeVariation = () => {
    setProduct(prev => ({
      ...prev,
      variations: [
        ...prev.variations,
        {
          size: '',
          colors: [{ name: '', code: '#000000', stock: 0, price: prev.basePrice || '' }]
        }
      ]
    }));
  };

  // Remove size variation
  const removeSizeVariation = (sizeIndex) => {
    setProduct(prev => ({
      ...prev,
      variations: prev.variations.filter((_, index) => index !== sizeIndex)
    }));
  };

  // Add color to a size
  const addColorToSize = (sizeIndex) => {
    setProduct(prev => ({
      ...prev,
      variations: prev.variations.map((variation, index) =>
        index === sizeIndex
          ? {
              ...variation,
              colors: [
                ...variation.colors,
                { name: '', code: '#000000', stock: 0, price: prev.basePrice || '' }
              ]
            }
          : variation
      )
    }));
  };

  // Remove color from size
  const removeColorFromSize = (sizeIndex, colorIndex) => {
    setProduct(prev => ({
      ...prev,
      variations: prev.variations.map((variation, index) =>
        index === sizeIndex
          ? {
              ...variation,
              colors: variation.colors.filter((_, cIndex) => cIndex !== colorIndex)
            }
          : variation
      )
    }));
  };

  // Handle materials array
  const handleSimpleArrayChange = (field, index, value) => {
    setProduct(prev => ({
      ...prev,
      [field]: prev[field].map((item, i) => i === index ? value : item)
    }));
  };

  const addSimpleArrayItem = (field) => {
    setProduct(prev => ({
      ...prev,
      [field]: [...prev[field], '']
    }));
  };

  const removeSimpleArrayItem = (field, index) => {
    setProduct(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  // Image handling functions
  const handleRemoveCover = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImagePreviewUrl(null);
    setProduct(prev => ({ ...prev, image: null, imageName: '' }));
  };

  const clearGallery = () => {
    galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    setGalleryPreviewUrls([]);
    setProduct(prev => ({ ...prev, gallery: [], galleryCount: 0 }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      const newUrl = URL.createObjectURL(file);
      setProduct(prev => ({
        ...prev,
        image: file,
        imageName: file.name
      }));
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
      setProduct(prev => ({ ...prev, gallery: [], galleryCount: 0 }));
      return;
    }
    galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    const newUrls = Array.from(files).map(f => URL.createObjectURL(f));
    setProduct(prev => ({ ...prev, gallery: Array.from(files), galleryCount: files.length }));
    setGalleryPreviewUrls(newUrls);
  };

  const removeGalleryImage = (index) => {
    const updatedFiles = product.gallery.filter((_, i) => i !== index);
    const updatedUrls = galleryPreviewUrls.filter((_, i) => i !== index);
    const removedUrl = galleryPreviewUrls[index];
    if (removedUrl) URL.revokeObjectURL(removedUrl);
    setProduct(prev => ({ ...prev, gallery: updatedFiles, galleryCount: updatedFiles.length }));
    setGalleryPreviewUrls(updatedUrls);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check for duplicate colors before submitting
    if (product.stockType === 'simple') {
      const hasDuplicates = product.simpleColors.some((_, index) => hasDuplicateSimpleColor(index));
      if (hasDuplicates) {
        alert('Please remove duplicate color names and color codes before saving.');
        return;
      }
    } else {
      for (let sizeIndex = 0; sizeIndex < product.variations.length; sizeIndex++) {
        for (let colorIndex = 0; colorIndex < product.variations[sizeIndex].colors.length; colorIndex++) {
          if (hasDuplicateColorInSize(sizeIndex, colorIndex)) {
            alert(`Duplicate color names or codes found in size "${product.variations[sizeIndex].size}". Please remove duplicates before saving.`);
            return;
          }
        }
      }
    }
    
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
      
      // Basic fields
      formData.append('name', product.name);
      formData.append('category', product.category);
      formData.append('basePrice', product.basePrice);
      formData.append('description', product.description);
      formData.append('careInstructions', product.careInstructions);
      formData.append('vendorId', vendorId);
      formData.append('location', product.location);
      formData.append('productionType', product.productionType);
      formData.append('stockType', product.stockType);
      
      // Stock management
      if (product.stockType === 'simple') {
        formData.append('simpleStock', product.simpleStock);
        formData.append('simpleColors', JSON.stringify(
          product.simpleColors.filter(c => c.name.trim() !== '')
        ));
      } else {
        formData.append('variations', JSON.stringify(
          product.variations.filter(v => v.size.trim() !== '')
        ));
      }
      
      // Optional fields
      if (product.brand) formData.append('brand', product.brand);
      
      // Array fields
      formData.append('materials', JSON.stringify(product.materials.filter(m => m.trim() !== '')));
      
      // Images
      if (product.image) formData.append('image', product.image);
      product.gallery.forEach(file => formData.append('gallery', file));

      const response = await axios.post('http://localhost:5000/api/products/add', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      onProductAdded(response.data);
      alert('Product added successfully!');
      navigate('/wedding/products');
    } catch (error) {
      console.error('Error adding product:', error);
      alert(`Error adding product: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Calculate total stock
  const getTotalStock = () => {
    if (product.stockType === 'simple') {
      return product.simpleColors.reduce((total, color) => total + (parseInt(color.stock) || 0), 0);
    } else {
      return product.variations.reduce((total, variation) => {
        return total + variation.colors.reduce((colorTotal, color) => colorTotal + (parseInt(color.stock) || 0), 0);
      }, 0);
    }
  };

  return (
    <div className={style.container}>
      <div className={style.sidebarWrapper}>
        <Sidebar />
      </div>

      <div className={style.mainContent}>
        <TopLayout onThemeToggle={() => {}} isDarkMode={false} />
        <div className={style.header}>
          <button onClick={() => navigate('/wedding/products')} className={style.backButton}>
            <FaArrowLeft className={style.backIcon} /> Back to Products
          </button>
          <h1 className={style.heading}>
            <FaPlus className={style.headingIcon} /> Add New Product
          </h1>
        </div>

        <form className={style.editForm} onSubmit={handleSubmit}>
          {/* Left Column - Basic Product Info */}
          <div className={style.formLeft}>
            <div className={style.formSection}>
              <h3 className={style.sectionTitle}>Basic Information</h3>
              
              <div className={style.formGroup}>
                <label className={style.label}>Product Name*</label>
                <input 
                  type="text" 
                  className={style.input}
                  name="name" 
                  value={product.name} 
                  onChange={handleChange} 
                  required 
                  placeholder="e.g. Handmade Wedding Invitations"
                />
              </div>

              <div className={style.formGroup}>
                <label className={style.label}>Category*</label>
                <select 
                  className={style.select}
                  name="category" 
                  value={product.category} 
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

              <div className={style.formGroup}>
                <label className={style.label}>Base Price (Rs)*</label>
                <input 
                  type="number" 
                  className={style.input}
                  name="basePrice" 
                  value={product.basePrice} 
                  onChange={handleChange} 
                   onWheel={stopScrollChange}
                  min="1" 
                  required 
                  placeholder="2500"
                />
              </div>

              <div className={style.formGroup}>
                <label className={style.label}>Brand</label>
                <input 
                  type="text" 
                  className={style.input}
                  name="brand" 
                  value={product.brand} 
                  onChange={handleChange} 
                  placeholder="e.g. Sana Safinaz, Khaadi"
                />
              </div>
              {/*
              <div className={style.formGroup}>
                <label className={style.label}>Location (Auto-filled)</label>
                <input
                  type="text"
                  className={style.input}
                  name="location"
                  value={product.location}
                  readOnly
                  disabled
                  placeholder="Vendor City"
                />
              </div>
              */}
            </div>

            <div className={style.formSection}>
              <h3 className={style.sectionTitle}>Product Details</h3>
              
              <div className={style.formGroup}>
                <label className={style.label}>Description*</label>
                <textarea 
                  className={style.textarea}
                  name="description" 
                  value={product.description} 
                  onChange={handleChange} 
                  required 
                  placeholder="Describe the product features, quality, and unique selling points..."
                  rows="5"
                />
              </div>

              <div className={style.formGroup}>
                <label className={style.label}>Care Instructions</label>
                <textarea 
                  className={style.textarea}
                  name="careInstructions" 
                  value={product.careInstructions} 
                  onChange={handleChange} 
                  placeholder="Washing, drying, and maintenance instructions..."
                  rows="3"
                />
              </div>
            </div>

            <div className={style.formSection}>
              <h3 className={style.sectionTitle}>Specifications</h3>
              
              <div className={style.formGroup}>
                <label className={style.label}>
                  <FaCut className={style.labelIcon} />
                  Production Type
                </label>
                <select 
                  className={style.select}
                  name="productionType" 
                  value={product.productionType} 
                  onChange={handleChange}
                >
                  <option value="Not Applicable">Not Applicable</option>
                  <option value="Stitched">Stitched</option>
                  <option value="Unstitched">Unstitched</option>
                  <option value="Semi-Stitched">Semi-Stitched</option>
                </select>
              </div>

              <div className={style.formGroup}>
                <label className={style.label}>Materials/Fabric</label>
                <div className={style.arraySection}>
                  {product.materials.map((material, index) => (
                    <div key={index} className={style.arrayRow}>
                      <input
                        type="text"
                        className={style.input}
                        placeholder="e.g., Silk, Cotton, Lace"
                        value={material}
                        onChange={(e) => handleSimpleArrayChange('materials', index, e.target.value)}
                      />
                      {product.materials.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSimpleArrayItem('materials', index)}
                          className={style.removeItemBtn}
                        >
                          <FaTrash />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addSimpleArrayItem('materials')}
                    className={style.addItemBtn}
                  >
                    <FaPlus /> Add Material
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Stock Management & Images */}
          <div className={style.formRight}>
            <div className={style.formSection}>
              <h3 className={style.sectionTitle}>Stock Management</h3>
              
              <div className={style.formGroup}>
                <label className={style.label}>Stock Type*</label>
                <div className={style.stockTypeSelector}>
                  <button
                    type="button"
                    className={`${style.stockTypeBtn} ${product.stockType === 'simple' ? style.active : ''}`}
                    onClick={() => handleStockTypeChange('simple')}
                  >
                    Simple Stock
                  </button>
                  <button
                    type="button"
                    className={`${style.stockTypeBtn} ${product.stockType === 'variations' ? style.active : ''}`}
                    onClick={() => handleStockTypeChange('variations')}
                  >
                    Size & Color Variations
                  </button>
                </div>
              </div>

              {/* Simple Stock with Colors */}
              {product.stockType === 'simple' && (
                <div className={style.stockSection}>
                  <div className={style.formGroup}>
                    <label className={style.label}>
                      <FaPalette className={style.labelIcon} />
                      Colors & Stock
                      <span className={style.totalStock}>
                        Total: {getTotalStock()} units
                      </span>
                    </label>
                    
                    <div className={style.colorsSection}>
                      {product.simpleColors.map((color, index) => (
                        <div key={index} className={style.colorRow}>
                          <div className={style.colorInputGroup}>
                            <input
                              type="text"
                              className={style.input}
                              placeholder="Color Name"
                              value={color.name}
                              onChange={(e) => handleSimpleColorChange(index, 'name', e.target.value)}
                            />
                            
                            <div className={style.colorPickerGroup}>
                              <input
                                type="text"
                                className={`${style.colorCodeInput} ${hasDuplicateSimpleColor(index) ? style.duplicate : ''}`}
                                placeholder="#000000"
                                value={color.code}
                                onChange={(e) => handleSimpleColorChange(index, 'code', e.target.value)}
                              />
                              <div className={style.colorPickerWrapper}>
                                <input
                                  type="color"
                                  value={color.code || '#000000'}
                                  onChange={(e) => handleSimpleColorChange(index, 'code', e.target.value)}
                                  className={style.colorPicker}
                                />
                                <FaEyeDropper className={style.colorPickerIcon} />
                              </div>
                              <div 
                                className={style.colorPreview}
                                style={{ backgroundColor: color.code || '#000000' }}
                              ></div>
                            </div>
                          </div>

                          <div className={style.stockInputGroup}>
                            <label className={style.stockLabel}>Stock</label>
                            <input
                              type="number"
                              className={style.input}
                              placeholder="Stock"
                              value={color.stock}
                              onChange={(e) => handleSimpleColorChange(index, 'stock', e.target.value)}
                               onWheel={stopScrollChange}
                              min="0"
                            />
                            <input
                              type="number"
                              className={style.input}
                              placeholder="Price (optional)"
                              value={color.price === '' || color.price == null ? product.basePrice : color.price}
                              onChange={(e) => handleSimpleColorChange(index, 'price', e.target.value)}
                               onWheel={stopScrollChange}
                              min="0"
                            />
                            {product.simpleColors.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeSimpleColor(index)}
                                className={style.removeItemBtn}
                              >
                                <FaTrash />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      
                      <button
                        type="button"
                        onClick={addSimpleColor}
                        className={style.addColorBtn}
                      >
                        <FaPlus /> Add Color
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Size & Color Variations */}
              {product.stockType === 'variations' && (
                <div className={style.stockSection}>
                  <div className={style.formGroup}>
                    <label className={style.label}>
                      <FaRuler className={style.labelIcon} />
                      Size & Color Variations
                      <span className={style.totalStock}>
                        Total: {getTotalStock()} units
                      </span>
                    </label>
                    
                    <div className={style.variationsSection}>
                      {product.variations.map((variation, sizeIndex) => (
                        <div key={sizeIndex} className={style.sizeVariation}>
                          <div className={style.sizeHeader}>
                            <input
                              type="text"
                              className={style.input}
                              placeholder="Size (e.g., S, M, L, 28)"
                              value={variation.size}
                              onChange={(e) => handleSizeChange(sizeIndex, e.target.value)}
                            />
                            {product.variations.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeSizeVariation(sizeIndex)}
                                className={style.removeItemBtn}
                              >
                                <FaTrash />
                              </button>
                            )}
                          </div>

                          <div className={style.colorsSection}>
                            {variation.colors.map((color, colorIndex) => (
                              <div key={colorIndex} className={style.colorRow}>
                                <div className={style.colorInputGroup}>
                                  <input
                                    type="text"
                                    className={style.input}
                                    placeholder="Color Name"
                                    value={color.name}
                                    onChange={(e) => handleColorChange(sizeIndex, colorIndex, 'name', e.target.value)}
                                  />
                                  
                                  <div className={style.colorPickerGroup}>
                                    <input
                                      type="text"
                                      className={`${style.colorCodeInput} ${hasDuplicateColorInSize(sizeIndex, colorIndex) ? style.duplicate : ''}`}
                                      placeholder="#000000"
                                      value={color.code}
                                      onChange={(e) => handleColorChange(sizeIndex, colorIndex, 'code', e.target.value)}
                                    />
                                    <div className={style.colorPickerWrapper}>
                                      <input
                                        type="color"
                                        value={color.code || '#000000'}
                                        onChange={(e) => handleColorChange(sizeIndex, colorIndex, 'code', e.target.value)}
                                        className={style.colorPicker}
                                      />
                                      <FaEyeDropper className={style.colorPickerIcon} />
                                    </div>
                                    <div 
                                      className={style.colorPreview}
                                      style={{ backgroundColor: color.code || '#000000' }}
                                    ></div>
                                  </div>
                                </div>

                                <div className={style.stockInputGroup}>
                                  <label className={style.stockLabel}>Stock</label>
                                  <input
                                    type="number"
                                    className={style.input}
                                    placeholder="Stock"
                                    value={color.stock}
                                    onChange={(e) => handleColorChange(sizeIndex, colorIndex, 'stock', e.target.value)}
                                     onWheel={stopScrollChange}
                                    min="0"
                                  />
                                  <input
                                    type="number"
                                    className={style.input}
                                    placeholder="Price (optional)"
                                    value={color.price === '' || color.price == null ? product.basePrice : color.price}
                                    onChange={(e) => handleColorChange(sizeIndex, colorIndex, 'price', e.target.value)}
                                     onWheel={stopScrollChange}
                                    min="0"
                                  />
                                  {variation.colors.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => removeColorFromSize(sizeIndex, colorIndex)}
                                      className={style.removeItemBtn}
                                    >
                                      <FaTrash />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                            
                            <button
                              type="button"
                              onClick={() => addColorToSize(sizeIndex)}
                              className={style.addColorBtn}
                            >
                              <FaPlus /> Add Color
                            </button>
                          </div>
                        </div>
                      ))}
                      
                      <button
                        type="button"
                        onClick={addSizeVariation}
                        className={style.addSizeBtn}
                      >
                        <FaPlus /> Add Size
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className={style.formSection}>
              <h3 className={style.sectionTitle}>Product Images</h3>
              
              <div className={style.formGroup}>
                <label className={style.label}>
                  <FaImage className={style.labelIcon} />
                  Cover Image*
                </label>
                <label className={style.uploadLabel}>
                  <input 
                    type="file" 
                    className={style.fileInput}
                    accept="image/*" 
                    onChange={handleImageChange} 
                    required
                  />
                  Choose File
                </label>
                {product.imageName && <p className={style.fileName}>Selected: {product.imageName}</p>}
                {imagePreviewUrl && (
                  <div className={style.imagePreview}>
                    <img src={imagePreviewUrl} alt="Cover Preview" />
                    <button
                      type="button"
                      className={style.removeImageBtn}
                      onClick={handleRemoveCover}
                      title="Remove cover image"
                    >
                      <FaTrash />
                    </button>
                  </div>
                )}
              </div>

              <div className={style.formGroup}>
                <label className={style.label}>
                  <FaImages className={style.labelIcon} />
                  Gallery Images (max 10)
                </label>
                <label className={style.uploadLabel}>
                  <input
                    type="file"
                    className={style.fileInput}
                    name="gallery"
                    multiple
                    accept="image/*"
                    onChange={handleGalleryChange}
                  />
                  Choose Files
                </label>
                {product.galleryCount > 0 && (
                  <p className={style.fileName}>{product.galleryCount} image(s) selected</p>
                )}
                {product.galleryCount > 0 && (
                  <div className={style.galleryPreview}>
                    {Array.from(product.gallery).map((file, index) => (
                      <div key={index} className={style.galleryImage}>
                        <img src={galleryPreviewUrls[index]} alt={`gallery-${index}`} />
                        <button
                          type="button"
                          onClick={() => removeGalleryImage(index)}
                          className={style.removeSlotBtn}
                        >
                          <FaTrash />
                        </button>
                      </div>
                    ))}
                    <div className={style.galleryActionsRow}>
                      <button
                        type="button"
                        onClick={clearGallery}
                        className={style.clearGalleryBtn}
                      >
                        <FaTrash /> Remove All
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className={style.formFooter}>
            <button 
              type="submit" 
              className={style.submitButton}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving Product...' : 'Save Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddProducts;