import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiArrowLeft, FiUpload, FiPlus, FiTrash2, FiClock, FiMapPin, FiDollarSign, FiEdit } from 'react-icons/fi';
import { GiFlowerPot } from 'react-icons/gi';
import Sidebar from '../sidebar/Sidebar';
import { useNavigate, useParams } from 'react-router-dom';
import styles from './EditService.module.css';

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

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [image, setImage] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [slots, setSlots] = useState([]);

  const categories = [
    'Henna', 'Hair Treatment', 'Facial', 'Bridal Makeup',
    'Groom Makeup', 'Pedicure', 'Manicure', 'Skin Treatment', 'Nail Art'
  ];

  useEffect(() => {
    const fetchService = async () => {
      if (!serviceId) {
        setError('Invalid service ID');
        setLoading(false);
        return;
      }
      try {
        const res = await axios.get(`http://localhost:5000/api/services/${serviceId}`);
        const data = res.data;
        setService(data);

        setName(data.name || '');
        setCategory(data.category || '');
        setPrice(data.price || '');
        setDuration(data.duration || '');
        setDescription(data.description || '');
        setLocation(data.location || '');
        setSlots(data.slots?.length ? data.slots : []);
      } catch {
        setError('Failed to load service data');
      } finally {
        setLoading(false);
      }
    };
    fetchService();
  }, [serviceId]);

  const handleImageChange = (e) => {
    setImage(e.target.files[0]);
  };

  const handleGalleryChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 10) {
      alert("Maximum of 10 gallery images allowed.");
      e.target.value = "";
      return;
    }
    setGallery(files);
  };

  const handleSlotChange = (idx, field, val) => {
    const updated = [...slots];
    updated[idx][field] = field === 'maxBookings' ? Number(val) : val;
    setSlots(updated);
  };

  const removeSlot = (idx) => setSlots(slots.filter((_, i) => i !== idx));
  const addSlot = () => setSlots([...slots, { time: '', maxBookings: 1 }]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!slots.length) {
      alert("Add at least one time slot.");
      return;
    }
    const form = new FormData();
    form.append('name', name);
    form.append('category', category);
    form.append('price', price);
    form.append('duration', duration);
    form.append('description', description);
    form.append('location', location);
    form.append('slots', JSON.stringify(slots));
    if (image) form.append('image', image);
    gallery.forEach(file => form.append('gallery', file));

    try {
      await axios.put(`http://localhost:5000/api/services/${serviceId}`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      alert('Service updated successfully');
      navigate('/services');
    } catch {
      alert('Error updating service');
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

      {/* Decorative background elements */}
      <div className={styles.decorativeBg}>
        <GiFlowerPot className={styles.deco1} />
        <GiFlowerPot className={styles.deco2} />
        <GiFlowerPot className={styles.deco3} />
      </div>

      <main className={styles.mainContent}>
        <button
          onClick={() => navigate('/services')}
          className={styles.backButton}
        >
          <FiArrowLeft className={styles.backIcon} />
          Back to Services
        </button>

        <h2 className={styles.heading}>
          <FiEdit className={styles.headingIcon} />
          Edit Service
        </h2>

        <form onSubmit={handleSubmit} className={styles.editForm}>
          <div className={styles.formLeft}>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Service Name
              </label>
              <input
                className={styles.input}
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                Category
              </label>
              <select
                className={styles.select}
                value={category}
                onChange={e => setCategory(e.target.value)}
                required
              >
                <option value="">Select Category</option>
                {categories.map((cat, i) => (
                  <option key={i} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FiDollarSign className={styles.labelIcon} />
                Price (Rs)
              </label>
              <input
                className={styles.input}
                type="number"
                value={price}
                onChange={e => setPrice(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FiClock className={styles.labelIcon} />
                Duration (hr)
              </label>
              <input
                className={styles.input}
                type="text"
                value={duration}
                onChange={e => setDuration(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FiMapPin className={styles.labelIcon} />
                Location
              </label>
              <input
                className={styles.input}
                type="text"
                value={location}
                onChange={e => setLocation(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                Description
              </label>
              <textarea
                className={styles.textarea}
                value={description}
                onChange={e => setDescription(e.target.value)}
                required
              />
            </div>
          </div>

          <div className={styles.formRight}>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Cover Image
              </label>
              <div className={styles.fileUpload}>
                <label className={styles.uploadLabel}>
                  <FiUpload className={styles.uploadIcon} />
                  {image ? 'Image selected' : 'Choose cover image'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className={styles.fileInput}
                  />
                </label>
              </div>
              <div className={styles.imagePreview}>
                {image ? (
                  <img src={URL.createObjectURL(image)} alt="New Cover Preview" />
                ) : service.image ? (
                  <img src={getImageUrl(service.image)} alt="Current Cover" />
                ) : null}
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                Gallery Images (max 10)
              </label>
              <div className={styles.fileUpload}>
                <label className={styles.uploadLabel}>
                  <FiUpload className={styles.uploadIcon} />
                  {gallery.length ? `${gallery.length} images selected` : 'Choose gallery images'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryChange}
                    className={styles.fileInput}
                  />
                </label>
              </div>
              <div className={styles.galleryPreview}>
                {(gallery.length ? gallery : service.gallery).map((img, idx) => (
                  <div key={idx} className={styles.galleryImage}>
                    <img src={gallery.length ? URL.createObjectURL(img) : getImageUrl(img)} alt={`gallery-${idx}`} />
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.slotsSection}>
              <label className={styles.slotsLabel}>
                <FiClock className={styles.labelIcon} />
                Time Slots
              </label>
              <div className={styles.slotsContainer}>
                {slots.map((slot, i) => (
                  <div key={i} className={styles.slotRow}>
                    <input
                      className={styles.slotInput}
                      type="text"
                      placeholder="9AM - 10AM"
                      value={slot.time}
                      onChange={e => handleSlotChange(i, 'time', e.target.value)}
                      required
                    />
                    <input
                      className={styles.slotInput}
                      type="number"
                      placeholder="Max Bookings"
                      value={slot.maxBookings}
                      min={1}
                      onChange={e => handleSlotChange(i, 'maxBookings', e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => removeSlot(i)}
                      className={styles.removeSlotBtn}
                      aria-label="Remove slot"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                ))}
                <button 
                  type="button" 
                  className={styles.addSlotBtn}
                  onClick={addSlot}
                >
                  <FiPlus /> Add Slot
                </button>
              </div>
            </div>
          </div>

          <button type="submit" className={styles.submitButton}>
            Update Service
          </button>
        </form>
      </main>
    </div>
  );
};

export default EditService;