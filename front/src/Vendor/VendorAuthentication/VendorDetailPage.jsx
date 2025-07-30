import React, { useState } from 'react';
import axios from 'axios';
import styles from './VendorDetailPage.module.css';

const VendorDetailPage = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'Parlor',
    cnicNumber: '',
    shopName: '',
    address: '',
    city: '',
    description: '',
  });

  const [images, setImages] = useState({
    cnicFront: null,
    cnicBack: null,
    profilePicture: null,
    coverImage: null,
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setImages({ ...images, [e.target.name]: e.target.files[0] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => data.append(key, value));
      Object.entries(images).forEach(([key, file]) => {
        if (file) data.append(key, file);
      });

      await axios.post('http://localhost:5000/api/vendor/details/upload', data);
      alert('Details submitted successfully!');
    } catch (err) {
      console.error(err);
      alert('Error submitting details');
    }
  };

  return (
    <div className={styles.vendorContainer}>
      <h2 className={styles.vendorHeading}>Vendor Verification Form</h2>
      <form onSubmit={handleSubmit} className={styles.vendorForm}>
        
        <fieldset className={styles.vendorFieldset}>
          <legend className={styles.vendorLegend}>Personal Information</legend>

          <label className={styles.vendorLabel}>Full Name</label>
          <input className={styles.vendorInput} type="text" name="fullName" placeholder="e.g. Ayesha Khan" onChange={handleChange} required />

          <label className={styles.vendorLabel}>Email</label>
          <input className={styles.vendorInput} type="email" name="email" placeholder="e.g. ayesha@example.com" onChange={handleChange} required />

          <label className={styles.vendorLabel}>Phone</label>
          <input
            className={styles.vendorInput}
            type="text"
            name="phone"
            placeholder="e.g. 03001234567"
            onChange={handleChange}
            required
            maxLength={11}
            pattern="\d{11}"
            title="Phone number must be exactly 11 digits"
          />

          <label className={styles.vendorLabel}>CNIC Number</label>
          <input
            className={styles.vendorInput}
            type="text"
            name="cnicNumber"
            placeholder="e.g. 3520112345678"
            onChange={handleChange}
            required
            pattern="\d{13}"
            maxLength={13}
            minLength={13}
            title="CNIC number must be exactly 13 digits without dashes"
          />
        </fieldset>

        <fieldset className={styles.vendorFieldset}>
          <legend className={styles.vendorLegend}>Business Information</legend>

          <label className={styles.vendorLabel}>Role</label>
          <select className={styles.vendorInput} name="role" onChange={handleChange} required>
            <option value="Parlor">Parlor</option>
            <option value="Wedding Shop">Wedding Shop</option>
          </select>

          <label className={styles.vendorLabel}>Shop Name</label>
          <input className={styles.vendorInput} type="text" name="shopName" placeholder="e.g. Glamour Studio" onChange={handleChange} required />

          <label className={styles.vendorLabel}>Address</label>
          <input className={styles.vendorInput} type="text" name="address" placeholder="e.g. 123 Street, Lahore" onChange={handleChange} required />

          <label className={styles.vendorLabel}>City</label>
          <input className={styles.vendorInput} type="text" name="city" placeholder="e.g. Lahore" onChange={handleChange} required />

          <label className={styles.vendorLabel}>Shop Description</label>
          <textarea className={styles.vendorTextarea} name="description" placeholder="Tell us about your services" onChange={handleChange}></textarea>
        </fieldset>

        <fieldset className={styles.vendorFieldset}>
          <legend className={styles.vendorLegend}>Upload Documents</legend>

          <label className={styles.vendorLabel}>Upload CNIC Front</label>
          <input className={styles.vendorInput} type="file" name="cnicFront" accept="image/*" onChange={handleFileChange} required />

          <label className={styles.vendorLabel}>Upload CNIC Back</label>
          <input className={styles.vendorInput} type="file" name="cnicBack" accept="image/*" onChange={handleFileChange} required />

          <label className={styles.vendorLabel}>Upload Profile Picture</label>
          <input className={styles.vendorInput} type="file" name="profilePicture" accept="image/*" onChange={handleFileChange} required />

          <label className={styles.vendorLabel}>Upload Cover Image of Shop</label>
          <input className={styles.vendorInput} type="file" name="coverImage" accept="image/*" onChange={handleFileChange} required />
        </fieldset>

        <button type="submit" className={styles.vendorButton}>Submit Details</button>
      </form>
    </div>
  );
};

export default VendorDetailPage;
