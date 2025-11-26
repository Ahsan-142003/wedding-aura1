import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPlus, FaImage, FaImages, FaTrash } from 'react-icons/fa';
import { SketchPicker } from 'react-color'; // Import SketchPicker

import style from './AddRentalModern.module.css';
import Sidebar from '../sidebar/Sidebar';

const AddRental = ({ onRentalAdded = () => {} }) => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);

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
    gallery: [],
    stock: 0,
    maxRentalDuration: '',
    colors: [],
  });
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [colorName, setColorName] = useState('');
  const [colorCode, setColorCode] = useState('#000000');
  // Removed showColorPicker, instead use displayColorPicker for specific color index
  const [displayColorPicker, setDisplayColorPicker] = useState(null); 

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCatLoading(true);
        setCatError('');
        const res = await axios.get('http://localhost:5000/api/category/categories/rental');
        const sorted = (res.data || []).slice().sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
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
    setRental(prev => ({ ...prev, image: null }));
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
      setRental(prev => ({ ...prev, image: file }));
      setImagePreviewUrl(newUrl);
    }
  };

  const handleGalleryChange = (e) => {
    const files = e.target.files;
    if (files.length > 10) {
      alert('You can only upload up to 10 gallery images.');
      return;
    }
    galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    const newUrls = Array.from(files).map(f => URL.createObjectURL(f));
    setRental(prev => ({ ...prev, gallery: Array.from(files) }));
    setGalleryPreviewUrls(newUrls);
  };

  const removeGalleryImage = (index) => {
    const updatedFiles = rental.gallery.filter((_, i) => i !== index);
    const updatedUrls = galleryPreviewUrls.filter((_, i) => i !== index);
    const removedUrl = galleryPreviewUrls[index];
    if (removedUrl) URL.revokeObjectURL(removedUrl);
    setRental(prev => ({ ...prev, gallery: updatedFiles }));
    setGalleryPreviewUrls(updatedUrls);
  };

  const handleAddColor = () => {
    if (colorName.trim() === '') {
      alert('Please enter a color name.');
      return;
    }
    setRental(prev => ({
      ...prev,
      colors: [...prev.colors, { name: colorName, code: colorCode }]
    }));
    setColorName('');
    setColorCode('#000000');
    // setShowColorPicker(false); // No longer needed
  };

  const handleRemoveColor = (index) => {
    setRental(prev => ({
      ...prev,
      colors: prev.colors.filter((_, i) => i !== index)
    }));
  };

  // Color picker specific handlers
  const handleClickColorPicker = (index) => {
    setDisplayColorPicker(index);
  };

  const handleCloseColorPicker = () => {
    setDisplayColorPicker(null);
  };

  const handleColorChangeComplete = (color, indexToUpdate) => {
    setRental(prev => ({
      ...prev,
      colors: prev.colors.map((colorItem, idx) =>
        idx === indexToUpdate ? { ...colorItem, code: color.hex } : colorItem
      )
    }));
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
      if (rental.colors.length > 0) formData.append('colors', JSON.stringify(rental.colors));
      formData.append('vendorId', vendorId);
      if (rental.image) formData.append('image', rental.image);
      rental.gallery.forEach(file => formData.append('gallery', file));

      const response = await axios.post('http://localhost:5000/api/rentals/add', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      onRentalAdded(response.data);
      navigate('/wedding/add-rental');
    } catch (error) {
      console.error('Error adding rental:', error);
      alert(`Error adding rental: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 3));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  return (
    <div className={style.container}>
      <div className={style.sidebarWrapper}>
        <Sidebar />
      </div>

      <div className={style.mainContent}>
        <div className={style.formContainer}>
          <div className={style.progressBar}>
            <div className={`${style.step} ${currentStep >= 1 ? style.active : ''}`}>
              <div className={style.stepIndicator}>1</div>
              <div className={style.stepLabel}>Details</div>
            </div>
            <div className={`${style.step} ${currentStep >= 2 ? style.active : ''}`}>
              <div className={style.stepIndicator}>2</div>
              <div className={style.stepLabel}>Pricing</div>
            </div>
            <div className={`${style.step} ${currentStep >= 3 ? style.active : ''}`}>
              <div className={style.stepIndicator}>3</div>
              <div className={style.stepLabel}>Media</div>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className={`${style.formStep} ${currentStep === 1 ? style.active : ''}`}>
              <div className={style.formGroup}>
                <label className={style.label}>Rental Name*</label>
                <input type="text" className={style.input} name="name" value={rental.name} onChange={handleChange} required placeholder="e.g. Bridal Lehenga Set" />
              </div>
              <div className={style.formGroup}>
                <label className={style.label}>Category*</label>
                <select className={style.select} name="category" value={rental.category} onChange={handleChange} required>
                  <option value="">Select a category</option>
                  {catLoading && <option disabled>Loading...</option>}
                  {categories.map(cat => (
                    <option key={cat._id} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className={style.formGroup}>
                <label className={style.label}>Description*</label>
                <textarea className={style.textarea} name="description" value={rental.description} onChange={handleChange} required placeholder="Describe the rental item..." />
              </div>
              <div className={style.formGroup}>
                <label className={style.label}>Measurements</label>
                <input type="text" className={style.input} name="measurements" value={rental.measurements} onChange={handleChange} placeholder="e.g. chest: 38, sleeve: 24, length: 45" />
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
                <label className={style.label}>Colors</label>
                <div className={style.colorInputContainer}>
                  <input
                    type="text"
                    className={style.input}
                    placeholder="Color Name"
                    value={colorName}
                    onChange={(e) => setColorName(e.target.value)}
                  />
                  <div
                    className={style.colorPreview}
                    style={{ backgroundColor: colorCode }}
                    onClick={() => handleClickColorPicker(-1)} // -1 to indicate adding new color
                  />
                  {displayColorPicker === -1 && (
                    <div className={style.pickerPopover}>
                      <div className={style.pickerCover} onClick={handleCloseColorPicker} />
                      <SketchPicker
                        color={colorCode}
                        onChangeComplete={(color) => setColorCode(color.hex)}
                      />
                    </div>
                  )}
                  <button type="button" className={style.addButton} onClick={handleAddColor}>Add</button>
                </div>
                
                <div className={style.selectedColors}>
                  {rental.colors.map((color, index) => (
                    <div key={index} className={style.selectedColor}>
                      <div
                        className={style.selectedColorPreview}
                        style={{ backgroundColor: color.code }}
                        onClick={() => handleClickColorPicker(index)}
                      />
                      <span>{color.name}</span>
                      {displayColorPicker === index && (
                        <div className={style.pickerPopover}>
                          <div className={style.pickerCover} onClick={handleCloseColorPicker} />
                          <SketchPicker
                            color={color.code}
                            onChangeComplete={(c) => handleColorChangeComplete(c, index)}
                          />
                        </div>
                      )}
                      <button type="button" onClick={() => handleRemoveColor(index)}><FaTrash /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className={`${style.formStep} ${currentStep === 2 ? style.active : ''}`}>
              <div className={style.formGroup}>
                <label className={style.label}>Price (Rs per day)*</label>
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
            </div>

            <div className={`${style.formStep} ${currentStep === 3 ? style.active : ''}`}>
              <div className={style.formGroup}>
                <label className={style.label}>Cover Image*</label>
                <div className={style.imageUpload} onClick={() => document.getElementById('coverImageInput').click()}>
                  <input type="file" id="coverImageInput" style={{ display: 'none' }} onChange={handleImageChange} accept="image/*" />
                  {imagePreviewUrl ? (
                    <div className={style.imagePreviewItem}>
                      <img src={imagePreviewUrl} alt="Cover Preview" />
                      <button type="button" className={style.removeImageBtn} onClick={handleRemoveCover}><FaTrash /></button>
                    </div>
                  ) : (
                    <p>Click to upload a cover image</p>
                  )}
                </div>
              </div>
              <div className={style.formGroup}>
                <label className={style.label}>Gallery Images (max 10)</label>
                <div className={style.imageUpload} onClick={() => document.getElementById('galleryImageInput').click()}>
                  <input type="file" id="galleryImageInput" style={{ display: 'none' }} multiple onChange={handleGalleryChange} accept="image/*" />
                  <p>Click to upload gallery images</p>
                </div>
                <div className={style.imagePreview}>
                  {galleryPreviewUrls.map((url, index) => (
                    <div key={index} className={style.imagePreviewItem}>
                      <img src={url} alt={`Gallery Preview ${index + 1}`} />
                      <button type="button" className={style.removeImageBtn} onClick={() => removeGalleryImage(index)}><FaTrash /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className={style.navigation}>
              {currentStep > 1 && (
                <button type="button" className={`${style.navButton} ${style.prev}`} onClick={prevStep}>Previous</button>
              )}
              {currentStep < 3 && (
                <button type="button" className={style.navButton} onClick={nextStep}>Next</button>
              )}
              {currentStep === 3 && (
                <button type="submit" className={style.navButton} disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : 'Save Rental'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddRental;

