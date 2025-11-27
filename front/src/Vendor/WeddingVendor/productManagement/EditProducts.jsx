import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FaArrowLeft, FaPlus, FaImage, FaImages, FaEyeDropper, FaRuler, FaPalette, FaCut, FaTrash, FaEdit } from 'react-icons/fa';
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';
import { useNavigate, useParams } from 'react-router-dom';
// Reuse AddProducts styles for identical design parity
import style from './AddProducts.module.css';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const EditProducts = () => {
  const { productId, id } = useParams();
  const navigate = useNavigate();
  const pid = productId || id; // unified param

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Mirror AddProducts state shape for full parity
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
    simpleColors: [
      { name: '', code: '#000000', stock: 0, price: '' }
    ],
    variations: [
      { size: '', colors: [{ name: '', code: '#000000', stock: 0, price: '' }] }
    ],

    materials: [''],
    productionType: 'Not Applicable',
    brand: ''
  });

  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);
  const [existingGallery, setExistingGallery] = useState([]); // product existing images we may keep/remove
  const [removedExistingImage, setRemovedExistingImage] = useState(false); // track if existing cover image removed

  // Dynamic categories fetched from backend (product type categories)
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');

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

  // Ensure vendor dark mode applies based on saved preference
  useEffect(() => {
    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') document.body.classList.add('vendorDarkMode');
    else document.body.classList.remove('vendorDarkMode');
  }, []);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/products/${pid}`);
        const data = res.data || {};
        // Populate form with fallbacks to support legacy fields
        setProduct(prev => ({
          ...prev,
          name: data.name || '',
          category: data.category || '',
          basePrice: data.basePrice ?? data.price ?? '',
          description: data.description || '',
          careInstructions: data.careInstructions || '',
          brand: data.brand || '',
          productionType: data.productionType || data.productType || 'Not Applicable',
          materials: Array.isArray(data.materials) && data.materials.length ? data.materials : [''],
          stockType: (Array.isArray(data.variations) && data.variations.length) ? 'variations' : 'simple',
          simpleColors: Array.isArray(data.simpleColors) && data.simpleColors.length ? data.simpleColors : [{ name: '', code: '#000000', stock: Number(data.stock ?? 0) }],
          variations: Array.isArray(data.variations) && data.variations.length ? data.variations : [{ size: '', colors: [{ name: '', code: '#000000', stock: 0, price: '' }] }],
        }));
        setImagePreviewUrl(data.image ? getImageUrl(data.image) : null);
        setExistingGallery(Array.isArray(data.gallery) ? data.gallery : []);
        setGalleryPreviewUrls([]);
      } catch (err) {
        setError('Failed to load product data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (pid) fetchProduct();
  }, [pid]);

  // Basic input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setProduct(prev => ({ ...prev, [name]: value }));
  };

  // Stock type change
  const handleStockTypeChange = (type) => {
    setProduct(prev => ({ ...prev, stockType: type }));
  };

  // Simple color changes
  const handleSimpleColorChange = (colorIndex, field, value) => {
    setProduct(prev => ({
      ...prev,
      simpleColors: prev.simpleColors.map((c, i) => i === colorIndex ? { ...c, [field]: value } : c)
    }));
  };

  const addSimpleColor = () => {
    setProduct(prev => ({ ...prev, simpleColors: [...prev.simpleColors, { name: '', code: '#000000', stock: 0, price: '' }] }));
  };

  const removeSimpleColor = (colorIndex) => {
    setProduct(prev => ({ ...prev, simpleColors: prev.simpleColors.filter((_, i) => i !== colorIndex) }));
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

  // Variations handlers
  const handleSizeChange = (sizeIndex, value) => {
    setProduct(prev => ({
      ...prev,
      variations: prev.variations.map((v, i) => i === sizeIndex ? { ...v, size: value } : v)
    }));
  };

  const handleColorChange = (sizeIndex, colorIndex, field, value) => {
    setProduct(prev => ({
      ...prev,
      variations: prev.variations.map((variation, sIndex) =>
        sIndex === sizeIndex
          ? { ...variation, colors: variation.colors.map((color, cIndex) => cIndex === colorIndex ? { ...color, [field]: value } : color) }
          : variation
      )
    }));
  };

  const addSizeVariation = () => {
    setProduct(prev => ({ ...prev, variations: [...prev.variations, { size: '', colors: [{ name: '', code: '#000000', stock: 0, price: '' }] }] }));
  };

  const removeSizeVariation = (sizeIndex) => {
    setProduct(prev => ({ ...prev, variations: prev.variations.filter((_, i) => i !== sizeIndex) }));
  };

  const addColorToSize = (sizeIndex) => {
    setProduct(prev => ({
      ...prev,
      variations: prev.variations.map((variation, i) => i === sizeIndex ? { ...variation, colors: [...variation.colors, { name: '', code: '#000000', stock: 0, price: '' }] } : variation)
    }));
  };

  const removeColorFromSize = (sizeIndex, colorIndex) => {
    setProduct(prev => ({
      ...prev,
      variations: prev.variations.map((variation, i) => i === sizeIndex ? { ...variation, colors: variation.colors.filter((_, ci) => ci !== colorIndex) } : variation)
    }));
  };

  // Simple arrays (materials, tags)
  const handleSimpleArrayChange = (field, index, value) => {
    setProduct(prev => ({ ...prev, [field]: prev[field].map((item, i) => i === index ? value : item) }));
  };

  const addSimpleArrayItem = (field) => {
    setProduct(prev => ({ ...prev, [field]: [...prev[field], ''] }));
  };

  const removeSimpleArrayItem = (field, index) => {
    setProduct(prev => ({ ...prev, [field]: prev[field].filter((_, i) => i !== index) }));
  };

  // Removed scheduling/slot logic for products

  // Image handlers
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      const newUrl = URL.createObjectURL(file);
      setProduct(prev => ({ ...prev, image: file, imageName: file.name }));
      setImagePreviewUrl(newUrl);
      setRemovedExistingImage(false);
    }
  };

  const removeCoverImage = () => {
    if (product.image) {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
      setProduct(prev => ({ ...prev, image: null, imageName: '' }));
    } else {
      setRemovedExistingImage(true);
      setImagePreviewUrl(null);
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
    const newUrls = Array.from(files).map(file => URL.createObjectURL(file));
    setProduct(prev => ({ ...prev, gallery: Array.from(files), galleryCount: files.length }));
    setGalleryPreviewUrls(newUrls);
    // once user selects new gallery, we disregard existing gallery until cleared
    setExistingGallery([]);
  };

  const removeNewGalleryImage = (index) => {
    const updatedFiles = product.gallery.filter((_, i) => i !== index);
    const removedUrl = galleryPreviewUrls[index];
    if (removedUrl) URL.revokeObjectURL(removedUrl);
    const updatedUrls = galleryPreviewUrls.filter((_, i) => i !== index);
    setProduct(prev => ({ ...prev, gallery: updatedFiles, galleryCount: updatedFiles.length }));
    setGalleryPreviewUrls(updatedUrls);
  };

  const clearNewGallery = () => {
    galleryPreviewUrls.forEach(u => URL.revokeObjectURL(u));
    setGalleryPreviewUrls([]);
    setProduct(prev => ({ ...prev, gallery: [], galleryCount: 0 }));
  };

  const removeExistingGalleryImage = (index) => {
    setExistingGallery(prev => prev.filter((_, i) => i !== index));
  };

  const clearExistingGallery = () => setExistingGallery([]);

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
    
    try {
      const formDataToSend = new FormData();
      // Basic fields (matching Add)
      formDataToSend.append('name', product.name);
      formDataToSend.append('category', product.category);
      formDataToSend.append('basePrice', product.basePrice);
      formDataToSend.append('description', product.description);
      formDataToSend.append('careInstructions', product.careInstructions || '');
      formDataToSend.append('productionType', product.productionType || 'Not Applicable');
      formDataToSend.append('materials', JSON.stringify(product.materials || []));
      formDataToSend.append('brand', product.brand || '');

      // Stock management
      formDataToSend.append('stockType', product.stockType);
      if (product.stockType === 'simple') {
        formDataToSend.append('simpleColors', JSON.stringify(product.simpleColors));
      } else {
        formDataToSend.append('variations', JSON.stringify(product.variations));
      }

      // Images
      if (product.image) formDataToSend.append('image', product.image);
      (product.gallery || []).forEach(file => formDataToSend.append('gallery', file));

      // Retain server gallery if user didn't upload new files
      if ((product.gallery || []).length === 0) {
        formDataToSend.append('retainGallery', JSON.stringify(existingGallery));
      }
      if (removedExistingImage && !product.image) {
        formDataToSend.append('removeImage', 'true');
      }

      await axios.put(`http://localhost:5000/api/products/${pid}`, formDataToSend, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      navigate('/wedding/products');
    } catch (err) {
      console.error('Error updating product:', err);
      alert('Failed to update product. Please try again.');
    }
  };

  // Calculate total stock for display
  const getTotalStock = () => {
    if (product.stockType === 'simple') {
      return (product.simpleColors || []).reduce((sum, c) => sum + Number(c.stock || 0), 0);
    } else {
      return (product.variations || []).reduce((sum, v) => sum + (v.colors || []).reduce((s, c) => s + Number(c.stock || 0), 0), 0);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div style={{ color: '#ff5252', padding: '1rem' }}>{error}</div>;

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
            <FaEdit className={style.headingIcon} /> Edit Product
          </h1>
        </div>
        <form className={style.editForm} onSubmit={handleSubmit}>
          {/* Left Column - Basic Product Info */}
          <div className={style.formLeft}>
            <div className={style.formSection}>
              <h3 className={style.sectionTitle}>Basic Information</h3>
              <div className={style.formGroup}>
                <label className={style.label}>Product Name*</label>
                <input type="text" className={style.input} name="name" value={product.name} onChange={handleChange} required placeholder="e.g. Handmade Wedding Invitations" />
              </div>
              <div className={style.formGroup}>
                <label className={style.label}>Category*</label>
                <select className={style.select} name="category" value={product.category} onChange={handleChange} required>
                  <option value="">Select a category</option>
                  {catLoading && <option value="" disabled>Loading categories...</option>}
                  {catError && <option value="" disabled>{catError}</option>}
                  {!catLoading && !catError && categories.length === 0 && (
                    <option value="" disabled>No categories found</option>
                  )}
                  {product.category && !catLoading && !catError && categories.length > 0 && !categories.some(c => c.name === product.category) && (
                    <option value={product.category}>{product.category} (current)</option>
                  )}
                  {categories.map(cat => (
                    <option key={cat._id} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className={style.formGroup}>
                <label className={style.label}>Base Price (Rs)*</label>
                <input type="number" className={style.input} name="basePrice" value={product.basePrice} onChange={handleChange} onWheel={stopScrollChange} min="1" required placeholder="2500" />
              </div>
              <div className={style.formGroup}>
                <label className={style.label}>Brand</label>
                <input type="text" className={style.input} name="brand" value={product.brand} onChange={handleChange} placeholder="e.g. Sana Safinaz, Khaadi" />
              </div>
            </div>

            <div className={style.formSection}>
              <h3 className={style.sectionTitle}>Product Details</h3>
              <div className={style.formGroup}>
                <label className={style.label}>Description*</label>
                <textarea className={style.textarea} name="description" value={product.description} onChange={handleChange} required placeholder="Describe the product features, quality, and unique selling points..." rows="5" />
              </div>
              <div className={style.formGroup}>
                <label className={style.label}>Care Instructions</label>
                <textarea className={style.textarea} name="careInstructions" value={product.careInstructions} onChange={handleChange} placeholder="Washing, drying, and maintenance instructions..." rows="3" />
              </div>
            </div>

            <div className={style.formSection}>
              <h3 className={style.sectionTitle}>Specifications</h3>
                <div className={style.formGroup}>
                  <label className={style.label}><FaCut className={style.labelIcon} /> Production Type</label>
                  <select className={style.select} name="productionType" value={product.productionType} onChange={handleChange}>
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
                      <input type="text" className={style.input} placeholder="e.g., Silk, Cotton, Lace" value={material} onChange={(e) => handleSimpleArrayChange('materials', index, e.target.value)} />
                      {product.materials.length > 1 && (
                        <button type="button" onClick={() => removeSimpleArrayItem('materials', index)} className={style.removeItemBtn}><FaTrash /></button>
                      )}
                    </div>
                  ))}
                  <button type="button" onClick={() => addSimpleArrayItem('materials')} className={style.addItemBtn}><FaPlus /> Add Material</button>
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
                  <button type="button" className={`${style.stockTypeBtn} ${product.stockType === 'simple' ? style.active : ''}`} onClick={() => handleStockTypeChange('simple')}>Simple Stock</button>
                  <button type="button" className={`${style.stockTypeBtn} ${product.stockType === 'variations' ? style.active : ''}`} onClick={() => handleStockTypeChange('variations')}>Size & Color Variations</button>
                </div>
              </div>

              {product.stockType === 'simple' && (
                <div className={style.stockSection}>
                  <div className={style.formGroup}>
                    <label className={style.label}><FaPalette className={style.labelIcon} /> Colors & Stock <span className={style.totalStock}>Total: {getTotalStock()} units</span></label>
                    <div className={style.colorsSection}>
                      {product.simpleColors.map((color, index) => (
                        <div key={index} className={style.colorRow}>
                          <div className={style.colorInputGroup}>
                            <input type="text" className={style.input} placeholder="Color Name" value={color.name} onChange={(e) => handleSimpleColorChange(index, 'name', e.target.value)} />
                            <div className={style.colorPickerGroup}>
                              <input type="text" className={`${style.colorCodeInput} ${hasDuplicateSimpleColor(index) ? style.duplicate : ''}`} placeholder="#000000" value={color.code} onChange={(e) => handleSimpleColorChange(index, 'code', e.target.value)} />
                              <div className={style.colorPickerWrapper}>
                                <input type="color" value={color.code || '#000000'} onChange={(e) => handleSimpleColorChange(index, 'code', e.target.value)} className={style.colorPicker} />
                                <FaEyeDropper className={style.colorPickerIcon} />
                              </div>
                              <div className={style.colorPreview} style={{ backgroundColor: color.code || '#000000' }}></div>
                            </div>
                          </div>
                          <div className={style.stockInputGroup}>
                            <label className={style.stockLabel}>Stock</label>
                            <input type="number" className={style.input} placeholder="Stock" value={color.stock} onChange={(e) => handleSimpleColorChange(index, 'stock', e.target.value)} onWheel={stopScrollChange} min="0" />
                            <input type="number" className={style.input} placeholder="Price (optional)" value={color.price} onChange={(e) => handleSimpleColorChange(index, 'price', e.target.value)} onWheel={stopScrollChange} min="0" />
                            {product.simpleColors.length > 1 && (
                              <button type="button" onClick={() => removeSimpleColor(index)} className={style.removeItemBtn}><FaTrash /></button>
                            )}
                          </div>
                        </div>
                      ))}
                      <button type="button" onClick={addSimpleColor} className={style.addColorBtn}><FaPlus /> Add Color</button>
                    </div>
                  </div>
                </div>
              )}

              {product.stockType === 'variations' && (
                <div className={style.stockSection}>
                  <div className={style.formGroup}>
                    <label className={style.label}><FaRuler className={style.labelIcon} /> Size & Color Variations <span className={style.totalStock}>Total: {getTotalStock()} units</span></label>
                    <div className={style.variationsSection}>
                      {product.variations.map((variation, sizeIndex) => (
                        <div key={sizeIndex} className={style.sizeVariation}>
                          <div className={style.sizeHeader}>
                            <input type="text" className={style.input} placeholder="Size (e.g., S, M, L, 28)" value={variation.size} onChange={(e) => handleSizeChange(sizeIndex, e.target.value)} />
                            {product.variations.length > 1 && (
                              <button type="button" onClick={() => removeSizeVariation(sizeIndex)} className={style.removeItemBtn}><FaTrash /></button>
                            )}
                          </div>
                          <div className={style.colorsSection}>
                            {variation.colors.map((color, colorIndex) => (
                              <div key={colorIndex} className={style.colorRow}>
                                <div className={style.colorInputGroup}>
                                  <input type="text" className={style.input} placeholder="Color Name" value={color.name} onChange={(e) => handleColorChange(sizeIndex, colorIndex, 'name', e.target.value)} />
                                  <div className={style.colorPickerGroup}>
                                    <input type="text" className={`${style.colorCodeInput} ${hasDuplicateColorInSize(sizeIndex, colorIndex) ? style.duplicate : ''}`} placeholder="#000000" value={color.code} onChange={(e) => handleColorChange(sizeIndex, colorIndex, 'code', e.target.value)} />
                                    <div className={style.colorPickerWrapper}>
                                      <input type="color" value={color.code || '#000000'} onChange={(e) => handleColorChange(sizeIndex, colorIndex, 'code', e.target.value)} className={style.colorPicker} />
                                      <FaEyeDropper className={style.colorPickerIcon} />
                                    </div>
                                    <div className={style.colorPreview} style={{ backgroundColor: color.code || '#000000' }}></div>
                                  </div>
                                </div>
                                <div className={style.stockInputGroup}>
                                  <label className={style.stockLabel}>Stock</label>
                                  <input type="number" className={style.input} placeholder="Stock" value={color.stock} onChange={(e) => handleColorChange(sizeIndex, colorIndex, 'stock', e.target.value)} onWheel={stopScrollChange} min="0" />
                                  <input type="number" className={style.input} placeholder="Price (optional)" value={color.price} onChange={(e) => handleColorChange(sizeIndex, colorIndex, 'price', e.target.value)} onWheel={stopScrollChange} min="0" />
                                  {variation.colors.length > 1 && (
                                    <button type="button" onClick={() => removeColorFromSize(sizeIndex, colorIndex)} className={style.removeItemBtn}><FaTrash /></button>
                                  )}
                                </div>
                              </div>
                            ))}
                            <button type="button" onClick={() => addColorToSize(sizeIndex)} className={style.addColorBtn}><FaPlus /> Add Color</button>
                          </div>
                        </div>
                      ))}
                      <button type="button" onClick={addSizeVariation} className={style.addSizeBtn}><FaPlus /> Add Size</button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className={style.formSection}>
              <h3 className={style.sectionTitle}>Product Images</h3>
              <div className={style.formGroup}>
                <label className={style.label}><FaImage className={style.labelIcon} /> Cover Image*</label>
                <label className={style.uploadLabel}>
                  <input type="file" className={style.fileInput} name="image" accept="image/*" onChange={handleImageChange} />
                  Choose File
                </label>
                {product.imageName && !removedExistingImage && <p className={style.fileName}>Selected: {product.imageName}</p>}
                {!product.imageName && imagePreviewUrl && !removedExistingImage && (
                  <p className={style.fileName}>Current cover set</p>
                )}
                {(imagePreviewUrl) && !removedExistingImage && (
                  <div className={style.imagePreview}>
                    <img src={imagePreviewUrl} alt="Cover Preview" />
                    <button type="button" className={style.removeImageBtn} onClick={removeCoverImage} title="Remove cover image"><FaTrash /></button>
                  </div>
                )}
                {!imagePreviewUrl && !product.imageName && removedExistingImage && (
                  <p className={style.fileName} style={{ color: '#ff5252' }}>Cover image removed. Please upload a new one before saving.</p>
                )}
                {/* If there was an existing server image and user hasn't removed it, show preview */}
                {/* When loading existing product, cover preview is set via imagePreviewUrl */}
              </div>

              <div className={style.formGroup}>
                <label className={style.label}><FaImages className={style.labelIcon} /> Gallery Images (max 10)</label>
                <label className={style.uploadLabel}>
                  <input type="file" className={style.fileInput} name="gallery" multiple accept="image/*" onChange={handleGalleryChange} />
                  Choose Files
                </label>
                {product.galleryCount > 0 && (
                  <p className={style.fileName}>{product.galleryCount} image(s) selected</p>
                )}
                {product.galleryCount === 0 && existingGallery.length > 0 && (
                  <p className={style.fileName}>{existingGallery.length} current image(s)</p>
                )}
                {(galleryPreviewUrls.length > 0 || existingGallery.length > 0) && (
                  <div className={style.galleryPreview}>
                    {galleryPreviewUrls.length > 0 ? (
                      galleryPreviewUrls.map((url, index) => (
                        <div key={`new-${index}`} className={style.galleryImage}>
                          <img src={url} alt={`gallery-${index}`} />
                          <button type="button" className={style.removeSlotBtn} onClick={() => removeNewGalleryImage(index)} title="Remove image"><FaTrash /></button>
                        </div>
                      ))
                    ) : (
                      existingGallery.map((img, index) => (
                        <div key={`existing-${index}`} className={style.galleryImage}>
                          <img src={getImageUrl(img)} alt={`gallery-${index}`} />
                          <button type="button" className={style.removeSlotBtn} onClick={() => removeExistingGalleryImage(index)} title="Remove image"><FaTrash /></button>
                        </div>
                      ))
                    )}
                    <div className={style.galleryActionsRow}>
                      {galleryPreviewUrls.length > 0 ? (
                        <button type="button" className={style.clearGalleryBtn} onClick={clearNewGallery}><FaTrash /> Remove All</button>
                      ) : existingGallery.length > 0 ? (
                        <button type="button" className={style.clearGalleryBtn} onClick={clearExistingGallery}><FaTrash /> Remove All</button>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className={style.formFooter}>
            <button type="submit" className={style.submitButton} disabled={removedExistingImage && !product.image}>
              {removedExistingImage && !product.image ? 'Add New Cover Image First' : 'Update Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProducts;