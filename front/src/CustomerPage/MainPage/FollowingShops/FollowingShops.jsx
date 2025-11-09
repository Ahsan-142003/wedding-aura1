import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import styles from './FollowingShops.module.css';

import { AppNavbar as Navbar } from '../Navbar';
import { Footer } from '../Footer';

const FollowingShops = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [shops, setShops] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = sessionStorage.getItem('token');
        if (!token) {
          setShops([]);
          setLoading(false);
          return;
        }

        // decode token to get user id
        let uid = null;
        try {
          const parts = token.split('.');
          if (parts.length >= 2) {
            const payload = JSON.parse(atob(parts[1]));
            uid = payload.id || payload.userId || payload.sub;
          }
        } catch (e) { /* ignore */ }

        if (!uid) {
          const me = await axios.get('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } }).catch(()=>null);
          uid = me?.data?.id || me?.data?._id || null;
        }

        if (!uid) {
          setShops([]);
          setLoading(false);
          return;
        }

        // Fetch current user to get followedVendors
        const userRes = await axios.get(`http://localhost:5000/api/auth/user/${uid}`, { 
          headers: { Authorization: `Bearer ${token}` } 
        });
        const followed = Array.isArray(userRes.data?.followedVendors) ? userRes.data.followedVendors : [];

        if (followed.length === 0) {
          setShops([]);
          setLoading(false);
          return;
        }

        // Fetch vendor details for each followed id
        const promises = followed.map(id => 
          axios.get(`http://localhost:5000/api/vendor/details/id/${id}`)
            .then(r => r.data)
            .catch(() => null)
        );
        const results = await Promise.all(promises);
        const vendorDetails = results
          .filter(Boolean)
          .map(v => (typeof v.vendor === 'object' ? v.vendor : v))
          .filter(v => v && v._id); // Filter out invalid vendors

        setShops(vendorDetails);
      } catch (err) {
        console.error('Failed loading following shops', err?.response?.data || err.message || err);
        setError('Could not load the shops you follow. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  // Helper to convert backend image paths to full URL
  const toImageUrl = (path) => {
    if (!path) return '/profile.png';
    const raw = String(path);
    if (/^https?:\/\//i.test(raw)) return raw;
    let normalized = raw.replace(/\\/g, '/').replace(/^backend\//i, '');
    if (!normalized.startsWith('/')) normalized = '/' + normalized;
    return `http://localhost:5000${normalized}`;
  };

  // Split shops by role
  const weddingShops = shops.filter(s => {
    const r = (s.role || s.roleName || '').toString().toLowerCase();
    return r.includes('wedding') || r.includes('bridal') || 
           (s.shopName && s.shopName.toLowerCase().includes('wedding')) ||
           (!r && !s.role && !s.roleName);
  });

  const parlorShops = shops.filter(s => {
    const r = (s.role || s.roleName || '').toString().toLowerCase();
    return r.includes('parlor') || r.includes('salon') || r.includes('beauty') ||
           (s.shopName && s.shopName.toLowerCase().match(/parlor|salon|beauty|spa/));
  });

  const getStorePath = (shop) => {
    const r = (shop.role || shop.roleName || '').toString().toLowerCase();
    if (r.includes('parlor') || r.includes('salon') || r.includes('beauty')) {
      return `/parlor/store/${shop._id}`;
    }
    return `/wedding/store/${shop._id}`;
  };

  const getRoleBadge = (shop) => {
    const r = (shop.role || shop.roleName || '').toString().toLowerCase();
    if (r.includes('parlor') || r.includes('salon') || r.includes('beauty')) {
      return { type: 'parlor', label: 'Beauty Parlor' };
    }
    return { type: 'wedding', label: 'Wedding Store' };
  };

  const formatShopName = (shop) => {
    const name = shop.shopName || `${shop.firstName || ''} ${shop.lastName || ''}`.trim();
    if (!name) return 'Unknown Shop';
    
    // Title case formatting
    return name.split(/\s+/).map(w => 
      w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
    ).join(' ');
  };

  const getFollowersCount = (shop) => {
    if (typeof shop.followersCount === 'number') return shop.followersCount;
    if (typeof shop.followers === 'number') return shop.followers;
    if (Array.isArray(shop.followers)) return shop.followers.length;
    const alt = shop.followers_count || shop.followersCount;
    if (typeof alt === 'string' && /^\d+$/.test(alt)) return Number(alt);
    if (typeof alt === 'number') return alt;
    return 0;
  };

  // Per-card unfollow loading set
  const [unfollowLoadingIds, setUnfollowLoadingIds] = useState(new Set());

  const handleUnfollow = async (e, shopId) => {
    // prevent card click navigation
    if (e && e.stopPropagation) e.stopPropagation();
    const token = sessionStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }

    if (!shopId) return;

    // prevent duplicate clicks
    setUnfollowLoadingIds(prev => {
      const next = new Set(prev);
      if (next.has(shopId)) return prev;
      next.add(shopId);
      return next;
    });

    try {
      const res = await axios.post(`http://localhost:5000/api/vendor/follow/${shopId}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      // If backend returns action 'unfollowed' remove shop from list; fallback: if followers updated, also remove
      if (res.data && (res.data.action === 'unfollowed' || res.data.action === 'removed')) {
        setShops(prev => prev.filter(s => String(s._id) !== String(shopId)));
      } else {
        // best effort: remove from list anyway (user clicked to unfollow)
        setShops(prev => prev.filter(s => String(s._id) !== String(shopId)));
      }
      // notify other parts of app
      window.dispatchEvent(new Event('followingUpdated'));
    } catch (err) {
      console.error('Unfollow failed', err?.response?.data || err.message || err);
      alert('Could not unfollow shop. Try again.');
    } finally {
      setUnfollowLoadingIds(prev => {
        const next = new Set(prev);
        next.delete(shopId);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <Navbar />
        <main className={styles.container}>
          <div className={styles.loading}>
            <div className={styles.loadingSpinner}></div>
            <h2 className={styles.emptyTitle}>Loading Your Shops</h2>
            <p className={styles.emptyDescription}>Fetching your followed stores...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Navbar />
      
      <main className={styles.container}>
        {/* Hero Section */}
        <section className={styles.heroSection}>
          <div className={styles.heroPattern} />
          <div className={styles.heroContent}>
            <div className={styles.heroIcon}>❤️</div>
            <h1 className={styles.heroTitle}>Your Favorite Shops</h1>
            <p className={styles.heroSubtitle}>
              Discover and manage all the wedding stores and beauty parlors you're following in one place
            </p>
          </div>
        </section>

        {error ? (
          <div className={styles.error}>
            <div className={styles.errorIcon}>⚠️</div>
            <h2 className={styles.errorTitle}>Oops! Something went wrong</h2>
            <p className={styles.errorDescription}>{error}</p>
            <div className={styles.actionButtons}>
              <button 
                className={styles.primaryButton}
                onClick={() => window.location.reload()}
              >
                🔄 Try Again
              </button>
              <button 
                className={styles.secondaryButton}
                onClick={() => navigate('/')}
              >
                🏠 Go Home
              </button>
            </div>
          </div>
        ) : shops.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>💔</div>
            <h2 className={styles.emptyTitle}>No Shops Followed Yet</h2>
            <p className={styles.emptyDescription}>
              You haven't followed any shops yet. Start exploring wedding stores and beauty parlors to build your favorite list!
            </p>
            <div className={styles.actionButtons}>
              <button 
                className={styles.primaryButton}
                onClick={() => navigate('/wedding/home')}
              >
                👰 Explore Wedding Stores
              </button>
              <button 
                className={styles.secondaryButton}
                onClick={() => navigate('/parlor/home')}
              >
                💅 Discover Beauty Parlors
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Wedding Shops Section */}
            <section>
              <h2 className={styles.sectionTitle}>
                👰 Wedding Stores ({weddingShops.length})
              </h2>
              {weddingShops.length === 0 ? (
                <div className={styles.emptySmall}>
                  No wedding stores followed yet. Explore our wedding collection to find your favorites!
                </div>
              ) : (
                <div className={styles.grid}>
                  {weddingShops.map(shop => {
                    const badge = getRoleBadge(shop);
                    return (
                      <div 
                        key={shop._id} 
                        className={styles.card}
                        onClick={() => navigate(getStorePath(shop))}
                      >
                        <div className={styles.imageWrap}>
                          <button
                            className={styles.unfollowPill}
                            onClick={(e) => handleUnfollow(e, shop._id)}
                            aria-label="Unfollow shop"
                          >
                            {unfollowLoadingIds.has(String(shop._id)) ? (
                              <span className={styles.unfollowSpinner} />
                            ) : (
                              'Unfollow'
                            )}
                          </button>
                          <img 
                            src={toImageUrl(shop.imageUrls?.profilePicture || shop.profilePicture)} 
                            alt={formatShopName(shop)}
                            onError={(e) => {
                              e.target.src = '/profile.png';
                            }}
                          />
                          {/* role badge removed as requested */}
                        </div>
                        <div className={styles.info}>
                          <h3 className={styles.name}>{formatShopName(shop)}</h3>
                          <p className={styles.city}>
                            {shop.city || shop.address || 'Location not specified'}
                          </p>
                          <div className={styles.meta}>
                            <span className={styles.followers}>
                              {getFollowersCount(shop)} followers
                            </span>
                            <span className={styles.rating}>
                              4.8
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Parlor Shops Section */}
            <section>
              <h2 className={styles.sectionTitle}>
                💅 Beauty Parlors ({parlorShops.length})
              </h2>
              {parlorShops.length === 0 ? (
                <div className={styles.emptySmall}>
                  No beauty parlors followed yet. Discover our beauty services to find your perfect match!
                </div>
              ) : (
                <div className={styles.grid}>
                  {parlorShops.map(shop => {
                    const badge = getRoleBadge(shop);
                    return (
                      <div 
                        key={shop._id} 
                        className={styles.card}
                        onClick={() => navigate(getStorePath(shop))}
                      >
                        <div className={styles.imageWrap}>
                          <button
                            className={styles.unfollowPill}
                            onClick={(e) => handleUnfollow(e, shop._id)}
                            aria-label="Unfollow shop"
                          >
                            {unfollowLoadingIds.has(String(shop._id)) ? (
                              <span className={styles.unfollowSpinner} />
                            ) : (
                              'Unfollow'
                            )}
                          </button>
                          <img 
                            src={toImageUrl(shop.imageUrls?.profilePicture || shop.profilePicture)} 
                            alt={formatShopName(shop)}
                            onError={(e) => {
                              e.target.src = '/profile.png';
                            }}
                          />
                          {/* role badge removed as requested */}
                        </div>
                        <div className={styles.info}>
                          <h3 className={styles.name}>{formatShopName(shop)}</h3>
                          <p className={styles.city}>
                            {shop.city || shop.address || 'Location not specified'}
                          </p>
                          <div className={styles.meta}>
                            <span className={styles.followers}>
                              {getFollowersCount(shop)} followers
                            </span>
                            <span className={styles.rating}>
                              4.9
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Quick Actions */}
            <div className={styles.actionButtons} style={{ marginTop: '60px' }}>
              <button 
                className={styles.secondaryButton}
                onClick={() => navigate('/wedding/home')}
              >
                🔍 Discover More Wedding Stores
              </button>
              <button 
                className={styles.secondaryButton}
                onClick={() => navigate('/parlor/home')}
              >
                💄 Explore More Beauty Parlors
              </button>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default FollowingShops;