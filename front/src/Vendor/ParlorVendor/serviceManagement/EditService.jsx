import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiArrowLeft, FiUpload, FiPlus, FiTrash2, FiClock, FiMapPin, FiDollarSign, FiEdit, FiCalendar } from 'react-icons/fi';
import { FaTrash } from 'react-icons/fa';
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';
import { useNavigate, useParams } from 'react-router-dom';
import styles from './EditService.module.css';

const daysOfWeek = [
  { id: 'mon', name: 'Monday' },
  { id: 'tue', name: 'Tuesday' },
  { id: 'wed', name: 'Wednesday' },
  { id: 'thu', name: 'Thursday' },
  { id: 'fri', name: 'Friday' },
  { id: 'sat', name: 'Saturday' },
  { id: 'sun', name: 'Sunday' }
];

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const EditService = () => {
    const [vendorCity, setVendorCity] = useState('');

    // Dark theme initialization
    useEffect(() => {
      const isDarkMode = localStorage.getItem('isDarkMode') === 'true';
      if (isDarkMode) {
        document.body.classList.add('vendorDarkMode');
      } else {
        document.body.classList.remove('vendorDarkMode');
      }
    }, []);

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
  const { serviceId } = useParams();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    duration: '60',
    description: '',
    location: '',
    image: null,
    imageName: '',
    gallery: [],
    galleryCount: 0,
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    commonDays: {
      mon: true,
      tue: true,
      wed: true,
      thu: true,
      fri: true,
      sat: false,
      sun: false
    },
    commonSlots: [{ time: '9:00 AM - 5:00 PM' }],
    customDaySlots: {
      mon: [],
      tue: [],
      wed: [],
      thu: [],
      fri: [],
      sat: [],
      sun: []
    }
  });

  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);
  const [existingGallery, setExistingGallery] = useState([]);
  const [removedExistingImage, setRemovedExistingImage] = useState(false);

  // Dynamic service categories
  const [serviceCategories, setServiceCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');

  const fetchServiceCategories = async (currentCat) => {
    try {
      setCatLoading(true);
      setCatError('');
  const res = await axios.get('http://localhost:5000/api/category/categories/service');
      let list = (res.data || []).slice().sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
      // Ensure current category (from existing service) appears even if removed from admin later
      if (currentCat && currentCat.trim() && !list.some(c => c.name.toLowerCase() === currentCat.toLowerCase())) {
        list = [...list, { _id: 'temp-current', name: currentCat }].sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
      }
      setServiceCategories(list);
    } catch (err) {
      console.error('Failed to load service categories', err);
      setCatError('Failed to load categories');
    } finally {
      setCatLoading(false);
    }
  };

  useEffect(() => {
    const fetchService = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/services/${serviceId}`);
        const data = res.data;
        setService(data);
        
        const transformedData = {
          name: data.name || '',
          category: data.category || '',
          price: data.price || '',
          duration: data.duration || '60',
          description: data.description || '',
          location: data.location || '',
          image: null,
          imageName: '',
          gallery: [],
          galleryCount: 0,
          startDate: data.startDate || new Date().toISOString().split('T')[0],
          endDate: data.endDate || '',
          commonDays: data.commonDays || {
            mon: true,
            tue: true,
            wed: true,
            thu: true,
            fri: true,
            sat: false,
            sun: false
          },
          commonSlots: data.commonSlots || [{ time: '9:00 AM - 5:00 PM', maxBookings: '' }],
          customDaySlots: data.customDaySlots || {
            mon: [],
            tue: [],
            wed: [],
            thu: [],
            fri: [],
            sat: [],
            sun: []
          }
        };
        
        setFormData(transformedData);
  setImagePreviewUrl(data.image ? getImageUrl(data.image) : null);
  setExistingGallery(data.gallery || []);
  setGalleryPreviewUrls([]); // only for new uploads
      } catch (err) {
        setError('Failed to load service data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchService();
  }, [serviceId]);

  // Fetch categories (after service fetch we know current category; add separate effect)
  useEffect(() => {
    fetchServiceCategories(formData.category);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.category]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Common days handlers
  const toggleCommonDay = (day) => {
    setFormData(prev => ({
      ...prev,
      commonDays: {
        ...prev.commonDays,
        [day]: !prev.commonDays[day]
      }
    }));
  };

  // Common slot handlers
  const handleCommonSlotChange = (index, value) => {
    const updatedSlots = [...formData.commonSlots];
    updatedSlots[index].time = value;
    setFormData(prev => ({ ...prev, commonSlots: updatedSlots }));
  };

  const addCommonSlot = () => {
    setFormData(prev => ({
      ...prev,
      commonSlots: [...prev.commonSlots, { time: '' }]
    }));
  };

  const removeCommonSlot = (index) => {
    const updatedSlots = formData.commonSlots.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, commonSlots: updatedSlots }));
  };

  // Custom day slot handlers
  const handleDaySlotChange = (day, index, value) => {
    const updatedSlots = [...formData.customDaySlots[day]];
    updatedSlots[index].time = value;
    setFormData(prev => ({
      ...prev,
      customDaySlots: {
        ...prev.customDaySlots,
        [day]: updatedSlots
      }
    }));
  };

  const addDaySlot = (day) => {
    setFormData(prev => ({
      ...prev,
      customDaySlots: {
        ...prev.customDaySlots,
        [day]: [...prev.customDaySlots[day], { time: '' }]
      }
    }));
  };

  const removeDaySlot = (day, index) => {
    const updatedSlots = formData.customDaySlots[day].filter((_, i) => i !== index);
    setFormData(prev => ({
      ...prev,
      customDaySlots: {
        ...prev.customDaySlots,
        [day]: updatedSlots
      }
    }));
  };

  // Date handlers
  const handleDateChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Image handlers
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      const newUrl = URL.createObjectURL(file);
      setFormData(prev => ({
        ...prev,
        image: file,
        imageName: file.name,
      }));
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
      setFormData(prev => ({
        ...prev,
        gallery: [],
        galleryCount: 0,
      }));
      galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
      setGalleryPreviewUrls([]);
      return;
    }

    galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    const newUrls = Array.from(files).map(file => URL.createObjectURL(file));

    setFormData(prev => ({
      ...prev,
      gallery: Array.from(files),
      galleryCount: files.length,
    }));
    setGalleryPreviewUrls(newUrls);
    setExistingGallery([]); // ignore old gallery after new selection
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
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('category', formData.category);
      formDataToSend.append('price', formData.price);
      formDataToSend.append('duration', formData.duration);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('location', formData.location);
      formDataToSend.append('startDate', formData.startDate);
      formDataToSend.append('endDate', formData.endDate);
      formDataToSend.append('commonDays', JSON.stringify(formData.commonDays));
      // Remove maxBookings from slots before sending
      const processedCommonSlots = formData.commonSlots.map(slot => ({
        time: slot.time || ''
      }));
      formDataToSend.append('commonSlots', JSON.stringify(processedCommonSlots));

      const processedCustomSlots = {};
      Object.keys(formData.customDaySlots).forEach(day => {
        processedCustomSlots[day] = formData.customDaySlots[day].map(slot => ({
          time: slot.time || ''
        }));
      });
      formDataToSend.append('customDaySlots', JSON.stringify(processedCustomSlots));
      
      if (formData.image) {
        formDataToSend.append('image', formData.image);
      }
      formData.gallery.forEach(file => formDataToSend.append('gallery', file));

      if (formData.gallery.length === 0) {
        formDataToSend.append('retainGallery', JSON.stringify(existingGallery));
      }
      if (removedExistingImage && !formData.image) {
        formDataToSend.append('removeImage', 'true');
      }

      await axios.put(`http://localhost:5000/api/services/${serviceId}`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      navigate('/parlor/services');
    } catch (err) {
      console.error('Error updating service:', err);
      alert('Failed to update service. Please try again.');
    }
  };

  if (loading) return <div className={styles.loading}>Loading...</div>;
  if (error) return <div className={styles.error}>{error}</div>;

  return (
    <div className={styles.container}>
      <div className={styles.sidebarWrapper}>
        <Sidebar />
      </div>
      <div className={styles.mainContent}>
        <TopLayout />
        <div className={styles.header}>
          <button onClick={() => navigate('/parlor/services')} className={styles.backButton}>
            <FiArrowLeft className={styles.backIcon} /> Back to My Services
          </button>
          <h1 className={styles.heading}>
            <FiEdit className={styles.headingIcon} /> Edit Service
          </h1>
        </div>
        <form className={styles.editForm} onSubmit={handleSubmit}>
          <div className={styles.formLeft}>
            {/* Service Name */}
            <div className={styles.formGroup}>
              <label className={styles.label}>Service Name*</label>
              <input type="text" className={styles.input} name="name" value={formData.name} onChange={handleChange} required placeholder="e.g. Bridal Makeup Package" />
            </div>
            
            {/* Category */}
            <div className={styles.formGroup}>
              <label className={styles.label}>Category*</label>
              <select className={styles.select} name="category" value={formData.category} onChange={handleChange} required>
                <option value="">Select a category</option>
                {catLoading && <option value="" disabled>Loading categories...</option>}
                {catError && <option value="" disabled>{catError}</option>}
                {!catLoading && !catError && serviceCategories.length === 0 && (
                  <option value="" disabled>No categories found</option>
                )}
                {serviceCategories.map(cat => (
                  <option key={cat._id || cat.name} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            </div>
            
            {/* Price */}
            <div className={styles.formGroup}>
              <label className={styles.label}>Price (Rs)*</label>
              <input type="number" className={styles.input} name="price" value={formData.price} onChange={handleChange} min="1" required placeholder="e.g. 2500" />
            </div>
            
            {/* Duration */}
            <div className={styles.formGroup}>
              <label className={styles.label}><FiClock className={styles.labelIcon} />Duration (minutes)*</label>
              <input type="number" className={styles.input} name="duration" value={formData.duration} onChange={handleChange} min="15" step="15" required placeholder="e.g. 60" />
            </div>
            
            {/* Description */}
            <div className={styles.formGroup}>
              <label className={styles.label}>Description*</label>
              <textarea className={styles.textarea} name="description" value={formData.description} onChange={handleChange} required placeholder="Describe the service in detail..." />
            </div>
            
            {/* Location */}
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
            
            {/* Cover Image */}
            <div className={styles.formGroup}>
              <label className={styles.label}><FiUpload className={styles.labelIcon} />Cover Image*</label>
              <label className={styles.uploadLabel}>
                <input type="file" className={styles.fileInput} name="image" accept="image/*" onChange={handleImageChange} />
                Choose File
              </label>
              {formData.imageName && !removedExistingImage && <p className={styles.fileName}>Selected: {formData.imageName}</p>}
              {!formData.imageName && imagePreviewUrl && service.image && !removedExistingImage && (
                <p className={styles.fileName}>Current: {service.image.split('/').pop()}</p>
              )}
              {(imagePreviewUrl || service.image) && !removedExistingImage && (
                <div className={styles.imagePreview}>
                  <img src={imagePreviewUrl || getImageUrl(service.image)} alt="Cover Preview" />
                  <button type="button" className={styles.removeImageBtn} onClick={removeCoverImage} title="Remove cover"><FaTrash /></button>
                </div>
              )}
              {removedExistingImage && !formData.image && (
                <p className={styles.fileName} style={{color:'#ff5252'}}>Cover image removed. Upload new before saving.</p>
              )}
            </div>
            
            {/* Gallery Images */}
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
          
          {/* Right Column - Scheduling */}
          <div className={styles.formRight}>
            {/* Date Range Inputs */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FiCalendar className={styles.labelIcon} />
                Date Range*
              </label>
              <div className={styles.dateRangeInputs}>
                <div className={styles.formGroup}>
                  <label className={styles.subLabel}>Start Date*</label>
                  <input
                    type="date"
                    className={styles.input}
                    min={new Date().toISOString().split('T')[0]}
                    value={formData.startDate}
                    onChange={(e) => handleDateChange('startDate', e.target.value)}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.subLabel}>End Date*</label>
                  <input
                    type="date"
                    className={styles.input}
                    min={formData.startDate}
                    value={formData.endDate}
                    onChange={(e) => handleDateChange('endDate', e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Common Slots Section */}
            <div className={styles.commonSlotsSection}>
              <h4>Common Time Slots</h4>
              <div className={styles.commonDaysSelection}>
                <label>Apply to these days:</label>
                <div className={styles.daysCheckboxGroup}>
                  {daysOfWeek.map(day => (
                    <label key={day.id} className={styles.dayCheckbox}>
                      <input
                        type="checkbox"
                        checked={formData.commonDays[day.id]}
                        onChange={() => toggleCommonDay(day.id)}
                      />
                      <span>{day.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              
              {formData.commonSlots.map((slot, index) => (
                <div key={`common-${index}`} className={styles.slotRow}>
                  <div className={styles.slotInputGroup}>
                    <input
                      type="text"
                      className={styles.slotInput}
                      placeholder="e.g. 9:00 AM - 5:00 PM"
                      value={slot.time}
                      onChange={(e) => handleCommonSlotChange(index, e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type="button"
                    className={styles.removeSlotBtn}
                    onClick={() => removeCommonSlot(index)}
                  >
                    <FiTrash2 />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addCommonSlot}
                className={styles.addSlotBtn}
              >
                <FiPlus /> Add Common Time Slot
              </button>
            </div>

            {/* Custom Day Slots Section */}
            <div className={styles.customSlotsSection}>
              <h4>Custom Time Slots for Specific Days</h4>
              <p>These will override common slots for the specified days</p>
              
              {daysOfWeek.map(day => (
                <div key={day.id} className={styles.daySlotSection}>
                  <h5>{day.name}</h5>
                  
                  {formData.customDaySlots[day.id].length > 0 ? (
                    formData.customDaySlots[day.id].map((slot, index) => (
                      <div key={index} className={styles.slotRow}>
                        <div className={styles.slotInputGroup}>
                          <input
                            type="text"
                            className={styles.slotInput}
                            placeholder="e.g. 10:00 AM - 2:00 PM"
                            value={slot.time}
                            onChange={(e) => handleDaySlotChange(day.id, index, e.target.value)}
                            required
                          />
                        </div>
                        <button
                          type="button"
                          className={styles.removeSlotBtn}
                          onClick={() => removeDaySlot(day.id, index)}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className={styles.noSlotsMessage}>
                      <p>No custom slots - using common slots for this day</p>
                    </div>
                  )}
                  
                  <button
                    type="button"
                    onClick={() => addDaySlot(day.id)}
                    className={styles.addCustomSlotBtn}
                  >
                    <FiPlus /> Add Custom Slot for {day.name}
                  </button>
                </div>
              ))}
            </div>
          </div>
          
          <div className={styles.formFooter}>
            <button type="submit" className={styles.submitButton}>Update Service</button>
            <p className={styles.formHint}>* Required fields. Make sure to review all information before saving.</p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditService;