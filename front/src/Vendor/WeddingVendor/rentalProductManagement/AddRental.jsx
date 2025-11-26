import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPlus, FaImage, FaImages, FaTrash } from 'react-icons/fa';

import style from './AddRental.module.css';
import Sidebar from '../sidebar/Sidebar';

const AddRental = ({ onRentalAdded = () => {} }) => {
  const navigate = useNavigate();
  // Apply vendor dark mode preference on mount
  useEffect(() => {
    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') document.body.classList.add('vendorDarkMode');
    else document.body.classList.remove('vendorDarkMode');
  }, []);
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

  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');
  const [rental, setRental] = useState({
    name: '',
    category: '',
    price: '',
    description: '',
    measurements: '',
    targetGender: 'Both',
    location: '',
    image: null,
    imageName: '',
    gallery: [],
    galleryCount: 0,
    stock: 0,
    maxRentalDuration: '',
    // deliveryFee removed
  });
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCatLoading(true);
        setCatError('');
  const res = await axios.get('http://localhost:5000/api/category/categories/rental');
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
    setRental(prev => ({ ...prev, image: null, imageName: '' }));
  };

  const clearGallery = () => {
    galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    setGalleryPreviewUrls([]);
    setRental(prev => ({ ...prev, gallery: [], galleryCount: 0 }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setRental(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      const newUrl = URL.createObjectURL(file);
      setRental(prev => ({ ...prev, image: file, imageName: file.name }));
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
      setRental(prev => ({ ...prev, gallery: [], galleryCount: 0 }));
      return;
    }
    galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    const newUrls = Array.from(files).map(f => URL.createObjectURL(f));
    setRental(prev => ({ ...prev, gallery: Array.from(files), galleryCount: files.length }));
    setGalleryPreviewUrls(newUrls);
  };

  const removeGalleryImage = (index) => {
    const updatedFiles = rental.gallery.filter((_, i) => i !== index);
    const updatedUrls = galleryPreviewUrls.filter((_, i) => i !== index);
    const removedUrl = galleryPreviewUrls[index];
    if (removedUrl) URL.revokeObjectURL(removedUrl);
    setRental(prev => ({ ...prev, gallery: updatedFiles, galleryCount: updatedFiles.length }));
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
      formData.append('name', rental.name);
      formData.append('category', rental.category);
      formData.append('price', rental.price);
  formData.append('measurements', rental.measurements);
      formData.append('description', rental.description);
    formData.append('targetGender', rental.targetGender);
      formData.append('location', rental.location);
      formData.append('stock', rental.stock);
      if (rental.maxRentalDuration) formData.append('maxRentalDuration', rental.maxRentalDuration);
      formData.append('vendorId', vendorId);
      if (rental.image) formData.append('image', rental.image);
      rental.gallery.forEach(file => formData.append('gallery', file));

      // NOTE: backend endpoint for rentals may not exist yet. Using /api/rentals/add
      const response = await axios.post('http://localhost:5000/api/rentals/add', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      onRentalAdded(response.data);
      navigate('/wedding/add-rental');
    } catch (error) {
      console.error('Error adding rental:', error);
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
          <button onClick={() => navigate('/wedding/add-rental')} className={style.backButton}>
            <FaArrowLeft className={style.backIcon} /> Back to My Rentals
          </button>
          <h1 className={style.heading}>
            <FaPlus className={style.headingIcon} /> Add New Rental
          </h1>
        </div>

        <form className={style.editForm} onSubmit={handleSubmit}>
          <div className={style.formLeft}>
            <div className={style.formGroup}>
              <label className={style.label}>Rental Name*</label>
              <input type="text" className={style.input} name="name" value={rental.name} onChange={handleChange} required placeholder="e.g. Bridal Lehenga Set" />
            </div>

            <div className={style.formGroup}>
              <label className={style.label}>Category*</label>
              <select className={style.select} name="category" value={rental.category} onChange={handleChange} required>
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
              <label className={style.label}>Price (Rs)*</label>
              <input type="number" className={style.input} name="price" value={rental.price} onChange={handleChange} min="1" required placeholder="e.g. 2500" />
            </div>

            <div className={style.formGroup}>
              <label className={style.label}>Stock Quantity*</label>
              <input type="number" className={style.input} name="stock" value={rental.stock} onChange={handleChange} min="0" required placeholder="Available pieces" />
            </div>

            <div className={style.formGroup}>
              <label className={style.label}>Maximum Rental Duration (Days)</label>
              <input type="number" className={style.input} name="maxRentalDuration" value={rental.maxRentalDuration} onChange={handleChange} min="1" placeholder="e.g. 7" />
            </div>

            <div className={style.formGroup}>
              <label className={style.label}>Description*</label>
              <textarea className={style.textarea} name="description" value={rental.description} onChange={handleChange} required placeholder="Describe the rental item..." />
            </div>

            <div className={style.formGroup}>
              <label className={style.label}>Measurements</label>
              <input
                type="text"
                className={style.input}
                name="measurements"
                value={rental.measurements}
                onChange={handleChange}
                placeholder="e.g. chest: 38, sleeve: 24, length: 45"
              />
            </div>

            <div className={style.formGroup}>
              <label className={style.label}>Target Gender</label>
              <select className={style.select} name="targetGender" value={rental.targetGender} onChange={handleChange}>
                <option value="Both">Both</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </div>

            <div className={style.formGroup}>
              <label className={style.label}>Location*</label>
              <input type="text" className={style.input} name="location" value={rental.location} onChange={handleChange} required placeholder="e.g. Main Branch, Gulshan" />
            </div>

            <div className={style.formGroup}>
              {/* Delivery fee removed */}
            </div>
          </div>

          <div className={style.formRight}>
            <div className={style.formGroup}>
              <label className={style.label}><FaImage className={style.labelIcon} /> Cover Image*</label>
              <label className={style.uploadLabel}>
                <input type="file" className={style.fileInput} onChange={handleImageChange} required />
                Choose File
              </label>
              {rental.imageName && <p className={style.fileName}>Selected: {rental.imageName}</p>}
              {imagePreviewUrl && (
                <div className={style.imagePreview}>
                  <img src={imagePreviewUrl} alt="Cover Preview" />
                  <button type="button" className={style.removeImageBtn} onClick={handleRemoveCover} title="Remove cover image"><FaTrash /></button>
                </div>
              )}
            </div>

            <div className={style.formGroup}>
              <label className={style.label}><FaImages className={style.labelIcon} /> Gallery Images (max 10)</label>
              <label className={style.uploadLabel}>
                <input type="file" className={style.fileInput} name="gallery" multiple onChange={handleGalleryChange} />
                Choose Files
              </label>
              {rental.galleryCount > 0 && (
                <p className={style.fileName}>{rental.galleryCount} image(s) selected</p>
              )}
              {rental.galleryCount > 0 && (
                <div className={style.galleryPreview}>
                  {Array.from(rental.gallery).map((file, index) => (
                    <div key={index} className={style.galleryImage}>
                      <img src={galleryPreviewUrls[index]} alt={`gallery-${index}`} />
                      <button type="button" onClick={() => removeGalleryImage(index)} className={style.removeSlotBtn}><FaTrash /></button>
                    </div>
                  ))}
                  <div className={style.galleryActionsRow}>
                    <button type="button" onClick={clearGallery} className={style.clearGalleryBtn}><FaTrash /> Remove All</button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className={style.formFooter}>
            <button type="submit" className={style.submitButton} disabled={isSubmitting}>{isSubmitting ? 'Saving Rental...' : 'Save Rental'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddRental;

