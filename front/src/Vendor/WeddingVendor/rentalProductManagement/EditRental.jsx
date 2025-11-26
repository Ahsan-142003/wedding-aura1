import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiArrowLeft, FiUpload, FiMapPin, FiEdit } from 'react-icons/fi';
import { FaTrash } from 'react-icons/fa';
import Sidebar from '../sidebar/Sidebar';
import { useNavigate, useParams } from 'react-router-dom';
import styles from './EditRental.module.css';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const EditRental = () => {
  const { rentalId, id } = useParams();
  const navigate = useNavigate();
  const rid = rentalId || id;

  // Apply vendor dark mode preference on mount
  useEffect(() => {
    const saved = localStorage.getItem('vendorDarkMode');
    if (saved === 'true') document.body.classList.add('vendorDarkMode');
    else document.body.classList.remove('vendorDarkMode');
  }, []);

  const [rental, setRental] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    description: '',
    location: '',
    measurements: '',
    targetGender: 'Both',
    stock: 0,
    image: null,
    imageName: '',
    gallery: [],
    galleryCount: 0,
    maxRentalDuration: ''
  });

  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);
  const [existingGallery, setExistingGallery] = useState([]);
  const [removedExistingImage, setRemovedExistingImage] = useState(false);

  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCatLoading(true);
        setCatError('');
  // fetch only categories of type 'rental' so edit form shows matching categories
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

  useEffect(() => {
    const fetchRental = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/rentals/${rid}`);
        const data = res.data;
        setRental(data);
        setFormData(prev => ({
          ...prev,
          name: data.name || '',
          category: data.category || '',
          price: data.price || '',
          description: data.description || '',
          location: data.location || '',
          measurements: data.measurements || '',
          targetGender: data.targetGender || 'Both',
          stock: data.stock ?? 0,
          maxRentalDuration: data.maxRentalDuration || ''
        }));
        setImagePreviewUrl(data.image ? getImageUrl(data.image) : null);
        setExistingGallery(data.gallery || []);
        setGalleryPreviewUrls([]);
      } catch (err) {
        console.error(err);
        setError('Failed to load rental data');
      } finally {
        setLoading(false);
      }
    };
    if (rid) fetchRental();
  }, [rid]);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const toSend = new FormData();
      toSend.append('name', formData.name);
      toSend.append('category', formData.category);
      toSend.append('price', formData.price);
  toSend.append('targetGender', formData.targetGender);
      toSend.append('measurements', formData.measurements);
      toSend.append('description', formData.description);
      toSend.append('location', formData.location);
      toSend.append('stock', formData.stock);
      if (formData.maxRentalDuration) toSend.append('maxRentalDuration', formData.maxRentalDuration);

      if (formData.image) toSend.append('image', formData.image);
      formData.gallery.forEach(file => toSend.append('gallery', file));

      if (formData.gallery.length === 0) {
        toSend.append('retainGallery', JSON.stringify(existingGallery));
      }

      if (removedExistingImage && !formData.image) {
        toSend.append('removeImage', 'true');
      }

      await axios.put(`http://localhost:5000/api/rentals/${rid}`, toSend, { headers: { 'Content-Type': 'multipart/form-data' } });
  navigate('/wedding/add-rental');
    } catch (err) {
      console.error('Error updating rental:', err);
      alert('Failed to update rental. Please try again.');
    }
  };

  if (loading) return <div className={styles.loading}>Loading...</div>;
  if (error) return <div className={styles.error}>{error}</div>;

  return (
    <div className={styles.container}>
      <div className={styles.sidebarWrapper}><Sidebar /></div>
      <div className={styles.mainContent}>
        <div className={styles.header}>
          <button onClick={() => navigate('/wedding/add-rental')} className={styles.backButton}>
            <FiArrowLeft className={styles.backIcon} /> Back to My Rentals
          </button>
          <h1 className={styles.heading}><FiEdit className={styles.headingIcon} /> Edit Rental</h1>
        </div>
        <form className={styles.editForm} onSubmit={handleSubmit}>
          <div className={styles.formLeft}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Rental Name*</label>
              <input type="text" className={styles.input} name="name" value={formData.name} onChange={handleChange} required placeholder="e.g. Bridal Lehenga - Red" />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Category*</label>
              <select className={styles.select} name="category" value={formData.category} onChange={handleChange} required>
                <option value="">Select a category</option>
                {catLoading && <option value="" disabled>Loading categories...</option>}
                {catError && <option value="" disabled>{catError}</option>}
                {!catLoading && !catError && categories.length === 0 && (
                  <option value="" disabled>No categories found</option>
                )}
                {formData.category && !catLoading && !catError && categories.length > 0 && !categories.some(c => c.name === formData.category) && (
                  <option value={formData.category}>{formData.category} (current)</option>
                )}
                {categories.map(cat => (<option key={cat._id} value={cat.name}>{cat.name}</option>))}
              </select>
            </div>
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Price (Rs)*</label>
                <input type="number" className={styles.input} name="price" value={formData.price} onChange={handleChange} min="1" required placeholder="e.g. 2500" />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.label}>Stock*</label>
                <input type="number" className={styles.input} name="stock" value={formData.stock} onChange={handleChange} min="0" required placeholder="Available pieces" />
              </div>
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Maximum Rental Duration (Days)</label>
              <input type="number" className={styles.input} name="maxRentalDuration" value={formData.maxRentalDuration} onChange={handleChange} min="1" placeholder="e.g. 7" />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Measurements</label>
              <input type="text" className={styles.input} name="measurements" value={formData.measurements} onChange={handleChange} placeholder="e.g. chest: 38, sleeve: 24, length: 45" />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Target Gender</label>
              <select className={styles.select} name="targetGender" value={formData.targetGender} onChange={handleChange}>
                <option value="Both">Both</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Description*</label>
              <textarea className={styles.textarea} name="description" value={formData.description} onChange={handleChange} required placeholder="Describe the rental item..." />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}><FiMapPin className={styles.labelIcon} />Location*</label>
              <input type="text" className={styles.input} name="location" value={formData.location} onChange={handleChange} required placeholder="e.g. Model Town Branch" />
            </div>
          </div>
          <div className={styles.formRight}>
            <div className={styles.formGroup}>
              <label className={styles.label}><FiUpload className={styles.labelIcon} />Cover Image*</label>
              <label className={styles.uploadLabel}>
                <input type="file" className={styles.fileInput} name="image" accept="image/*" onChange={handleImageChange} />
                Choose File
              </label>
              {formData.imageName && !removedExistingImage && <p className={styles.fileName}>Selected: {formData.imageName}</p>}
              {!formData.imageName && imagePreviewUrl && rental && rental.image && !removedExistingImage && (
                <p className={styles.fileName}>Current: {rental.image.split('/').pop()}</p>
              )}
              {(imagePreviewUrl || (rental && rental.image)) && !removedExistingImage && (
                <div className={styles.imagePreview}>
                  <img src={imagePreviewUrl || getImageUrl(rental.image)} alt="Cover Preview" />
                  <button type="button" className={styles.removeImageBtn} onClick={removeCoverImage} title="Remove cover"><FaTrash /></button>
                </div>
              )}
              {removedExistingImage && !formData.image && (
                <p className={styles.fileName} style={{color:'#ff5252'}}>Cover image removed. Please upload a new one before saving.</p>
              )}
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}><FiUpload className={styles.labelIcon} />Gallery Images (max 10)</label>
              <label className={styles.uploadLabel}>
                <input type="file" className={styles.fileInput} name="gallery" multiple accept="image/*" onChange={handleGalleryChange} />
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
                        <button type="button" className={styles.galleryDeleteBtn} onClick={() => removeNewGalleryImage(index)} title="Remove image"><FaTrash /></button>
                      </div>
                    ))
                  ) : (
                    existingGallery.map((img, index) => (
                      <div key={`existing-${index}`} className={styles.galleryImage}>
                        <img src={getImageUrl(img)} alt={`gallery-${index}`} />
                        <button type="button" className={styles.galleryDeleteBtn} onClick={() => removeExistingGalleryImage(index)} title="Remove image"><FaTrash /></button>
                      </div>
                    ))
                  )}
                  <div className={styles.galleryActionsRow}>
                    {galleryPreviewUrls.length > 0 ? (
                      <button type="button" className={styles.clearGalleryBtn} onClick={clearNewGallery}>Remove All</button>
                    ) : existingGallery.length > 0 ? (
                      <button type="button" className={styles.clearGalleryBtn} onClick={clearExistingGallery}>Remove All</button>
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className={styles.formFooter}>
            <button type="submit" className={styles.submitButton} disabled={removedExistingImage && !formData.image}>
              {removedExistingImage && !formData.image ? 'Add New Cover Image First' : 'Update Rental'}
            </button>
            <p className={styles.formHint}>* Required fields. Make sure to review all information before saving.</p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditRental;
