import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiArrowLeft, FiUpload, FiPlus, FiTrash2, FiClock, FiMapPin, FiDollarSign, FiEdit } from 'react-icons/fi';
import { GiFlowerPot } from 'react-icons/gi';
import Sidebar from '../sidebar/Sidebar';
import { useNavigate, useParams } from 'react-router-dom';
import styles from './EditService.module.css';

const daysOfWeek = [
  { id: 'monday', name: 'Monday' },
  { id: 'tuesday', name: 'Tuesday' },
  { id: 'wednesday', name: 'Wednesday' },
  { id: 'thursday', name: 'Thursday' },
  { id: 'friday', name: 'Friday' },
  { id: 'saturday', name: 'Saturday' },
  { id: 'sunday', name: 'Sunday' }
];

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const EditService = () => {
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
    scheduleType: 'weekly',
    weeklySchedule: {
      days: daysOfWeek.map(day => ({
        day: day.id,
        available: day.id !== 'saturday' && day.id !== 'sunday',
        slots: []
      })),
      commonSlots: [{ time: '9:00 AM - 5:00 PM', maxBookings: '' }]
    },
    dateRange: {
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      days: daysOfWeek.map(day => ({
        day: day.id,
        available: day.id !== 'saturday' && day.id !== 'sunday',
        slots: []
      })),
      commonSlots: [{ time: '9:00 AM - 5:00 PM', maxBookings: '' }]
    }
  });

  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);

  const categories = [
    'Henna', 'Hair Treatment', 'Facial', 'Bridal Makeup',
    'Groom Makeup', 'Pedicure', 'Manicure', 'Skin Treatment', 'Nail Art'
  ];

  useEffect(() => {
    const fetchService = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/services/${serviceId}`);
        const data = res.data;
        setService(data);

        // Transform the data to match our form structure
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
          scheduleType: data.scheduleType || 'weekly',
          weeklySchedule: data.weeklySchedule || {
            days: daysOfWeek.map(day => ({
              day: day.id,
              available: day.id !== 'saturday' && day.id !== 'sunday',
              slots: []
            })),
            commonSlots: [{ time: '9:00 AM - 5:00 PM', maxBookings: '' }]
          },
          dateRange: data.dateRange || {
            startDate: new Date().toISOString().split('T')[0],
            endDate: '',
            days: daysOfWeek.map(day => ({
              day: day.id,
              available: day.id !== 'saturday' && day.id !== 'sunday',
              slots: []
            })),
            commonSlots: [{ time: '9:00 AM - 5:00 PM', maxBookings: '' }]
          }
        };

        setFormData(transformedData);
        setImagePreviewUrl(data.image ? getImageUrl(data.image) : null);
        setGalleryPreviewUrls(data.gallery ? data.gallery.map(img => getImageUrl(img)) : []);
      } catch (err) {
        setError('Failed to load service data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchService();
  }, [serviceId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleScheduleTypeChange = (type) => {
    setFormData(prev => ({ ...prev, scheduleType: type }));
  };

  // Weekly Schedule Handlers
  const toggleDayAvailability = (dayId) => {
    setFormData(prev => ({
      ...prev,
      weeklySchedule: {
        ...prev.weeklySchedule,
        days: prev.weeklySchedule.days.map(day => 
          day.day === dayId ? { ...day, available: !day.available } : day
        )
      }
    }));
  };

  const handleCommonSlotChange = (index, field, value, isWeekly) => {
    const scheduleKey = isWeekly ? 'weeklySchedule' : 'dateRange';
    const updatedSlots = [...formData[scheduleKey].commonSlots];
    updatedSlots[index][field] = value === '' ? null : value;
    
    setFormData(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        commonSlots: updatedSlots
      }
    }));
  };

  const addCommonSlot = (isWeekly) => {
    const scheduleKey = isWeekly ? 'weeklySchedule' : 'dateRange';
    setFormData(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        commonSlots: [...prev[scheduleKey].commonSlots, { time: '', maxBookings: '' }]
      }
    }));
  };

  const removeCommonSlot = (index, isWeekly) => {
    const scheduleKey = isWeekly ? 'weeklySchedule' : 'dateRange';
    const updatedSlots = formData[scheduleKey].commonSlots.filter((_, i) => i !== index);
    
    setFormData(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        commonSlots: updatedSlots
      }
    }));
  };

  const handleDaySlotChange = (dayId, index, field, value, isWeekly) => {
    const scheduleKey = isWeekly ? 'weeklySchedule' : 'dateRange';
    const updatedDays = formData[scheduleKey].days.map(day => {
      if (day.day === dayId) {
        const updatedSlots = [...day.slots];
        updatedSlots[index][field] = value === '' ? null : value;
        return { ...day, slots: updatedSlots };
      }
      return day;
    });
    
    setFormData(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        days: updatedDays
      }
    }));
  };

  const addDaySlot = (dayId, isWeekly) => {
    const scheduleKey = isWeekly ? 'weeklySchedule' : 'dateRange';
    const updatedDays = formData[scheduleKey].days.map(day => {
      if (day.day === dayId) {
        return { ...day, slots: [...day.slots, { time: '', maxBookings: '' }] };
      }
      return day;
    });
    
    setFormData(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        days: updatedDays
      }
    }));
  };

  const removeDaySlot = (dayId, index, isWeekly) => {
    const scheduleKey = isWeekly ? 'weeklySchedule' : 'dateRange';
    const updatedDays = formData[scheduleKey].days.map(day => {
      if (day.day === dayId) {
        const updatedSlots = day.slots.filter((_, i) => i !== index);
        return { ...day, slots: updatedSlots };
      }
      return day;
    });
    
    setFormData(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        days: updatedDays
      }
    }));
  };

  // Date Range Handlers
  const handleDateRangeChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      dateRange: {
        ...prev.dateRange,
        [field]: value
      }
    }));
  };

  const toggleDateRangeDay = (dayId) => {
    setFormData(prev => ({
      ...prev,
      dateRange: {
        ...prev.dateRange,
        days: prev.dateRange.days.map(day => 
          day.day === dayId ? { ...day, available: !day.available } : day
        )
      }
    }));
  };

  // Image Handlers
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
  };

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
      formDataToSend.append('scheduleType', formData.scheduleType);
      
      // Append schedule data
      if (formData.scheduleType === 'weekly') {
        formDataToSend.append('weeklySchedule[days]', JSON.stringify(formData.weeklySchedule.days));
        formDataToSend.append('weeklySchedule[commonSlots]', JSON.stringify(formData.weeklySchedule.commonSlots));
      } else {
        formDataToSend.append('dateRange[startDate]', formData.dateRange.startDate);
        formDataToSend.append('dateRange[endDate]', formData.dateRange.endDate);
        formDataToSend.append('dateRange[days]', JSON.stringify(formData.dateRange.days));
        formDataToSend.append('dateRange[commonSlots]', JSON.stringify(formData.dateRange.commonSlots));
      }
      
      // Append images
      if (formData.image) {
        formDataToSend.append('image', formData.image);
      }
      formData.gallery.forEach(file => formDataToSend.append('gallery', file));

      await axios.put(
        `http://localhost:5000/api/services/${serviceId}`,
        formDataToSend,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      alert("Service updated successfully!");
      navigate('/services');
    } catch (error) {
      console.error("Error updating service:", error);
      alert("Failed to update service. Please check all fields and try again.");
    }
  };

  if (loading) return <div className={styles.loading}>Loading service data...</div>;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!service) return <div className={styles.error}>Service not found</div>;

  return (
    <div className={styles.container}>
      <div className={styles.sidebarWrapper}>
        <Sidebar />
      </div>

      <div className={styles.mainContent}>
        <div className={styles.header}>
          <button onClick={() => navigate('/services')} className={styles.backButton}>
            <FiArrowLeft className={styles.backIcon} /> Back to My Services
          </button>
          <h2 className={styles.heading}>
            <FiEdit className={styles.headingIcon} /> Edit Service
          </h2>
        </div>

        <form className={styles.editForm} onSubmit={handleSubmit}>
          {/* Left Column - Basic Service Info */}
          <div className={styles.formLeft}>
            {/* Service Name */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Service Name*
              </label>
              <input 
                type="text" 
                className={styles.input}
                name="name" 
                value={formData.name} 
                onChange={handleChange} 
                required 
                placeholder="e.g. Bridal Makeup Package"
              />
            </div>

            {/* Category */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Category*
              </label>
              <select 
                className={styles.select}
                name="category" 
                value={formData.category} 
                onChange={handleChange} 
                required
              >
                <option value="">Select a category</option>
                {categories.map((cat, i) => (
                  <option key={i} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Price */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FiDollarSign className={styles.labelIcon} />
                Price (Rs)*
              </label>
              <input 
                type="number" 
                className={styles.input}
                name="price" 
                value={formData.price} 
                onChange={handleChange} 
                min="1" 
                required 
                placeholder="e.g. 2500"
              />
            </div>

            {/* Duration */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FiClock className={styles.labelIcon} />
                Duration (minutes)*
              </label>
              <input 
                type="number" 
                className={styles.input}
                name="duration" 
                value={formData.duration} 
                onChange={handleChange} 
                min="15" 
                step="15"
                required 
                placeholder="e.g. 60"
              />
            </div>

            {/* Description */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Description*
              </label>
              <textarea 
                className={styles.textarea}
                name="description" 
                value={formData.description} 
                onChange={handleChange} 
                required 
                placeholder="Describe the service in detail..."
              />
            </div>

            {/* Location */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FiMapPin className={styles.labelIcon} />
                Location*
              </label>
              <input 
                type="text" 
                className={styles.input}
                name="location" 
                value={formData.location} 
                onChange={handleChange} 
                required 
                placeholder="e.g. Main Branch, Gulshan"
              />
            </div>

            {/* Cover Image */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FiUpload className={styles.labelIcon} />
                Cover Image*
              </label>
              <label className={styles.uploadLabel}>
                <input 
                  type="file" 
                  className={styles.fileInput}
                  name="image" 
                  accept="image/*" 
                  onChange={handleImageChange} 
                />
                Choose File
              </label>
              {formData.imageName && <p className={styles.fileName}>Selected: {formData.imageName}</p>}
              {(imagePreviewUrl || service.image) && (
                <div className={styles.imagePreview}>
                  <img src={imagePreviewUrl || getImageUrl(service.image)} alt="Cover Preview" />
                </div>
              )}
            </div>

            {/* Gallery Images */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FiUpload className={styles.labelIcon} />
                Gallery Images (max 10)
              </label>
              <label className={styles.uploadLabel}>
                <input 
                  type="file" 
                  className={styles.fileInput}
                  name="gallery" 
                  multiple 
                  accept="image/*" 
                  onChange={handleGalleryChange} 
                />
                Choose Files
              </label>
              {formData.galleryCount > 0 && (
                <p className={styles.fileName}>{formData.galleryCount} image(s) selected</p>
              )}
              {(formData.galleryCount > 0 || service.gallery?.length > 0) && (
                <div className={styles.galleryPreview}>
                  {formData.galleryCount > 0 ? (
                    galleryPreviewUrls.map((url, index) => (
                      <div key={index} className={styles.galleryImage}>
                        <img src={url} alt={`gallery-${index}`} />
                      </div>
                    ))
                  ) : (
                    service.gallery.map((img, index) => (
                      <div key={index} className={styles.galleryImage}>
                        <img src={getImageUrl(img)} alt={`gallery-${index}`} />
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Scheduling */}
          <div className={styles.formRight}>
            {/* Schedule Type Selection */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FiClock className={styles.labelIcon} />
                Schedule Type*
              </label>
              <div className={styles.scheduleTypeToggle}>
                <button
                  type="button"
                  className={`${styles.scheduleTypeBtn} ${formData.scheduleType === 'weekly' ? styles.active : ''}`}
                  onClick={() => handleScheduleTypeChange('weekly')}
                >
                  Weekly Schedule
                </button>
                <button
                  type="button"
                  className={`${styles.scheduleTypeBtn} ${formData.scheduleType === 'dateRange' ? styles.active : ''}`}
                  onClick={() => handleScheduleTypeChange('dateRange')}
                >
                  Specific Dates
                </button>
              </div>
            </div>

            {/* Weekly Schedule Section */}
            {formData.scheduleType === 'weekly' && (
              <div className={styles.scheduleSection}>
                <div className={styles.scheduleHeader}>
                  <h3>Weekly Availability</h3>
                  <p>Set your regular weekly schedule for this service</p>
                </div>

                {/* Common Slots */}
                <div className={styles.commonSlotsSection}>
                  <h4>Common Time Slots (applies to all selected days)</h4>
                  {formData.weeklySchedule.commonSlots.map((slot, index) => (
                    <div key={`common-${index}`} className={styles.slotRow}>
                      <div className={styles.slotInputGroup}>
                        <input
                          type="text"
                          className={styles.slotInput}
                          placeholder="e.g. 9:00 AM - 5:00 PM"
                          value={slot.time}
                          onChange={(e) => handleCommonSlotChange(index, 'time', e.target.value, true)}
                          required
                        />
                      </div>
                      <div className={styles.slotInputGroup}>
                        <input
                          type="number"
                          className={styles.slotInput}
                          placeholder="Max bookings (leave empty for unlimited)"
                          value={slot.maxBookings || ''}
                          min="1"
                          onChange={(e) => handleCommonSlotChange(index, 'maxBookings', e.target.value, true)}
                        />
                      </div>
                      <button
                        type="button"
                        className={styles.removeSlotBtn}
                        onClick={() => removeCommonSlot(index, true)}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addCommonSlot(true)}
                    className={styles.addSlotBtn}
                  >
                    <FiPlus /> Add Common Time Slot
                  </button>
                </div>

                {/* Day-specific slots */}
                <div className={styles.daysSection}>
                  <h4>Customize Time Slots for Specific Days</h4>
                  <p>Override common slots for particular days if needed</p>
                  
                  {daysOfWeek.map(day => {
                    const dayData = formData.weeklySchedule.days.find(d => d.day === day.id);
                    return (
                      <div key={day.id} className={`${styles.dayCard} ${day.id === 'monday' ? styles.singleLineDay : ''}`}>
                        <div className={styles.dayHeader}>
                          <label className={styles.dayCheckbox}>
                            <input
                              type="checkbox"
                              checked={dayData?.available || false}
                              onChange={() => toggleDayAvailability(day.id)}
                            />
                            <span>{day.name}</span>
                          </label>
                        </div>
                        
                        {dayData?.available && (
                          <div className={styles.daySlots}>
                            {dayData.slots.length > 0 ? (
                              dayData.slots.map((slot, index) => (
                                <div key={index} className={styles.slotRow}>
                                  <div className={styles.slotInputGroup}>
                                    <input
                                      type="text"
                                      className={styles.slotInput}
                                      placeholder="e.g. 10:00 AM - 2:00 PM"
                                      value={slot.time}
                                      onChange={(e) => handleDaySlotChange(day.id, index, 'time', e.target.value, true)}
                                      required
                                    />
                                  </div>
                                  <div className={styles.slotInputGroup}>
                                    <input
                                      type="number"
                                      className={styles.slotInput}
                                      placeholder="Max bookings"
                                      value={slot.maxBookings || ''}
                                      min="1"
                                      onChange={(e) => handleDaySlotChange(day.id, index, 'maxBookings', e.target.value, true)}
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    className={styles.removeSlotBtn}
                                    onClick={() => removeDaySlot(day.id, index, true)}
                                  >
                                    <FiTrash2 />
                                  </button>
                                </div>
                              ))
                            ) : (
                              <div className={styles.noSlotsMessage}>
                                <p>Using common time slots for {day.name}</p>
                                <button
                                  type="button"
                                  onClick={() => addDaySlot(day.id, true)}
                                  className={styles.addCustomSlotBtn}
                                >
                                  <FiPlus /> Add Custom Time Slot
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Date Range Schedule Section */}
            {formData.scheduleType === 'dateRange' && (
              <div className={styles.scheduleSection}>
                <div className={styles.scheduleHeader}>
                  <h3>Specific Date Range Availability</h3>
                  <p>Set availability for a specific period</p>
                </div>

                {/* Date Range Inputs */}
                <div className={styles.dateRangeInputs}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>
                      Start Date*
                    </label>
                    <input
                      type="date"
                      className={styles.input}
                      min={formData.dateRange.startDate}
                      value={formData.dateRange.startDate}
                      onChange={(e) => handleDateRangeChange('startDate', e.target.value)}
                      required
                    />
                  </div>
                  
                  <div className={styles.formGroup}>
                    <label className={styles.label}>
                      End Date*
                    </label>
                    <input
                      type="date"
                      className={styles.input}
                      min={formData.dateRange.startDate}
                      value={formData.dateRange.endDate}
                      onChange={(e) => handleDateRangeChange('endDate', e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Common Slots */}
                <div className={styles.commonSlotsSection}>
                  <h4>Common Time Slots (applies to all selected days)</h4>
                  {formData.dateRange.commonSlots.map((slot, index) => (
                    <div key={`common-${index}`} className={styles.slotRow}>
                      <div className={styles.slotInputGroup}>
                        <input
                          type="text"
                          className={styles.slotInput}
                          placeholder="e.g. 9:00 AM - 5:00 PM"
                          value={slot.time}
                          onChange={(e) => handleCommonSlotChange(index, 'time', e.target.value, false)}
                          required
                        />
                      </div>
                      <div className={styles.slotInputGroup}>
                        <input
                          type="number"
                          className={styles.slotInput}
                          placeholder="Max bookings (leave empty for unlimited)"
                          value={slot.maxBookings || ''}
                          min="1"
                          onChange={(e) => handleCommonSlotChange(index, 'maxBookings', e.target.value, false)}
                        />
                      </div>
                      <button
                        type="button"
                        className={styles.removeSlotBtn}
                        onClick={() => removeCommonSlot(index, false)}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addCommonSlot(false)}
                    className={styles.addSlotBtn}
                  >
                    <FiPlus /> Add Common Time Slot
                  </button>
                </div>

                {/* Day-specific slots */}
                <div className={styles.daysSection}>
                  <h4>Customize Time Slots for Specific Days</h4>
                  <p>Override common slots for particular days if needed</p>
                  
                  <div className={styles.daysGrid}>
                    {daysOfWeek.map(day => {
                      const dayData = formData.dateRange.days.find(d => d.day === day.id);
                      return (
                        <div key={day.id} className={`${styles.dayCard} ${day.id === 'monday' ? styles.singleLineDay : ''}`}>
                          <div className={styles.dayHeader}>
                            <label className={styles.dayCheckbox}>
                              <input
                                type="checkbox"
                                checked={dayData?.available || false}
                                onChange={() => toggleDateRangeDay(day.id)}
                              />
                              <span>{day.name}</span>
                            </label>
                          </div>
                          
                          {dayData?.available && (
                            <div className={styles.daySlots}>
                              {dayData.slots.length > 0 ? (
                                dayData.slots.map((slot, index) => (
                                  <div key={index} className={styles.slotRow}>
                                    <div className={styles.slotInputGroup}>
                                      <input
                                        type="text"
                                        className={styles.slotInput}
                                        placeholder="e.g. 10:00 AM - 2:00 PM"
                                        value={slot.time}
                                        onChange={(e) => handleDaySlotChange(day.id, index, 'time', e.target.value, false)}
                                        required
                                      />
                                    </div>
                                    <div className={styles.slotInputGroup}>
                                      <input
                                        type="number"
                                        className={styles.slotInput}
                                        placeholder="Max bookings"
                                        value={slot.maxBookings || ''}
                                        min="1"
                                        onChange={(e) => handleDaySlotChange(day.id, index, 'maxBookings', e.target.value, false)}
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      className={styles.removeSlotBtn}
                                      onClick={() => removeDaySlot(day.id, index, false)}
                                    >
                                      <FiTrash2 />
                                    </button>
                                  </div>
                                ))
                              ) : (
                                <div className={styles.noSlotsMessage}>
                                  <p>Using common time slots for {day.name}</p>
                                  <button
                                    type="button"
                                    onClick={() => addDaySlot(day.id, false)}
                                    className={styles.addCustomSlotBtn}
                                  >
                                    <FiPlus /> Add Custom Time Slot
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className={styles.formFooter}>
            <button type="submit" className={styles.submitButton}>
              Update Service
            </button>
            <p className={styles.formHint}>
              * Required fields. Make sure to review all information before saving.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditService;