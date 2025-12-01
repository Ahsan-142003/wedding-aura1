import React, { useState } from 'react';
import styles from './ViewRating.module.css';
import GiveRating from './GiveRating';

const ViewRating = ({ isOpen, onClose, product, itemType = 'product' }) => {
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
        
        <div className={styles.ratingSummary}>
          <div className={styles.overallRating}>
            <div className={styles.ratingScore}>4.6</div>
            <div className={styles.starsContainer}>
              <span className={styles.starFilled}>★</span>
              <span className={styles.starFilled}>★</span>
              <span className={styles.starFilled}>★</span>
              <span className={styles.starFilled}>★</span>
              <span className={styles.starHalf}>★</span>
            </div>
            <div className={styles.reviewCount}>Based on 152 reviews</div>
          </div>
          
          <div className={styles.ratingBreakdown}>
            <div className={styles.ratingBar}>
              <span className={styles.ratingLabel}>5 stars</span>
              <div className={styles.barContainer}>
                <div className={styles.barFilled} style={{width: '81.6%'}}></div>
              </div>
              <span className={styles.ratingPercent}>81.6%</span>
            </div>
            <div className={styles.ratingBar}>
              <span className={styles.ratingLabel}>4 stars</span>
              <div className={styles.barContainer}>
                <div className={styles.barFilled} style={{width: '8.8%'}}></div>
              </div>
              <span className={styles.ratingPercent}>8.8%</span>
            </div>
            <div className={styles.ratingBar}>
              <span className={styles.ratingLabel}>3 stars</span>
              <div className={styles.barContainer}>
                <div className={styles.barFilled} style={{width: '4.4%'}}></div>
              </div>
              <span className={styles.ratingPercent}>4.4%</span>
            </div>
            <div className={styles.ratingBar}>
              <span className={styles.ratingLabel}>2 stars</span>
              <div className={styles.barContainer}>
                <div className={styles.barFilled} style={{width: '2.2%'}}></div>
              </div>
              <span className={styles.ratingPercent}>2.2%</span>
            </div>
            <div className={styles.ratingBar}>
              <span className={styles.ratingLabel}>1 star</span>
              <div className={styles.barContainer}>
                <div className={styles.barFilled} style={{width: '2.9%'}}></div>
              </div>
              <span className={styles.ratingPercent}>2.9%</span>
            </div>
          </div>
        </div>
        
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
          <button className={styles.seeAllButton}>See all reviews</button>
          <button
            className={styles.giveRatingButton}
            onClick={() => setIsGiveOpen(true)}
            style={{ marginLeft: '12px' }}
          >
            Give Rating
          </button>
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