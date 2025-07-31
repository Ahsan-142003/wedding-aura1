import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPlus, FaImage, FaImages, FaClock, FaTrash, FaCalendarAlt, FaCheck } from 'react-icons/fa';

import style from './AddServices.module.css';
import Sidebar from '../sidebar/Sidebar';

const daysOfWeek = [
  { id: 'monday', name: 'Monday' },
  { id: 'tuesday', name: 'Tuesday' },
  { id: 'wednesday', name: 'Wednesday' },
  { id: 'thursday', name: 'Thursday' },
  { id: 'friday', name: 'Friday' },
  { id: 'saturday', name: 'Saturday' },
  { id: 'sunday', name: 'Sunday' }
];

const AddServices = ({ onServiceAdded = () => {} }) => {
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
      startDate: today,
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

  // Common handlers
  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewService(prev => ({ ...prev, [name]: value }));
  };

  const handleScheduleTypeChange = (type) => {
    setNewService(prev => ({ ...prev, scheduleType: type }));
  };

  // Weekly Schedule Handlers
  const toggleDayAvailability = (dayId) => {
    setNewService(prev => ({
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
    const updatedSlots = [...newService[scheduleKey].commonSlots];
    updatedSlots[index][field] = value === '' ? null : value;
    
    setNewService(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        commonSlots: updatedSlots
      }
    }));
  };

  const addCommonSlot = (isWeekly) => {
    const scheduleKey = isWeekly ? 'weeklySchedule' : 'dateRange';
    setNewService(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        commonSlots: [...prev[scheduleKey].commonSlots, { time: '', maxBookings: '' }]
      }
    }));
  };

  const removeCommonSlot = (index, isWeekly) => {
    const scheduleKey = isWeekly ? 'weeklySchedule' : 'dateRange';
    const updatedSlots = newService[scheduleKey].commonSlots.filter((_, i) => i !== index);
    
    setNewService(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        commonSlots: updatedSlots
      }
    }));
  };

  const handleDaySlotChange = (dayId, index, field, value, isWeekly) => {
    const scheduleKey = isWeekly ? 'weeklySchedule' : 'dateRange';
    const updatedDays = newService[scheduleKey].days.map(day => {
      if (day.day === dayId) {
        const updatedSlots = [...day.slots];
        updatedSlots[index][field] = value === '' ? null : value;
        return { ...day, slots: updatedSlots };
      }
      return day;
    });
    
    setNewService(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        days: updatedDays
      }
    }));
  };

  const addDaySlot = (dayId, isWeekly) => {
    const scheduleKey = isWeekly ? 'weeklySchedule' : 'dateRange';
    const updatedDays = newService[scheduleKey].days.map(day => {
      if (day.day === dayId) {
        return { ...day, slots: [...day.slots, { time: '', maxBookings: '' }] };
      }
      return day;
    });
    
    setNewService(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        days: updatedDays
      }
    }));
  };

  const removeDaySlot = (dayId, index, isWeekly) => {
    const scheduleKey = isWeekly ? 'weeklySchedule' : 'dateRange';
    const updatedDays = newService[scheduleKey].days.map(day => {
      if (day.day === dayId) {
        const updatedSlots = day.slots.filter((_, i) => i !== index);
        return { ...day, slots: updatedSlots };
      }
      return day;
    });
    
    setNewService(prev => ({
      ...prev,
      [scheduleKey]: {
        ...prev[scheduleKey],
        days: updatedDays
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

  const toggleDateRangeDay = (dayId) => {
    setNewService(prev => ({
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
      formData.append('name', newService.name);
      formData.append('category', newService.category);
      formData.append('price', newService.price);
      formData.append('duration', newService.duration);
      formData.append('description', newService.description);
      formData.append('location', newService.location);
      formData.append('scheduleType', newService.scheduleType);
      
      // Append schedule data
      if (newService.scheduleType === 'weekly') {
        formData.append('weeklySchedule[days]', JSON.stringify(newService.weeklySchedule.days));
        formData.append('weeklySchedule[commonSlots]', JSON.stringify(newService.weeklySchedule.commonSlots));
      } else {
        formData.append('dateRange[startDate]', newService.dateRange.startDate);
        formData.append('dateRange[endDate]', newService.dateRange.endDate);
        formData.append('dateRange[days]', JSON.stringify(newService.dateRange.days));
        formData.append('dateRange[commonSlots]', JSON.stringify(newService.dateRange.commonSlots));
      }
      
      // Append images
      formData.append('image', newService.image);
      newService.gallery.forEach(file => formData.append('gallery', file));

      const response = await axios.post(
        'http://localhost:5000/api/services/add',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      alert("Service added successfully!");
      onServiceAdded(response.data);
      navigate('/services');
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
            <div className={style.formGroup}>
              <label className={style.label}>
                Location*
              </label>
              <input 
                type="text" 
                className={style.input}
                name="location" 
                value={newService.location} 
                onChange={handleChange} 
                required 
                placeholder="e.g. Main Branch, Gulshan"
              />
            </div>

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
                      <img src={URL.createObjectURL(file)} alt={`gallery-${index}`} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Scheduling */}
          <div className={style.formRight}>
            {/* Schedule Type Selection */}
            <div className={style.formGroup}>
              <label className={style.label}>
                <FaCalendarAlt className={style.labelIcon} />
                Schedule Type*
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
                  Specific Dates
                </button>
              </div>
            </div>

            {/* Weekly Schedule Section */}
            {newService.scheduleType === 'weekly' && (
              <div className={style.scheduleSection}>
                <div className={style.scheduleHeader}>
                  <h3>Weekly Availability</h3>
                  <p>Set your regular weekly schedule for this service</p>
                </div>

                {/* Common Slots */}
                <div className={style.commonSlotsSection}>
                  <h4>Common Time Slots (applies to all selected days)</h4>
                  {newService.weeklySchedule.commonSlots.map((slot, index) => (
                    <div key={`common-${index}`} className={style.slotRow}>
                      <div className={style.slotInputGroup}>
                        <input
                          type="text"
                          className={style.slotInput}
                          placeholder="e.g. 9:00 AM - 5:00 PM"
                          value={slot.time}
                          onChange={(e) => handleCommonSlotChange(index, 'time', e.target.value, true)}
                          required
                        />
                      </div>
                      <div className={style.slotInputGroup}>
                        <input
                          type="number"
                          className={style.slotInput}
                          placeholder="Max bookings (leave empty for unlimited)"
                          value={slot.maxBookings || ''}
                          min="1"
                          onChange={(e) => handleCommonSlotChange(index, 'maxBookings', e.target.value, true)}
                        />
                      </div>
                      <button
                        type="button"
                        className={style.removeSlotBtn}
                        onClick={() => removeCommonSlot(index, true)}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addCommonSlot(true)}
                    className={style.addSlotBtn}
                  >
                    <FaPlus /> Add Common Time Slot
                  </button>
                </div>

                {/* Day-specific slots */}
                <div className={style.daysSection}>
                  <h4>Customize Time Slots for Specific Days</h4>
                  <p>Override common slots for particular days if needed</p>
                  
                  {daysOfWeek.map(day => {
                    const dayData = newService.weeklySchedule.days.find(d => d.day === day.id);
                    return (
                      <div key={day.id} className={`${style.dayCard} ${day.id === 'monday' ? style.singleLineDay : ''}`}>
                        <div className={style.dayHeader}>
                          <label className={style.dayCheckbox}>
                            <input
                              type="checkbox"
                              checked={dayData?.available || false}
                              onChange={() => toggleDayAvailability(day.id)}
                            />
                            <span>{day.name}</span>
                          </label>
                        </div>
                        
                        {dayData?.available && (
                          <div className={style.daySlots}>
                            {dayData.slots.length > 0 ? (
                              dayData.slots.map((slot, index) => (
                                <div key={index} className={style.slotRow}>
                                  <div className={style.slotInputGroup}>
                                    <input
                                      type="text"
                                      className={style.slotInput}
                                      placeholder="e.g. 10:00 AM - 2:00 PM"
                                      value={slot.time}
                                      onChange={(e) => handleDaySlotChange(day.id, index, 'time', e.target.value, true)}
                                      required
                                    />
                                  </div>
                                  <div className={style.slotInputGroup}>
                                    <input
                                      type="number"
                                      className={style.slotInput}
                                      placeholder="Max bookings"
                                      value={slot.maxBookings || ''}
                                      min="1"
                                      onChange={(e) => handleDaySlotChange(day.id, index, 'maxBookings', e.target.value, true)}
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    className={style.removeSlotBtn}
                                    onClick={() => removeDaySlot(day.id, index, true)}
                                  >
                                    <FaTrash />
                                  </button>
                                </div>
                              ))
                            ) : (
                              <div className={style.noSlotsMessage}>
                                <p>Using common time slots for {day.name}</p>
                                <button
                                  type="button"
                                  onClick={() => addDaySlot(day.id, true)}
                                  className={style.addCustomSlotBtn}
                                >
                                  <FaPlus /> Add Custom Time Slot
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
            {newService.scheduleType === 'dateRange' && (
              <div className={style.scheduleSection}>
                <div className={style.scheduleHeader}>
                  <h3>Specific Date Range Availability</h3>
                  <p>Set availability for a specific period</p>
                </div>

                {/* Date Range Inputs */}
                <div className={style.dateRangeInputs}>
                  <div className={style.formGroup}>
                    <label className={style.label}>
                      Start Date*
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
                      End Date*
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

                {/* Common Slots */}
                <div className={style.commonSlotsSection}>
                  <h4>Common Time Slots (applies to all selected days)</h4>
                  {newService.dateRange.commonSlots.map((slot, index) => (
                    <div key={`common-${index}`} className={style.slotRow}>
                      <div className={style.slotInputGroup}>
                        <input
                          type="text"
                          className={style.slotInput}
                          placeholder="e.g. 9:00 AM - 5:00 PM"
                          value={slot.time}
                          onChange={(e) => handleCommonSlotChange(index, 'time', e.target.value, false)}
                          required
                        />
                      </div>
                      <div className={style.slotInputGroup}>
                        <input
                          type="number"
                          className={style.slotInput}
                          placeholder="Max bookings (leave empty for unlimited)"
                          value={slot.maxBookings || ''}
                          min="1"
                          onChange={(e) => handleCommonSlotChange(index, 'maxBookings', e.target.value, false)}
                        />
                      </div>
                      <button
                        type="button"
                        className={style.removeSlotBtn}
                        onClick={() => removeCommonSlot(index, false)}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addCommonSlot(false)}
                    className={style.addSlotBtn}
                  >
                    <FaPlus /> Add Common Time Slot
                  </button>
                </div>

                {/* Day-specific slots */}
                <div className={style.daysSection}>
                  <h4>Customize Time Slots for Specific Days</h4>
                  <p>Override common slots for particular days if needed</p>
                  
                  <div className={style.daysGrid}>
                    {daysOfWeek.map(day => {
                      const dayData = newService.dateRange.days.find(d => d.day === day.id);
                      return (
                        <div key={day.id} className={`${style.dayCard} ${day.id === 'monday' ? style.singleLineDay : ''}`}>
                          <div className={style.dayHeader}>
                            <label className={style.dayCheckbox}>
                              <input
                                type="checkbox"
                                checked={dayData?.available || false}
                                onChange={() => toggleDateRangeDay(day.id)}
                              />
                              <span>{day.name}</span>
                            </label>
                          </div>
                          
                          {dayData?.available && (
                            <div className={style.daySlots}>
                              {dayData.slots.length > 0 ? (
                                dayData.slots.map((slot, index) => (
                                  <div key={index} className={style.slotRow}>
                                    <div className={style.slotInputGroup}>
                                      <input
                                        type="text"
                                        className={style.slotInput}
                                        placeholder="e.g. 10:00 AM - 2:00 PM"
                                        value={slot.time}
                                        onChange={(e) => handleDaySlotChange(day.id, index, 'time', e.target.value, false)}
                                        required
                                      />
                                    </div>
                                    <div className={style.slotInputGroup}>
                                      <input
                                        type="number"
                                        className={style.slotInput}
                                        placeholder="Max bookings"
                                        value={slot.maxBookings || ''}
                                        min="1"
                                        onChange={(e) => handleDaySlotChange(day.id, index, 'maxBookings', e.target.value, false)}
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      className={style.removeSlotBtn}
                                      onClick={() => removeDaySlot(day.id, index, false)}
                                    >
                                      <FaTrash />
                                    </button>
                                  </div>
                                ))
                              ) : (
                                <div className={style.noSlotsMessage}>
                                  <p>Using common time slots for {day.name}</p>
                                  <button
                                    type="button"
                                    onClick={() => addDaySlot(day.id, false)}
                                    className={style.addCustomSlotBtn}
                                  >
                                    <FaPlus /> Add Custom Time Slot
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

          <div className={style.formFooter}>
            <button type="submit" className={style.submitButton}>
              Save Service
            </button>
            <p className={style.formHint}>
              * Required fields. Make sure to review all information before saving.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddServices;