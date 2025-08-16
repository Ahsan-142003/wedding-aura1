import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FiHeart, FiShoppingCart, FiChevronLeft, FiMapPin, FiStar, FiShare2 } from 'react-icons/fi';
import styles from './ViewProductDetails.module.css';
import { WeddingNavbar } from '../home/WeddingNavbar';
import WeddingFooter from '../home/WeddingFooter';

const ViewProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await axios.get(`http://localhost:5000/api/products/${id}`);
        setProduct(response.data);
      } catch (err) {
        setError('Failed to load product details');
        console.error('Error fetching product:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
  };

  const handleAddToCart = () => {
    console.log('Added to cart:', { productId: id, quantity });
    // Implement your cart logic here
  };

  const toggleWishlist = () => {
    setIsWishlisted(!isWishlisted);
    // Implement wishlist API call here
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p>Loading product details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <p>{error}</p>
        <button onClick={() => navigate(-1)} className={styles.backButton}>
          <FiChevronLeft /> Back to Products
        </button>
      </div>
    );
  }

  if (!product) {
    return (
      <div className={styles.notFoundContainer}>
        <h2>Product not found</h2>
        <button onClick={() => navigate(-1)} className={styles.backButton}>
          <FiChevronLeft /> Back to Products
        </button>
      </div>
    );
  }

  return (
    <>
    <WeddingNavbar />
    <div className={styles.productDetailContainer}>
      <button onClick={() => navigate(-1)} className={styles.backButton}>
        <FiChevronLeft /> Back to Products
      </button>

      <div className={styles.productMain}>
        {/* Product Images */}
        <div className={styles.productImages}>
          <div className={styles.mainImageContainer}>
            <img
              src={getImageUrl(selectedImage === 0 ? product.image : (product.gallery?.[selectedImage - 1] || product.image))}
              alt={product.name}
              className={styles.mainImage}
            />
          </div>
          
          {product.gallery && product.gallery.length > 0 && (
            <div className={styles.thumbnailContainer}>
              <div
                className={`${styles.thumbnail} ${selectedImage === 0 ? styles.selectedThumbnail : ''}`}
                onClick={() => setSelectedImage(0)}
              >
                <img src={getImageUrl(product.image)} alt="Main" />
              </div>
              
              {product.gallery.map((img, index) => (
                <div
                  key={index}
                  className={`${styles.thumbnail} ${selectedImage === index + 1 ? styles.selectedThumbnail : ''}`}
                  onClick={() => setSelectedImage(index + 1)}
                >
                  <img src={getImageUrl(img)} alt={`Gallery ${index + 1}`} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className={styles.productInfo}>
          <div className={styles.productHeader}>
            <h1 className={styles.productTitle}>{product.name}</h1>
            <div className={styles.productMeta}>
              <span className={styles.productCategory}>{product.category}</span>
              <div className={styles.productRating}>
                <FiStar className={styles.starIcon} />
                <span>5.0</span>
                <span className={styles.reviewCount}>(0 reviews)</span>
              </div>
            </div>
          </div>

          <div className={styles.priceSection}>
            <span className={styles.currentPrice}>Rs. {Math.round(product.price * 0.8)}</span>
            <span className={styles.originalPrice}>Rs. {product.price}</span>
            <span className={styles.discountBadge}>20% OFF</span>
          </div>

          <div className={styles.locationSection}>
            <FiMapPin className={styles.locationIcon} />
            <span>{product.location || 'Location not specified'}</span>
          </div>

          <div className={styles.productDescription}>
            <h3>Description</h3>
            <p>{product.description || 'No description available.'}</p>
          </div>

          <div className={styles.stockInfo}>
            <span>Availability:</span>
            <span className={product.stock > 0 ? styles.inStock : styles.outOfStock}>
              {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
            </span>
          </div>

          {product.deliveryFee && (
            <div className={styles.deliveryInfo}>
              <span>Delivery Fee:</span>
              <span>Rs. {product.deliveryFee}</span>
            </div>
          )}

          <div className={styles.quantitySelector}>
            <label htmlFor="quantity">Quantity:</label>
            <div className={styles.quantityControls}>
              <button 
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
              >
                -
              </button>
              <span>{quantity}</span>
              <button 
                onClick={() => setQuantity(quantity + 1)}
                disabled={product.stock > 0 && quantity >= product.stock}
              >
                +
              </button>
            </div>
          </div>

          <div className={styles.actionButtons}>
            <button 
              className={styles.addToCartButton}
              onClick={handleAddToCart}
              disabled={product.stock <= 0}
            >
              <FiShoppingCart /> Add to Cart
            </button>
            
            <button 
              className={`${styles.wishlistButton} ${isWishlisted ? styles.wishlisted : ''}`}
              onClick={toggleWishlist}
            >
              <FiHeart /> {isWishlisted ? 'Wishlisted' : 'Wishlist'}
            </button>

            <button className={styles.shareButton}>
              <FiShare2 /> Share
            </button>
          </div>
        </div>
      </div>

      {/* Additional Sections */}
      <div className={styles.additionalSections}>
        <section className={styles.specificationsSection}>
          <h2>Specifications</h2>
          <div className={styles.specsGrid}>
            <div className={styles.specRow}>
              <span>Category</span>
              <span>{product.category || 'N/A'}</span>
            </div>
            <div className={styles.specRow}>
              <span>Location</span>
              <span>{product.location || 'N/A'}</span>
            </div>
            <div className={styles.specRow}>
              <span>Delivery</span>
              <span>{product.deliveryFee ? `Rs. ${product.deliveryFee}` : 'Free'}</span>
            </div>
          </div>
        </section>

        <section className={styles.reviewsSection}>
          <h2>Customer Reviews</h2>
          <div className={styles.noReviews}>
            <p>This product has no reviews yet.</p>
            <button className={styles.writeReviewButton}>Write a Review</button>
          </div>
        </section>
      </div>
  </div>
  <WeddingFooter />
  </>
  );
};

export default ViewProductDetails;