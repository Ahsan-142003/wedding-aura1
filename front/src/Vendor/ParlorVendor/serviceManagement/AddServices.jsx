import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPlus, FaImage, FaImages, FaClock, FaTrash } from 'react-icons/fa';

import style from './AddServices.module.css';
import Sidebar from '../sidebar/Sidebar';
const AddServices = ({ onServiceAdded = () => {} }) => {
  const navigate = useNavigate();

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
  });

  // Slot: { date: 'YYYY-MM-DD', time: '', maxBookings: 1 }
  const today = new Date().toISOString().split('T')[0];
  const [slots, setSlots] = useState([{ date: today, time: '', maxBookings: 1 }]);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);

  const handleSlotChange = (index, field, value) => {
    const updatedSlots = [...slots];
    updatedSlots[index][field] = value;
    setSlots(updatedSlots);
  };

  const addSlot = () => {
    setSlots([...slots, { date: today, time: '', maxBookings: 1 }]);
  };

  const removeSlot = (index) => {
    const updated = slots.filter((_, i) => i !== index);
    setSlots(updated);
  };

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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewService(prev => ({ ...prev, [name]: value }));
  };

  const handleAddService = async (e) => {
    e.preventDefault();

    if (slots.length === 0) {
      alert("Please add at least 1 slot before submitting.");
      return;
    }

    // Prevent past dates
    const hasPastDate = slots.some(slot => new Date(slot.date) < new Date(today));
    if (hasPastDate) {
      alert("You cannot add slots for past dates.");
      return;
    }

    const { name, price, duration, description, location, image, gallery, category } = newService;

    if (!name || !price || !duration || !description || !location || !category) {
      alert("Please fill in all fields.");
      return;
    }

    if (!image) {
      alert("Please upload a cover image before submitting.");
      return;
    }

    const priceNum = Number(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      alert("Please enter a valid positive number for price.");
      return;
    }

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('category', category);
      formData.append('price', priceNum);
      formData.append('duration', duration);
      formData.append('description', description);
      formData.append('location', location);
      formData.append('image', image);
      gallery.forEach(file => formData.append('gallery', file));
      formData.append('slots', JSON.stringify(slots));

      const response = await axios.post(
        'http://localhost:5000/api/services/add',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      alert("Service added successfully!");
      onServiceAdded(response.data);

      setNewService({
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
      });
      setSlots([{ date: today, time: '', maxBookings: 1 }]);
      navigate('/services');
    } catch (error) {
      console.error("Error saving service:", error);
      alert("Failed to add service. Check console for details.");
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
          <div className={style.formLeft}>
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

            <div className={style.formGroup}>
              <label className={style.label}>
                <span>Duration</span>
              </label>
              <input 
                type="text" 
                className={style.input}
                name="duration" 
                value={newService.duration} 
                onChange={handleChange} 
                required 
              />
            </div>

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

          <div className={style.formRight}>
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

            <div className={`${style.formGroup} ${style.slotsSection}`}>
              <label className={style.slotsLabel}>
                <FaClock className={style.labelIcon} />
                <span>Time Slots</span>
              </label>
              <div className={style.slotsContainer}>
                {slots.map((slot, index) => (
                  <div key={index} className={style.slotRow}>
                    <input
                      type="date"
                      className={style.slotInput}
                      min={today}
                      value={slot.date}
                      onChange={e => handleSlotChange(index, 'date', e.target.value)}
                      required
                    />
                    <input
                      type="text"
                      className={style.slotInput}
                      placeholder="e.g. 9AM - 10AM"
                      value={slot.time}
                      onChange={e => handleSlotChange(index, 'time', e.target.value)}
                      required
                    />
                    <input
                      type="number"
                      className={style.slotInput}
                      placeholder="Max Bookings"
                      value={slot.maxBookings}
                      min={1}
                      onChange={e => handleSlotChange(index, 'maxBookings', e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className={style.removeSlotBtn}
                      onClick={() => removeSlot(index)}
                      aria-label="Remove slot"
                    >
                      <FaTrash />
                    </button>
                  </div>
                ))}
              </div>
              <button 
                type="button" 
                onClick={addSlot} 
                className={style.addSlotBtn}
              >
                <FaPlus /> Add Slot
              </button>
            </div>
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