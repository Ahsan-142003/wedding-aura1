import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPlus, FaImage, FaImages, FaTrash, FaCalendarAlt } from 'react-icons/fa';

import style from './AddServices.module.css';
import Sidebar from '../sidebar/Sidebar';

const daysOfWeek = [
  { id: 'mon', name: 'Monday' },
  { id: 'tue', name: 'Tuesday' },
  { id: 'wed', name: 'Wednesday' },
  { id: 'thu', name: 'Thursday' },
  { id: 'fri', name: 'Friday' },
  { id: 'sat', name: 'Saturday' },
  { id: 'sun', name: 'Sunday' }
];

const AddServices = ({ onServiceAdded = () => {} }) => {
    const [vendorCity, setVendorCity] = useState('');
    useEffect(() => {
      // Fetch vendor details from backend using vendor email from localStorage
      const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
      if (vendorInfo && vendorInfo.email) {
        axios.get(`http://localhost:5000/api/vendor/details/${vendorInfo.email}`)
          .then(res => {
            if (res.data && res.data.city) {
              setVendorCity(res.data.city);
              setNewService(prev => ({ ...prev, location: res.data.city }));
            }
          })
          .catch(() => {});
      }
    }, []);
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];

  const [newService, setNewService] = useState({
    name: '',
    price: '',
    duration: '60',
    description: '',
    location: '',
    category: '',
    image: null,
    imageName: '',
    gallery: [],
    galleryCount: 0,
    startDate: today,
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
  // Dynamic service categories
  const [serviceCategories, setServiceCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');

  useEffect(() => {
    const fetchServiceCategories = async () => {
      try {
        setCatLoading(true);
        setCatError('');
  const res = await axios.get('http://localhost:5000/api/category/categories/service');
  const sorted = (res.data || []).slice().sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  setServiceCategories(sorted);
      } catch (err) {
        console.error('Failed to load service categories', err);
        setCatError('Failed to load categories');
      } finally {
        setCatLoading(false);
      }
    };
    fetchServiceCategories();
  }, []);
  
  const removeGalleryImage = (index) => {
    // revoke the specific preview URL
    const url = galleryPreviewUrls[index];
    if (url) URL.revokeObjectURL(url);
    const updatedPreviews = galleryPreviewUrls.filter((_, i) => i !== index);
    const updatedFiles = Array.from(newService.gallery).filter((_, i) => i !== index);
    setGalleryPreviewUrls(updatedPreviews);
    setNewService(prev => ({ ...prev, gallery: updatedFiles, galleryCount: updatedFiles.length }));
  };
  
  const removeCoverImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImagePreviewUrl(null);
    setNewService(prev => ({ ...prev, image: null, imageName: '' }));
  };

  const clearGallery = () => {
    galleryPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    setGalleryPreviewUrls([]);
    setNewService(prev => ({ ...prev, gallery: [], galleryCount: 0 }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewService(prev => ({ ...prev, [name]: value }));
  };

  // Common days handlers
  const toggleCommonDay = (day) => {
    setNewService(prev => ({
      ...prev,
      commonDays: {
        ...prev.commonDays,
        [day]: !prev.commonDays[day]
      }
    }));
  };

  // Common slot handlers
  const handleCommonSlotChange = (index, value) => {
    const updatedSlots = [...newService.commonSlots];
    updatedSlots[index].time = value;
    setNewService(prev => ({ ...prev, commonSlots: updatedSlots }));
  };

  const addCommonSlot = () => {
    setNewService(prev => ({
      ...prev,
      commonSlots: [...prev.commonSlots, { time: '' }]
    }));
  };

  const removeCommonSlot = (index) => {
    const updatedSlots = newService.commonSlots.filter((_, i) => i !== index);
    setNewService(prev => ({ ...prev, commonSlots: updatedSlots }));
  };

  // Custom day slot handlers
  const handleDaySlotChange = (day, index, value) => {
    const updatedSlots = [...newService.customDaySlots[day]];
    updatedSlots[index].time = value;
    setNewService(prev => ({
      ...prev,
      customDaySlots: {
        ...prev.customDaySlots,
        [day]: updatedSlots
      }
    }));
  };

  const addDaySlot = (day) => {
    setNewService(prev => ({
      ...prev,
      customDaySlots: {
        ...prev.customDaySlots,
        [day]: [...prev.customDaySlots[day], { time: '' }]
      }
    }));
  };

  const removeDaySlot = (day, index) => {
    const updatedSlots = newService.customDaySlots[day].filter((_, i) => i !== index);
    setNewService(prev => ({
      ...prev,
      customDaySlots: {
        ...prev.customDaySlots,
        [day]: updatedSlots
      }
    }));
  };

  // Date handlers
  const handleDateChange = (field, value) => {
    setNewService(prev => ({ ...prev, [field]: value }));
  };

  // Image handlers
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      const newUrl = URL.createObjectURL(file);
      setNewService(prev => ({
        ...prev,
        image: file,
        imageName: file.name,
      }));
      setImagePreviewUrl(newUrl);
    }
  };

  const handleGalleryChange = (e) => {
    const files = e.target.files;
    if (files.length > 10) {
      alert("You can only upload up to 10 gallery images.");
      e.target.value = "";
      setNewService(prev => ({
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

    setNewService(prev => ({
      ...prev,
      gallery: Array.from(files),
      galleryCount: files.length,
    }));
    setGalleryPreviewUrls(newUrls);
  };

  const handleAddService = async (e) => {
  e.preventDefault();
  
  try {
    const formData = new FormData();
    // Add basic fields
    formData.append('name', newService.name);
    formData.append('category', newService.category);
    formData.append('price', newService.price);
    formData.append('duration', newService.duration);
    formData.append('description', newService.description);
    formData.append('location', newService.location);
    formData.append('startDate', newService.startDate);
    formData.append('endDate', newService.endDate);

  // Add vendorId from localStorage
  const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
  const vendorId = vendorInfo?._id;
  formData.append('vendorId', vendorId);

    // Add schedule data - ensure proper stringification
    formData.append('commonDays', JSON.stringify(newService.commonDays));

    // Process common slots to ensure proper format (remove maxBookings)
    const processedCommonSlots = newService.commonSlots.map(slot => ({
      time: slot.time || ''
    }));
    formData.append('commonSlots', JSON.stringify(processedCommonSlots));

    // Process custom day slots (remove maxBookings)
    const processedCustomSlots = {};
    Object.keys(newService.customDaySlots).forEach(day => {
      processedCustomSlots[day] = newService.customDaySlots[day].map(slot => ({
        time: slot.time || ''
      }));
    });
    formData.append('customDaySlots', JSON.stringify(processedCustomSlots));

    // Add images
    formData.append('image', newService.image);
    newService.gallery.forEach(file => formData.append('gallery', file));

    const response = await axios.post(
      'http://localhost:5000/api/services/add',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );

    alert("Service added successfully!");
    onServiceAdded(response.data);
    navigate('/parlor/services');
  } catch (error) {
    console.error("Error saving service:", error);
    alert("Failed to add service. Please check all fields and try again.");
  }
};

  return (
    <div className={style.container}>
      <div className={style.sidebarWrapper}>
        <Sidebar />
      </div>

      <div className={style.mainContent}>
        <div className={style.header}>
          <button onClick={() => navigate('/parlor/services')} className={style.backButton}>
            <FaArrowLeft className={style.backIcon} /> Back to My Services
          </button>
          <h1 className={style.heading}>
            <FaPlus className={style.headingIcon} /> Add New Service
          </h1>
        </div>

        <form className={style.editForm} onSubmit={handleAddService}>
          {/* Left Column - Basic Service Info */}
          <div className={style.formLeft}>
            {/* Service Name */}
            <div className={style.formGroup}>
              <label className={style.label}>
                Service Name*
              </label>
              <input 
                type="text" 
                className={style.input}
                name="name" 
                value={newService.name} 
                onChange={handleChange} 
                required 
                placeholder="e.g. Bridal Makeup Package"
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
                value={newService.category}
                onChange={handleChange}
                required
              >
                <option value="">Select a category</option>
                {catLoading && <option value="" disabled>Loading categories...</option>}
                {catError && <option value="" disabled>{catError}</option>}
                {!catLoading && !catError && serviceCategories.length === 0 && (
                  <option value="" disabled>No categories found</option>
                )}
                {serviceCategories.map(cat => (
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
                value={newService.price} 
                onChange={handleChange} 
                min="1" 
                required 
                placeholder="e.g. 2500"
              />
            </div>

            {/* Duration */}
            <div className={style.formGroup}>
              <label className={style.label}>
                Duration (minutes)*
              </label>
              <input 
                type="number" 
                className={style.input}
                name="duration" 
                value={newService.duration} 
                onChange={handleChange} 
                min="15" 
                step="15"
                required 
                placeholder="e.g. 60"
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
                value={newService.description} 
                onChange={handleChange} 
                required 
                placeholder="Describe the service in detail..."
              />
            </div>

            {/* Location */}
            {/* <div className={style.formGroup}>
              <label className={style.label}>
                Location*
              </label>
              <input
                type="text"
                className={style.input}
                name="location"
                value={vendorCity || newService.location}
                readOnly
                required
                placeholder="Vendor City"
              />
            </div> */}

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
                  name="image" 
                  accept="image/*" 
                  onChange={handleImageChange} 
                  required
                />
                Choose File
              </label>
              {newService.imageName && <p className={style.fileName}>Selected: {newService.imageName}</p>}
              {imagePreviewUrl && (
                <div className={style.imagePreview}>
                  <img src={imagePreviewUrl} alt="Cover Preview" />
                  <button
                    type="button"
                    className={style.removeImageBtn}
                    onClick={removeCoverImage}
                    title="Remove cover image"
                  >
                    <FaTrash />
                  </button>
                </div>
              )}
            </div>

            {/* Gallery Images */}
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
              {newService.galleryCount > 0 && (
                <p className={style.fileName}>{newService.galleryCount} image(s) selected</p>
              )}
              {newService.galleryCount > 0 && (
                <div className={style.galleryPreview}>
                  {Array.from(newService.gallery).map((file, index) => (
                    <div key={index} className={style.galleryImage}>
                      <img src={galleryPreviewUrls[index]} alt={`gallery-${index}`} />
                      <button
                        type="button"
                        className={style.galleryDeleteBtn}
                        onClick={() => removeGalleryImage(index)}
                        title="Delete image"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  ))}
                  <div className={style.galleryActionsRow}>
                    <button
                      type="button"
                      className={style.clearGalleryBtn}
                      onClick={clearGallery}
                    >
                      <FaTrash /> Remove All
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Scheduling */}
          <div className={style.formRight}>
            {/* Date Range Inputs */}
            <div className={style.formGroup}>
              <label className={style.label}>
                <FaCalendarAlt className={style.labelIcon} />
                Date Range*
              </label>
              <div className={style.dateRangeInputs}>
                <div className={style.formGroup}>
                  <label className={style.subLabel}>Start Date*</label>
                  <input
                    type="date"
                    className={style.input}
                    min={today}
                    value={newService.startDate}
                    onChange={(e) => handleDateChange('startDate', e.target.value)}
                    required
                  />
                </div>
                
                <div className={style.formGroup}>
                  <label className={style.subLabel}>End Date*</label>
                  <input
                    type="date"
                    className={style.input}
                    min={newService.startDate}
                    value={newService.endDate}
                    onChange={(e) => handleDateChange('endDate', e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Common Slots Section */}
            <div className={style.commonSlotsSection}>
              <h4>Common Time Slots</h4>
              <div className={style.commonDaysSelection}>
                <label>Apply to these days:</label>
                <div className={style.daysCheckboxGroup}>
                  {daysOfWeek.map(day => (
                    <label key={day.id} className={style.dayCheckbox}>
                      <input
                        type="checkbox"
                        checked={newService.commonDays[day.id]}
                        onChange={() => toggleCommonDay(day.id)}
                      />
                      <span>{day.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              
              {newService.commonSlots.map((slot, index) => (
                <div key={`common-${index}`} className={style.slotRow}>
                  <div className={style.slotInputGroup}>
                    <input
                      type="text"
                      className={style.slotInput}
                      placeholder="e.g. 9:00 AM - 5:00 PM"
                      value={slot.time}
                      onChange={(e) => handleCommonSlotChange(index, e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type="button"
                    className={style.removeSlotBtn}
                    onClick={() => removeCommonSlot(index)}
                  >
                    <FaTrash />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addCommonSlot}
                className={style.addSlotBtn}
              >
                <FaPlus /> Add Common Time Slot
              </button>
            </div>

            {/* Custom Day Slots Section */}
            <div className={style.customSlotsSection}>
              <h4>Custom Time Slots for Specific Days</h4>
              <p>These will override common slots for the specified days</p>
              
              {daysOfWeek.map(day => (
                <div key={day.id} className={style.daySlotSection}>
                  <h5>{day.name}</h5>
                  
                  {newService.customDaySlots[day.id].length > 0 ? (
                    newService.customDaySlots[day.id].map((slot, index) => (
                      <div key={index} className={style.slotRow}>
                        <div className={style.slotInputGroup}>
                          <input
                            type="text"
                            className={style.slotInput}
                            placeholder="e.g. 10:00 AM - 2:00 PM"
                            value={slot.time}
                            onChange={(e) => handleDaySlotChange(day.id, index, e.target.value)}
                            required
                          />
                        </div>
                        <button
                          type="button"
                          className={style.removeSlotBtn}
                          onClick={() => removeDaySlot(day.id, index)}
                        >
                          <FaTrash />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className={style.noSlotsMessage}>
                      <p>No custom slots - using common slots for this day</p>
                    </div>
                  )}
                  
                  <button
                    type="button"
                    onClick={() => addDaySlot(day.id)}
                    className={style.addCustomSlotBtn}
                  >
                    <FaPlus /> Add Custom Slot for {day.name}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className={style.formFooter}>
            <button type="submit" className={style.submitButton}>
              Save Service
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddServices;