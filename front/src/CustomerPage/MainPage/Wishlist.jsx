import React, { useEffect, useState } from 'react';
import styles from './Wishlist.module.css';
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
      <h2>Wishlist</h2>
      {items.length === 0 ? (
        <p>Your wishlist is empty.</p>
      ) : (
        <>
          <ul className={styles.list}>
            {items.map(id => (
              <li key={id} className={styles.item}>
                <span>{id}</span>
                <button onClick={() => removeItem(id)} className={styles.remove}>Remove</button>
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

// Render sidebars globally when this page is loaded
// (components themselves manage whether they are open)

// Add sidebars so they are accessible from this page
export const _MountSidebarsForWishlist = () => (
  <>
    <AppointmentsSidebar />
    <CartSidebar />
  </>
);
