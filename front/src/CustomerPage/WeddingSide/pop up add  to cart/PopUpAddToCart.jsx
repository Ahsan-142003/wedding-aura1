import React from 'react';
import { FiX } from 'react-icons/fi';
import { motion } from 'framer-motion';
import styles from './PopUpAddToCart.module.css';

const PopUpAddToCart = ({ 
  isOpen, 
  onClose, 
  product, 
  quantity, 
  onViewCart, 
  onCheckout, 
  onContinueShopping,
  getImageUrl,
  itemType // optional: 'Product' | 'Rental'
}) => {
  if (!isOpen) return null;

  return (
    <div className={styles.popupOverlay}>
      <motion.div 
        className={styles.cartPopup}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        <button 
          className={styles.closeButton}
          onClick={onClose}
        >
          <FiX />
        </button>
        
        <div className={styles.popupHeader}>
          <div className={styles.successIcon}>✓</div>
          <h3>{itemType === 'Rental' ? 'This rental has been added to your cart' : 'This item has been added to your cart'}</h3>
        </div>
        
        <div className={styles.productInfo}>
          <img 
            src={getImageUrl(product.image)} 
            alt={product.name}
            className={styles.popupImage}
          />
          <h4>{product.name}</h4>
        </div>
        
        <div className={styles.popupButtons}>
          <button 
            className={styles.viewCartButton}
            onClick={onViewCart}
          >
            VIEW CART ({quantity})
          </button>
          <button 
            className={styles.checkoutButton}
            onClick={onCheckout}
          >
            CHECKOUT
          </button>
          <button 
            className={styles.continueButton}
            onClick={onContinueShopping}
          >
            CONTINUE SHOPPING
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default PopUpAddToCart;