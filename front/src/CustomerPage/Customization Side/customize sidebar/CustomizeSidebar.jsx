import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSettings } from 'react-icons/fi';
import styles from './CustomizeSidebar.module.css';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';

// Sidebar showing user's customization items (fetched from /api/customize)
// Props: openDefault (bool) to start open when routed directly.
const CustomizeSidebar = ({ openDefault = false }) => {
  const [isOpen, setIsOpen] = useState(openDefault);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const navigate = useNavigate();

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/api/customize`);
      if (response.ok) {
        const data = await response.json();
        setItems(Array.isArray(data) ? data : []);
      } else {
        console.warn('Customize fetch failed status:', response.status);
      }
    } catch (err) {
      console.error('Error fetching customization items:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) fetchItems();
  }, [isOpen, fetchItems]);

  // Sync with system dark mode (same behavior as ViewProductDetails/ViewCustomizeDetails)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDarkTheme(media.matches);
    const handler = (e) => setIsDarkTheme(e.matches);
    if (media.addEventListener) media.addEventListener('change', handler);
    else if (media.addListener) media.addListener(handler); // Safari fallback
    return () => {
      if (media.removeEventListener) media.removeEventListener('change', handler);
      else if (media.removeListener) media.removeListener(handler);
    };
  }, []);

  // Allow external triggers: window.dispatchEvent(new Event('customizeSidebar:open'));
  useEffect(() => {
    const openHandler = () => setIsOpen(true);
    window.addEventListener('customizeSidebar:open', openHandler);
    return () => window.removeEventListener('customizeSidebar:open', openHandler);
  }, []);

  // Refresh signal
  useEffect(() => {
    fetchItems();
    const refreshHandler = () => fetchItems();
    window.addEventListener('customizeSidebar:refresh', refreshHandler);
    return () => window.removeEventListener('customizeSidebar:refresh', refreshHandler);
  }, [fetchItems]);

  const toggleSidebar = () => setIsOpen(p => !p);

  const handleViewDetails = (item) => {
    if (!item?._id) return;
    navigate(`/customize-details/${item._id}`);
  };

  const count = items.length;

  return (
    <div className={isDarkTheme ? styles.darkTheme : undefined}>
      {!isOpen && (
        <button
          type="button"
          className={styles.customizeTrigger}
          onClick={toggleSidebar}
          aria-label={`Open customization panel, ${count} item${count === 1 ? '' : 's'}`}
        >
          <FiSettings className={styles.customizeTriggerIcon} />
          <span className={styles.customizeTriggerText}>Customize ({count})</span>
        </button>
      )}

      {isOpen && (
        <div className={`${styles.customizePanelLeft} ${isOpen ? styles.customizePanelOpen : ''}`}>
          <button
            className={styles.customizeCloseBtn}
            onClick={toggleSidebar}
            aria-label="Close customization panel"
          >
            ×
          </button>

            <div className={styles.customizeHeader}>
              <h3 className={styles.customizeTitle}>Customization Items</h3>
              <p className={styles.customizeSubtitle}>Browse tailored products & quick view</p>
            </div>

            {loading ? (
              <div className={styles.customizeLoading}>
                <div className={styles.customizeSpinner}></div>
                <p>Loading items...</p>
              </div>
            ) : count === 0 ? (
              <div className={styles.customizeEmpty}>
                <div className={styles.customizeEmptyIcon}>🧵</div>
                <p className={styles.customizeEmptyText}>No customization items yet</p>
                <button
                  type="button"
                  className={styles.customizePrimaryBtn}
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/customization/home');
                  }}
                >
                  Explore Customization
                </button>
              </div>
            ) : (
              <div className={styles.customizeListContainer}>
                <div className={styles.customizeList}>
                  {items.map(it => (
                    <div key={it._id} className={styles.customizeCard}>
                      <div className={styles.customizeCardHeader}>
                        <h4 className={styles.customizeName}>{it.name || 'Untitled Item'}</h4>
                        {it.category && (
                          <span className={styles.customizeTag}>{it.category}</span>
                        )}
                      </div>
                      <div className={styles.customizeDetails}>
                        <div className={styles.customizeDetailItem}>
                          <span className={styles.customizeDetailLabel}>Price</span>
                          <span className={styles.customizeDetailValue}>Rs. {it.price ?? it.basePrice ?? '—'}</span>
                        </div>
                        <div className={styles.customizeDetailItem}>
                          <span className={styles.customizeDetailLabel}>Gender</span>
                          <span className={styles.customizeDetailValue}>{it.gender || 'Both'}</span>
                        </div>
                        <div className={styles.customizeDetailItem}>
                          <span className={styles.customizeDetailLabel}>Colors</span>
                          <span className={styles.customizeDetailValue}>{Array.isArray(it.availableColors) && it.availableColors.length ? it.availableColors.slice(0,3).join(', ') + (it.availableColors.length>3 ? '…' : '') : '—'}</span>
                        </div>
                        <div className={styles.customizeDetailItem}>
                          <span className={styles.customizeDetailLabel}>Sizes</span>
                          <span className={styles.customizeDetailValue}>{Array.isArray(it.availableSizes) && it.availableSizes.length ? it.availableSizes.slice(0,4).join(', ') + (it.availableSizes.length>4 ? '…' : '') : (it.customSize || '—')}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={styles.customizeViewBtn}
                        onClick={() => handleViewDetails(it)}
                      >
                        View Details
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>
      )}
    </div>
  );
};

export default CustomizeSidebar;
