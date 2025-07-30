import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPlus, FaImage, FaImages, FaClock, FaTrash, FaCalendarAlt, FaCheck } from 'react-icons/fa';

import style from './AddServices.module.css';
import Sidebar from '../sidebar/Sidebar';

const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const AddServices = ({ onServiceAdded = () => {} }) => {
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];

  const [newService, setNewService] = useState({
    name: '',
    price: '',
    duration: '',
    description: '',
    location: '',
    category: '',
    image: null,
    imageName: '',
    gallery: [],
    galleryCount: 0,
    scheduleType: 'weekly',
    weeklySchedule: daysOfWeek.reduce((acc, day) => ({
      ...acc,
      [day]: {
        available: day !== 'saturday' && day !== 'sunday', // Default weekdays available
        slots: [{ time: '9:00 AM - 5:00 PM', maxBookings: null }] // Default slot
      }
    }), {}),
    dateRange: {
      startDate: today,
      endDate: '',
      selectedDays: daysOfWeek.reduce((acc, day) => ({
        ...acc,
        [day]: day !== 'saturday' && day !== 'sunday'
      }), {}),
      slots: [{ time: '9:00 AM - 5:00 PM', maxBookings: null }]
    }
  });

  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);

  // Common handlers
  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewService(prev => ({ ...prev, [name]: value }));
  };

  const handleScheduleTypeChange = (type) => {
    setNewService(prev => ({ ...prev, scheduleType: type }));
  };

  // Weekly Schedule Handlers
  const toggleDayAvailability = (day) => {
    setNewService(prev => ({
      ...prev,
      weeklySchedule: {
        ...prev.weeklySchedule,
        [day]: {
          ...prev.weeklySchedule[day],
          available: !prev.weeklySchedule[day].available
        }
      }
    }));
  };

  const handleWeeklySlotChange = (day, index, field, value) => {
    const updatedSlots = [...newService.weeklySchedule[day].slots];
    updatedSlots[index][field] = value === '' ? null : value;
    
    setNewService(prev => ({
      ...prev,
      weeklySchedule: {
        ...prev.weeklySchedule,
        [day]: {
          ...prev.weeklySchedule[day],
          slots: updatedSlots
        }
      }
    }));
  };

  const addWeeklySlot = (day) => {
    setNewService(prev => ({
      ...prev,
      weeklySchedule: {
        ...prev.weeklySchedule,
        [day]: {
          ...prev.weeklySchedule[day],
          slots: [...prev.weeklySchedule[day].slots, { time: '', maxBookings: null }]
        }
      }
    }));
  };

  const removeWeeklySlot = (day, index) => {
    const updatedSlots = newService.weeklySchedule[day].slots.filter((_, i) => i !== index);
    
    setNewService(prev => ({
      ...prev,
      weeklySchedule: {
        ...prev.weeklySchedule,
        [day]: {
          ...prev.weeklySchedule[day],
          slots: updatedSlots
        }
      }
    }));
  };

  // Date Range Handlers
  const handleDateRangeChange = (field, value) => {
    setNewService(prev => ({
      ...prev,
      dateRange: {
        ...prev.dateRange,
        [field]: value
      }
    }));
  };

  const toggleDateRangeDay = (day) => {
    setNewService(prev => ({
      ...prev,
      dateRange: {
        ...prev.dateRange,
        selectedDays: {
          ...prev.dateRange.selectedDays,
          [day]: !prev.dateRange.selectedDays[day]
        }
      }
    }));
  };

  const handleDateRangeSlotChange = (index, field, value) => {
    const updatedSlots = [...newService.dateRange.slots];
    updatedSlots[index][field] = value === '' ? null : value;
    
    setNewService(prev => ({
      ...prev,
      dateRange: {
        ...prev.dateRange,
        slots: updatedSlots
      }
    }));
  };

  const addDateRangeSlot = () => {
    setNewService(prev => ({
      ...prev,
      dateRange: {
        ...prev.dateRange,
        slots: [...prev.dateRange.slots, { time: '', maxBookings: null }]
      }
    }));
  };

  const removeDateRangeSlot = (index) => {
    const updatedSlots = newService.dateRange.slots.filter((_, i) => i !== index);
    
    setNewService(prev => ({
      ...prev,
      dateRange: {
        ...prev.dateRange,
        slots: updatedSlots
      }
    }));
  };

  // Image Handlers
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
    // Validation and submission logic would go here
    // Similar to previous implementation
  };

  return (
    <div className={style.container}>
      <div className={style.sidebarWrapper}>
        <Sidebar />
      </div>

      <div className={style.mainContent}>
        <div className={style.header}>
          <button onClick={() => navigate('/services')} className={style.backButton}>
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
                <span>Service Name</span>
              </label>
              <input 
                type="text" 
                className={style.input}
                name="name" 
                value={newService.name} 
                onChange={handleChange} 
                required 
              />
            </div>

            {/* Category */}
            <div className={style.formGroup}>
              <label className={style.label}>
                <span>Category</span>
              </label>
              <select 
                className={style.select}
                name="category" 
                value={newService.category} 
                onChange={handleChange} 
                required
              >
                <option value="">-- Select a Category --</option>
                <option value="Manicure">Manicure</option>
                <option value="Pedicure">Pedicure</option>
                <option value="Bridal Makeup">Bridal Makeup</option>
                <option value="Groom Makeup">Groom Makeup</option>
                <option value="Henna">Henna</option>
                <option value="Skin Treatment">Skin Treatment</option>
                <option value="Hair Treatment">Hair Treatment</option>
                <option value="Nail Art">Nail Art</option>
                <option value="Facial">Facial</option>
              </select>
            </div>

            {/* Price */}
            <div className={style.formGroup}>
              <label className={style.label}>
                <span>Price (Rs)</span>
              </label>
              <input 
                type="number" 
                className={style.input}
                name="price" 
                value={newService.price} 
                onChange={handleChange} 
                min="1" 
                required 
              />
            </div>

            {/* Duration */}
            <div className={style.formGroup}>
              <label className={style.label}>
                <span>Duration (minutes)</span>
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
              />
            </div>

            {/* Description */}
            <div className={style.formGroup}>
              <label className={style.label}>
                <span>Description</span>
              </label>
              <textarea 
                className={style.textarea}
                name="description" 
                value={newService.description} 
                onChange={handleChange} 
                required 
              />
            </div>
          </div>

          {/* Right Column - Images and Scheduling */}
          <div className={style.formRight}>
            {/* Location */}
            <div className={style.formGroup}>
              <label className={style.label}>
                <span>Location</span>
              </label>
              <input 
                type="text" 
                className={style.input}
                name="location" 
                value={newService.location} 
                onChange={handleChange} 
                required 
              />
            </div>

            {/* Cover Image */}
            <div className={style.formGroup}>
              <label className={style.label}>
                <FaImage className={style.labelIcon} />
                <span>Cover Image</span>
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
                </div>
              )}
            </div>

            {/* Gallery Images */}
            <div className={style.formGroup}>
              <label className={style.label}>
                <FaImages className={style.labelIcon} />
                <span>Gallery Images (max 10)</span>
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
                      <img src={URL.createObjectURL(file)} alt={`gallery-${index}`} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Schedule Type Selection */}
            <div className={style.formGroup}>
              <label className={style.label}>
                <FaCalendarAlt className={style.labelIcon} />
                <span>Schedule Type</span>
              </label>
              <div className={style.scheduleTypeToggle}>
                <button
                  type="button"
                  className={`${style.scheduleTypeBtn} ${newService.scheduleType === 'weekly' ? style.active : ''}`}
                  onClick={() => handleScheduleTypeChange('weekly')}
                >
                  Weekly Schedule
                </button>
                <button
                  type="button"
                  className={`${style.scheduleTypeBtn} ${newService.scheduleType === 'dateRange' ? style.active : ''}`}
                  onClick={() => handleScheduleTypeChange('dateRange')}
                >
                  Date Range
                </button>
              </div>
            </div>

            {/* Weekly Schedule Section */}
            {newService.scheduleType === 'weekly' && (
              <div className={`${style.formGroup} ${style.scheduleSection}`}>
                <label className={style.sectionLabel}>
                  <FaClock className={style.labelIcon} />
                  <span>Weekly Availability</span>
                </label>
                
                <div className={style.daysGrid}>
                  {daysOfWeek.map(day => (
                    <div key={day} className={style.dayCard}>
                      <div 
                        className={`${style.dayHeader} ${newService.weeklySchedule[day].available ? style.activeDay : ''}`}
                        onClick={() => toggleDayAvailability(day)}
                      >
                        <span>{day.charAt(0).toUpperCase() + day.slice(1)}</span>
                        {newService.weeklySchedule[day].available && (
                          <FaCheck className={style.checkIcon} />
                        )}
                      </div>
                      
                      {newService.weeklySchedule[day].available && (
                        <div className={style.daySlots}>
                          {newService.weeklySchedule[day].slots.map((slot, index) => (
                            <div key={index} className={style.slotRow}>
                              <input
                                type="text"
                                className={style.slotInput}
                                placeholder="e.g. 9:00 AM - 5:00 PM"
                                value={slot.time}
                                onChange={(e) => handleWeeklySlotChange(day, index, 'time', e.target.value)}
                                required
                              />
                              <input
                                type="number"
                                className={style.slotInput}
                                placeholder="Max bookings (optional)"
                                value={slot.maxBookings || ''}
                                min="1"
                                onChange={(e) => handleWeeklySlotChange(day, index, 'maxBookings', e.target.value)}
                              />
                              <button
                                type="button"
                                className={style.removeSlotBtn}
                                onClick={() => removeWeeklySlot(day, index)}
                                aria-label="Remove slot"
                              >
                                <FaTrash />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => addWeeklySlot(day)}
                            className={style.addSlotBtn}
                          >
                            <FaPlus /> Add Time Slot
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Date Range Schedule Section */}
            {newService.scheduleType === 'dateRange' && (
              <div className={`${style.formGroup} ${style.scheduleSection}`}>
                <label className={style.sectionLabel}>
                  <FaClock className={style.labelIcon} />
                  <span>Date Range Availability</span>
                </label>
                
                <div className={style.dateRangeInputs}>
                  <div className={style.formGroup}>
                    <label className={style.label}>
                      <span>Start Date</span>
                    </label>
                    <input
                      type="date"
                      className={style.input}
                      min={today}
                      value={newService.dateRange.startDate}
                      onChange={(e) => handleDateRangeChange('startDate', e.target.value)}
                      required
                    />
                  </div>
                  
                  <div className={style.formGroup}>
                    <label className={style.label}>
                      <span>End Date</span>
                    </label>
                    <input
                      type="date"
                      className={style.input}
                      min={newService.dateRange.startDate || today}
                      value={newService.dateRange.endDate}
                      onChange={(e) => handleDateRangeChange('endDate', e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className={style.daysSelection}>
                  <label className={style.label}>
                    <span>Available Days</span>
                  </label>
                  <div className={style.daysGrid}>
                    {daysOfWeek.map(day => (
                      <div 
                        key={day}
                        className={`${style.dayPill} ${newService.dateRange.selectedDays[day] ? style.activeDay : ''}`}
                        onClick={() => toggleDateRangeDay(day)}
                      >
                        {day.substring(0, 3)}
                        {newService.dateRange.selectedDays[day] && (
                          <FaCheck className={style.checkIcon} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className={style.slotsContainer}>
                  <label className={style.label}>
                    <span>Time Slots</span>
                  </label>
                  {newService.dateRange.slots.map((slot, index) => (
                    <div key={index} className={style.slotRow}>
                      <input
                        type="text"
                        className={style.slotInput}
                        placeholder="e.g. 9:00 AM - 5:00 PM"
                        value={slot.time}
                        onChange={(e) => handleDateRangeSlotChange(index, 'time', e.target.value)}
                        required
                      />
                      <input
                        type="number"
                        className={style.slotInput}
                        placeholder="Max bookings (optional)"
                        value={slot.maxBookings || ''}
                        min="1"
                        onChange={(e) => handleDateRangeSlotChange(index, 'maxBookings', e.target.value)}
                      />
                      <button
                        type="button"
                        className={style.removeSlotBtn}
                        onClick={() => removeDateRangeSlot(index)}
                        aria-label="Remove slot"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addDateRangeSlot}
                    className={style.addSlotBtn}
                  >
                    <FaPlus /> Add Time Slot
                  </button>
                </div>
              </div>
            )}
          </div>

          <button type="submit" className={style.submitButton}>Add Service</button>
        </form>

        <div className={style.decorativeBg}>
          <div className={style.deco1}>✨</div>
          <div className={style.deco2}>💅</div>
          <div className={style.deco3}>💄</div>
        </div>
      </div>
    </div>
  );
};

export default AddServices;

