import React, { useEffect, useState } from 'react';
import styles from './Wishlist.module.css';
import { FiHeart, FiTrash2 } from 'react-icons/fi';
import AppointmentsSidebar from '../ParlorSide/appointment/AppointmentsSidebar';
import CartSidebar from '../WeddingSide/cart sidebar/cartSidebar';

const Wishlist = () => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const raw = localStorage.getItem('wishlist');
    try {
      const arr = raw ? JSON.parse(raw) : [];
      setItems(Array.isArray(arr) ? arr : []);
    } catch {
      setItems([]);
    }
  }, []);

  const removeItem = (id) => {
    const updated = items.filter(x => x !== id);
    setItems(updated);
    localStorage.setItem('wishlist', JSON.stringify(updated));
    window.dispatchEvent(new Event('wishlistUpdated'));
  };

  const clearAll = () => {
    setItems([]);
    localStorage.removeItem('wishlist');
    window.dispatchEvent(new Event('wishlistUpdated'));
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
  <FiHeart className={styles.icon} />
        <h2>My Wishlist</h2>
      </div>

      {items.length === 0 ? (
        <p className={styles.empty}>Your wishlist is empty ✨</p>
      ) : (
        <>
          <ul className={styles.list}>
            {items.map(id => (
              <li key={id} className={styles.item}>
                <div className={styles.itemInfo}>
                  <span className={styles.itemText}>{id}</span>
                </div>
                <button onClick={() => removeItem(id)} className={styles.remove}>
                  <FiTrash2 size={16} /> Remove
                </button>
              </li>
            ))}
          </ul>
          <button onClick={clearAll} className={styles.clear}>Clear Wishlist</button>
        </>
      )}
    </div>
  );
};

export default Wishlist;

// Global sidebars
export const _MountSidebarsForWishlist = () => (
  <>
    <AppointmentsSidebar />
    <CartSidebar />
  </>
);
