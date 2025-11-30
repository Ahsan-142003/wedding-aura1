import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiArrowLeft, FiUpload, FiMapPin, FiEdit } from 'react-icons/fi';
import { FaTrash } from 'react-icons/fa';
import Sidebar from '../sidebar/Sidebar';
import { useNavigate, useParams } from 'react-router-dom';
import styles from './AddRentalModern.module.css';


const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const EditRental = () => {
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
  const { rentalId, id } = useParams();
  const navigate = useNavigate();
  const rid = rentalId || id;
  const [currentStep, setCurrentStep] = useState(1);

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
    gallery: [],
    maxRentalDuration: ''
  });
  const [color, setColor] = useState('');
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);
  const [existingGallery, setExistingGallery] = useState([]);
  const [removedExistingImage, setRemovedExistingImage] = useState(false);
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');
  const [colorName, setColorName] = useState('');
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

  useEffect(() => {
    const fetchRental = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/rentals/${rid}`);
        const data = res.data;
        setRental(data);
        setColor(data.color || '');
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
    const filesList = Array.from(e.target.files || []);
    if (filesList.length > 10) {
      alert('You can only upload up to 10 gallery images.');
      return;
    }

    // Revoke any previous preview URLs
    galleryPreviewUrls.forEach(url => { try { URL.revokeObjectURL(url); } catch (err) {} });

    const urls = filesList.map(file => URL.createObjectURL(file));
    setFormData(prev => ({ ...prev, gallery: filesList }));
    setGalleryPreviewUrls(urls);
    // Do not automatically clear existingGallery here; user can remove existing images explicitly
    setRemovedExistingImage(false);
  };

  const removeNewGalleryImage = (index) => {
    const updatedFiles = formData.gallery.filter((_, i) => i !== index);
    const removedUrl = galleryPreviewUrls[index];
    if (removedUrl) URL.revokeObjectURL(removedUrl);
    const updatedUrls = galleryPreviewUrls.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, gallery: updatedFiles }));
    setGalleryPreviewUrls(updatedUrls);
  };

  const removeExistingGalleryImage = (index) => {
    setExistingGallery(prev => prev.filter((_, i) => i !== index));
  };
  


  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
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
      if (color) toSend.append('color', color);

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
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 3));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  if (loading) return <div className={styles.loading}>Loading...</div>;
  if (error) return <div className={styles.error}>{error}</div>;

  return (
    <div className={styles.container}>
      <div className={styles.sidebarWrapper}><Sidebar /></div>
      <div className={styles.mainContent}>
        <div className={styles.formContainer}>
        <div className={styles.progressBar}>
            <div className={`${styles.step} ${currentStep >= 1 ? styles.active : ''}`}>
              <div className={styles.stepIndicator}>1</div>
              <div className={styles.stepLabel}>Details</div>
            </div>
            <div className={`${styles.step} ${currentStep >= 2 ? styles.active : ''}`}>
              <div className={styles.stepIndicator}>2</div>
              <div className={styles.stepLabel}>Pricing</div>
            </div>
            <div className={`${styles.step} ${currentStep >= 3 ? styles.active : ''}`}>
              <div className={styles.stepIndicator}>3</div>
              <div className={styles.stepLabel}>Media</div>
            </div>
          </div>
          <form onSubmit={handleSubmit}>
          <div className={`${styles.formStep} ${currentStep === 1 ? styles.active : ''}`}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Rental Name*</label>
                <input type="text" className={styles.input} name="name" value={formData.name} onChange={handleChange} required placeholder="e.g. Bridal Lehenga - Red" />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.label}>Category*</label>
                <select className={styles.select} name="category" value={formData.category} onChange={handleChange} required>
                  <option value="">Select a category</option>
                  {catLoading && <option disabled>Loading...</option>}
                  {categories.map(cat => (<option key={cat._id} value={cat.name}>{cat.name}</option>))}
                </select>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.label}>Description*</label>
                <textarea className={styles.textarea} name="description" value={formData.description} onChange={handleChange} required placeholder="Describe the rental item..." />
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
              {/* <div className={styles.formGroup}>
                <label className={styles.label}><FiMapPin className={styles.labelIcon} />Location*</label>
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
              <div className={styles.formGroup}>
                <label className={styles.label}>Color</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Color Name"
                  name="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                />
              </div>
            </div>

            <div className={`${styles.formStep} ${currentStep === 2 ? styles.active : ''}`}>
              <div className={styles.formGroup}>
                  <label className={styles.label}>Price (Rs per day)*</label>
                  <input type="number" className={styles.input} name="price" value={formData.price} onChange={handleChange} min="1" required placeholder="e.g. 2500" />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Stock*</label>
                  <input type="number" className={styles.input} name="stock" value={formData.stock} onChange={handleChange} min="0" required placeholder="Available pieces" />
                </div>
              <div className={styles.formGroup}>
                <label className={styles.label}>Maximum Rental Duration (Days)</label>
                <input type="number" className={styles.input} name="maxRentalDuration" value={formData.maxRentalDuration} onChange={handleChange} min="1" placeholder="e.g. 7" />
              </div>
            </div>

            <div className={`${styles.formStep} ${currentStep === 3 ? styles.active : ''}`}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Cover Image*</label>
                <div className={styles.imageUpload} onClick={() => document.getElementById('coverImageInput').click()}>
                  <input type="file" id="coverImageInput" style={{ display: 'none' }} onChange={handleImageChange} accept="image/*" />
                  {imagePreviewUrl ? (
                    <div className={styles.imagePreviewItem}>
                      <img src={imagePreviewUrl} alt="Cover Preview" />
                      <button type="button" className={styles.removeImageBtn} onClick={removeCoverImage}><FaTrash /></button>
                    </div>
                  ) : (
                    <p>Click to upload a cover image</p>
                  )}
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.label}>Gallery Images (max 10)</label>
                <div className={styles.imageUpload} onClick={() => document.getElementById('galleryImageInput').click()}>
                  <input type="file" id="galleryImageInput" style={{ display: 'none' }} multiple onChange={handleGalleryChange} accept="image/*" />
                  <p>Click to upload gallery images</p>
                </div>
                <div className={styles.imagePreview}>
                    {galleryPreviewUrls.map((url, index) => (
                      <div key={`new-${index}`} className={styles.imagePreviewItem}>
                        <img src={url} alt={`gallery-${index}`} />
                        <button type="button" className={styles.removeImageBtn} onClick={() => removeNewGalleryImage(index)} title="Remove image"><FaTrash /></button>
                      </div>
                    ))}
                    {existingGallery.map((img, index) => (
                      <div key={`existing-${index}`} className={styles.imagePreviewItem}>
                        <img src={getImageUrl(img)} alt={`gallery-${index}`} />
                        <button type="button" className={styles.removeImageBtn} onClick={() => removeExistingGalleryImage(index)} title="Remove image"><FaTrash /></button>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            <div className={styles.navigation}>
              {currentStep > 1 && (
                <button type="button" className={`${styles.navButton} ${styles.prev}`} onClick={prevStep}>Previous</button>
              )}
              {currentStep < 3 && (
                <button type="button" className={styles.navButton} onClick={nextStep}>Next</button>
              )}
              {currentStep === 3 && (
                <button type="submit" className={styles.navButton} disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : 'Update Rental'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditRental;