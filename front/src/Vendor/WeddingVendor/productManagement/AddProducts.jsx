import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPlus, FaImage, FaImages, FaTrash } from 'react-icons/fa';

import style from './AddProducts.module.css';
import Sidebar from '../sidebar/Sidebar';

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
    // Apply vendor dark theme if saved
    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') {
      document.body.classList.add('vendorDarkMode');
    } else {
      document.body.classList.remove('vendorDarkMode');
    }
  }, [navigate]);
  // Dynamic categories fetched from admin product categories
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');
  const [product, setProduct] = useState({
    name: '',
    category: '',
    price: '',
    description: '',
    location: '',
    image: null,
    imageName: '',
    gallery: [], // File[]
    galleryCount: 0,
    stock: 0,
    deliveryFee: ''
  });
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch product type categories (wedding product categories)
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCatLoading(true);
        setCatError('');
  const res = await axios.get('http://localhost:5000/api/category/categories/product');
  // Expecting array of category objects with name; sort A-Z case-insensitive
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProduct(prev => ({ ...prev, [name]: value }));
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
      formData.append('name', product.name);
      formData.append('category', product.category);
      formData.append('price', product.price);
      formData.append('description', product.description);
      formData.append('location', product.location);
      formData.append('stock', product.stock);
      formData.append('vendorId', vendorId);
      if (product.deliveryFee !== '') formData.append('deliveryFee', product.deliveryFee);
      if (product.image) formData.append('image', product.image);
      product.gallery.forEach(file => formData.append('gallery', file));

      const response = await axios.post('http://localhost:5000/api/products/add', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      onProductAdded(response.data);
      navigate('/wedding/products');
    } catch (error) {
      console.error('Error adding product:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={style.container}>
      <div className={style.sidebarWrapper}>
        <Sidebar />
      </div>
      

      <div className={style.mainContent}>
        <div className={style.header}>
          <button onClick={() => navigate('/wedding/products')} className={style.backButton}>
            <FaArrowLeft className={style.backIcon} /> Back to My Products
          </button>
          <h1 className={style.heading}>
            <FaPlus className={style.headingIcon} /> Add New Product
          </h1>
        </div>

        <form className={style.editForm} onSubmit={handleSubmit}>
          {/* Left Column - Basic Product Info */}
          <div className={style.formLeft}>
            {/* Product Name */}
            <div className={style.formGroup}>
              <label className={style.label}>
                Product Name*
              </label>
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

            {/* Category */}
            <div className={style.formGroup}>
              <label className={style.label}>
                Category*
              </label>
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

            {/* Price */}
            <div className={style.formGroup}>
              <label className={style.label}>
                Price (Rs)*
              </label>
              <input 
                type="number" 
                className={style.input}
                name="price" 
                value={product.price} 
                onChange={handleChange} 
                min="1" 
                required 
                placeholder="e.g. 2500"
              />
            </div>

            {/* Stock Quantity */}
            <div className={style.formGroup}>
              <label className={style.label}>
                Stock Quantity*
              </label>
              <input 
                type="number" 
                className={style.input}
                name="stock" 
                value={product.stock} 
                onChange={handleChange} 
                min="0" 
                required 
                placeholder="Available pieces"
              />
            </div>

            {/* Description */}
            <div className={style.formGroup}>
              <label className={style.label}>
                Description*
              </label>
              <textarea 
                className={style.textarea}
                name="description" 
                value={product.description} 
                onChange={handleChange} 
                required 
                placeholder="Describe the product in detail..."
              />
            </div>

            {/* Location */}
            <div className={style.formGroup}>
              <label className={style.label}>
                Location*
              </label>
              <input 
                type="text" 
                className={style.input}
                name="location" 
                value={product.location} 
                onChange={handleChange} 
                required 
                placeholder="e.g. Main Branch, Gulshan"
              />
            </div>

            {/* Delivery Fee */}
            <div className={style.formGroup}>
              <label className={style.label}>
                Delivery Fee (Rs)
              </label>
              <input 
                type="number" 
                className={style.input}
                name="deliveryFee" 
                value={product.deliveryFee} 
                onChange={handleChange} 
                min="0" 
                placeholder="Optional"
              />
            </div>
          </div>

          {/* Right Column - Images */}
          <div className={style.formRight}>
            {/* Cover Image */}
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

            {/* Gallery Images (max 10) */}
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