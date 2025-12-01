import React, { useState } from 'react';
import styles from './ViewRating.module.css';
import GiveRating from './GiveRating';

const ViewRating = ({ isOpen, onClose, product, itemType = 'product', allowGive = false }) => {
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [isGiveOpen, setIsGiveOpen] = useState(false);
  
  if (!isOpen) return null;

  return (
    <div className={styles.ratingOverlay}>
      <div className={styles.ratingPopup}>
        <div className={styles.popupHeader}>
          <h2 className={styles.popupTitle}>Customer Reviews</h2>
          <button className={styles.closeButton} onClick={onClose}>×</button>
        </div>
        
        {/* Overall rating summary removed per request; keep individual reviews only */}
        
        {/* Removed Recommended and Tag sections per request */}
        
        <div className={styles.reviewsList}>
          <div className={styles.reviewItem}>
            <div className={styles.reviewHeader}>
              <div className={styles.reviewerInfo}>
                <span className={styles.reviewerName}>ew****7</span>
                <span className={styles.reviewDate}>on Nov 27, 2025</span>
              </div>
              <div className={styles.reviewRating}>
                <span className={styles.starFilled}>★</span>
                <span className={styles.starFilled}>★</span>
                <span className={styles.starFilled}>★</span>
                <span className={styles.starFilled}>★</span>
                <span className={styles.starFilled}>★</span>
              </div>
            </div>
            <div className={styles.reviewDetails}>
              <div className={styles.purchaseInfo}>Purchased: 500</div>
              <p className={styles.reviewText}>The product matches the description I recommend it</p>
              <div className={styles.originalText}>Review before translation: produkt.zgodny.z opisem_polecam</div>
            </div>
          </div>
        </div>
        
        <div className={styles.popupFooter}>
          {/* Show Give Rating only when allowed or the product indicates delivery to this user */}
          {(allowGive || product?.vendorStatus === 'Delivered' || product?.status === 'Delivered') && (
            <button
              className={styles.giveRatingButton}
              onClick={() => setIsGiveOpen(true)}
              style={{ marginLeft: '12px' }}
            >
              Give Rating
            </button>
          )}
        </div>

        <GiveRating
          isOpen={isGiveOpen}
          onClose={() => setIsGiveOpen(false)}
          itemId={product?._id || product?.id}
          itemType={itemType}
          vendorId={(() => {
            const raw = product?.vendorId || product?.vendor;
            if (!raw) return null;
            return (typeof raw === 'object') ? (raw._id || raw) : raw;
          })()}
          userId={(JSON.parse(localStorage.getItem('user') || '{}'))._id || null}
          onSubmitted={() => {
            // Close the GiveRating modal; callers can refresh listings if needed
            setIsGiveOpen(false);
          }}
        />
      </div>
    </div>
  );
};

export default ViewRating;