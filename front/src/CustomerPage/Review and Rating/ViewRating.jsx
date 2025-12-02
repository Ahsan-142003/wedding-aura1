import React, { useState, useEffect } from 'react';
import styles from './ViewRating.module.css';
import GiveRating from './GiveRating';

const ViewRating = ({ isOpen, onClose, product, itemType = 'product', allowGive = false }) => {
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [isGiveOpen, setIsGiveOpen] = useState(false);
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState({ avgStars: 0, count: 0 });
  
  useEffect(() => {
    if (isOpen && product && (product._id || product.id)) {
      fetchRatings();
    }
  }, [isOpen, product, itemType]);

  const fetchRatings = async () => {
    setLoading(true);
    try {
      const productId = product._id || product.id;
      console.log('ViewRating - Fetching ratings for:', { productId, itemType, product });
      
      // Fetch ratings for this product
      const ratingsUrl = `http://localhost:5000/api/ratings/product/${itemType}/${productId}`;
      console.log('ViewRating - Ratings URL:', ratingsUrl);
      const ratingsResponse = await fetch(ratingsUrl);
      
      if (ratingsResponse.ok) {
        const ratingsData = await ratingsResponse.json();
        console.log('ViewRating - Ratings response:', ratingsData);
        console.log('ViewRating - Found ratings count:', ratingsData.ratings?.length || 0);
        
        if (ratingsData.ratings && ratingsData.ratings.length > 0) {
          console.log('ViewRating - First rating sample:', ratingsData.ratings[0]);
        }
        
        setRatings(ratingsData.ratings || []);
      } else {
        const errorText = await ratingsResponse.text();
        console.warn('ViewRating - Failed to fetch ratings:', {
          status: ratingsResponse.status,
          statusText: ratingsResponse.statusText,
          error: errorText,
          url: ratingsUrl,
          productId,
          itemType
        });
        
        // Try to parse error response
        let parsedError = errorText;
        try {
          const errorJson = JSON.parse(errorText);
          parsedError = errorJson.message || errorText;
        } catch (e) {
          // errorText is not JSON, use as is
        }
        console.log('ViewRating - Parsed error:', parsedError);
        
        setRatings([]);
      }

      // Fetch summary (average stars and count)
      const summaryUrl = `http://localhost:5000/api/ratings/product/${itemType}/${productId}/summary`;
      console.log('ViewRating - Summary URL:', summaryUrl);
      const summaryResponse = await fetch(summaryUrl);
      
      if (summaryResponse.ok) {
        const summaryData = await summaryResponse.json();
        console.log('ViewRating - Summary response:', summaryData);
        setSummary(summaryData);
      } else {
        const errorText = await summaryResponse.text();
        console.warn('ViewRating - Failed to fetch summary:', {
          status: summaryResponse.status,
          statusText: summaryResponse.statusText,
          error: errorText,
          url: summaryUrl
        });
        setSummary({ avgStars: 0, count: 0 });
      }
    } catch (error) {
      console.error('ViewRating - Error fetching ratings:', error);
      setRatings([]);
      setSummary({ avgStars: 0, count: 0 });
    } finally {
      setLoading(false);
    }
  };
  
  if (!isOpen) return null;

  return (
    <div className={styles.ratingOverlay}>
      <div className={styles.ratingPopup}>
        <div className={styles.popupHeader}>
          <h2 className={styles.popupTitle}>Customer Reviews</h2>
          <button className={styles.closeButton} onClick={onClose}>×</button>
        </div>
        
        {/* Overall rating summary */}
        {summary.count > 0 && (
          <div className={styles.ratingSummary}>
            <div className={styles.averageRating}>
              <span className={styles.avgStars}>{summary.avgStars}</span>
              <div className={styles.summaryStars}>
                {[1,2,3,4,5].map(star => (
                  <span key={star} className={star <= Math.round(summary.avgStars) ? styles.starFilled : styles.starEmpty}>★</span>
                ))}
              </div>
              <span className={styles.reviewCount}>({summary.count} reviews)</span>
            </div>
          </div>
        )}
        
        <div className={styles.reviewsList}>
          {loading && (
            <div className={styles.loadingMessage}>Loading reviews...</div>
          )}
          
          {!loading && ratings.length === 0 && (
            <div className={styles.noReviews}>
              <p>No reviews yet for this {itemType}.</p>
              <p>Be the first to leave a review!</p>
              {itemType === 'service' && (
                <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#f0f0f0', borderRadius: '5px' }}>
                  <p><strong>Note:</strong> Service ratings are available to all customers.</p>
                  <p>Share your experience to help others!</p>
                </div>
              )}
              {product && (
                <div style={{ marginTop: '10px', fontSize: '0.9em', color: '#666' }}>
                  <p>Service: {product.name}</p>
                  <p>ID: {product._id || product.id}</p>
                  <p>Type: {itemType}</p>
                </div>
              )}
            </div>
          )}
          
          {!loading && ratings.map((rating, index) => (
            <div key={rating._id || index} className={styles.reviewItem}>
              <div className={styles.reviewHeader}>
                <div className={styles.reviewerInfo}>
                  <span className={styles.reviewerName}>{rating.userId?.fullName || rating.userId?.email || `Customer ${index + 1}`}</span>
                  <span className={styles.reviewDate}>
                    on {new Date(rating.createdAt).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </span>
                </div>
                <div className={styles.reviewRating}>
                  {[1,2,3,4,5].map(star => (
                    <span key={star} className={star <= rating.stars ? styles.starFilled : styles.starEmpty}>★</span>
                  ))}
                </div>
              </div>
              <div className={styles.reviewDetails}>
                {rating.review && (
                  <div className={styles.reviewSection}>
                    <strong>Review: </strong>
                    <p className={styles.reviewText}>{rating.review}</p>
                  </div>
                )}
                {rating.images && rating.images.length > 0 && (
                  <div className={styles.reviewImages}>
                    {rating.images.map((image, imgIndex) => (
                      <img 
                        key={imgIndex} 
                        src={image.startsWith('/') ? `http://localhost:5000${image}` : image} 
                        alt={`Review image ${imgIndex + 1}`}
                        className={styles.reviewImage}
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    ))}
                  </div>
                )}
                {rating.vendorReply && (
                  <div className={styles.vendorReply}>
                    <strong>Vendor Reply:</strong>
                    <p>{rating.vendorReply.text}</p>
                    <span className={styles.replyDate}>
                      {new Date(rating.vendorReply.repliedAt).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        
        <div className={styles.popupFooter}>
          {/* Give Rating button removed as requested */}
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
            // Close the GiveRating modal and refresh ratings
            setIsGiveOpen(false);
            fetchRatings(); // Refresh the ratings list
          }}
        />
      </div>
    </div>
  );
};

export default ViewRating;