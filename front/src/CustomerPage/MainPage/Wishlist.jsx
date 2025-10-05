import React, { useEffect, useState } from 'react';
import styles from './Wishlist.module.css';
import { FiHeart, FiTrash2 } from 'react-icons/fi';
import AppointmentsSidebar from '../ParlorSide/appointment/AppointmentsSidebar';
import CartSidebar from '../WeddingSide/cart sidebar/cartSidebar';
import { AppNavbar as Navbar } from './Navbar';
import { Footer } from './Footer';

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
    <>
      <Navbar />
      <main className={styles.wishlistContainer}>
        <div className={styles.wishlistHeader}>
          <FiHeart className={styles.wishlistIcon} />
          <h2 className={styles.wishlistTitle}>My Wishlist</h2>
        </div>

        {items.length === 0 ? (
          <p className={styles.emptyMessage}>Your wishlist is empty ✨</p>
        ) : (
          <>
            <ul className={styles.itemList}>
              {items.map(id => (
                <li key={id} className={styles.itemCard}>
                  <div className={styles.itemInfo}>
                    <span className={styles.itemText}>{id}</span>
                  </div>
                  <button onClick={() => removeItem(id)} className={styles.removeBtn}>
                    <FiTrash2 size={16} /> Remove
                  </button>
                </li>
              ))}
            </ul>
            <button onClick={clearAll} className={styles.clearBtn}>Clear Wishlist</button>
          </>
        )}
      </main>

      {/* Global sidebars */}
      <AppointmentsSidebar />
      <CartSidebar />

      <Footer />
    </>
  );
};

export default Wishlist;
