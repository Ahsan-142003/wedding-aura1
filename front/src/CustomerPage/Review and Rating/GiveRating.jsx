import React, { useState, useEffect } from 'react';
import styles from './GiveRating.module.css';

const readFileAsDataURL = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

const GiveRating = ({ isOpen, onClose, itemId, itemType, vendorId, userId, orderId, onSubmitted }) => {
  const [stars, setStars] = useState(5);
  const [review, setReview] = useState('');
  const [images, setImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setStars(5);
      setReview('');
      setImages([]);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const onFiles = async (files) => {
    const list = Array.from(files || []);
    const converted = await Promise.all(list.map(f => readFileAsDataURL(f)));
    setImages(prev => [...prev, ...converted]);
  };

  const removeImage = (idx) => setImages(prev => prev.filter((_, i) => i !== idx));

  const handleSubmit = async () => {
    if (!userId) return alert('User not signed in');
    setSubmitting(true);
    try {
      const payload = { itemId, itemType, vendorId, userId, stars, review, images, orderId };
      const res = await fetch('http://localhost:5000/api/ratings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed');
      if (onSubmitted) onSubmitted(data.rating || data);
      onClose();
    } catch (err) {
      console.error('Submit rating error', err);
      alert('Failed to submit rating');
    } finally { setSubmitting(false); }
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.popup}>
        <div className={styles.header}>
          <h3>Give a rating</h3>
          <button className={styles.close} onClick={onClose}>×</button>
        </div>
        <div className={styles.body}>
          <div className={styles.starsRow}>
            {[1,2,3,4,5].map(n => (
              <button key={n} type="button" className={`${styles.star} ${n <= stars ? styles.filled : ''}`} onClick={() => setStars(n)}>
                ★
              </button>
            ))}
            <span className={styles.starLabel}>{stars} / 5</span>
          </div>

          <textarea className={styles.commentInput} placeholder="Write your review..." value={review} onChange={e => setReview(e.target.value)} />

          <div className={styles.uploadRow}>
            <input type="file" accept="image/*" multiple onChange={e => onFiles(e.target.files)} />
            <div className={styles.previews}>
              {images.map((src, idx) => (
                <div key={idx} className={styles.previewItem}>
                  <img src={src} alt={`preview-${idx}`} />
                  <button onClick={() => removeImage(idx)}>×</button>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className={styles.footer}>
          <button className={styles.cancel} onClick={onClose} disabled={submitting}>Cancel</button>
          <button className={styles.submit} onClick={handleSubmit} disabled={submitting}> {submitting ? 'Sending...' : 'Submit Review'}</button>
        </div>
      </div>
    </div>
  );
};

export default GiveRating;
