import React, { useEffect, useState } from 'react';
import axios from 'axios';
import styles from './FollowingShops.module.css';
import { useNavigate } from 'react-router-dom';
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
        const token = localStorage.getItem('token');
        if (!token) {
          // not logged in
          setShops([]);
          setLoading(false);
          return;
        }

        // decode token to get user id (fallback)
        let uid = null;
        try {
          const parts = token.split('.');
          if (parts.length >= 2) {
            const payload = JSON.parse(atob(parts[1]));
            uid = payload.id || payload.userId || payload.sub;
          }
        } catch (e) { /* ignore */ }

        if (!uid) {
          // try to fetch token user from server
          const me = await axios.get('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } }).catch(()=>null);
          uid = me?.data?.id || me?.data?._id || null;
        }

        if (!uid) {
          setShops([]);
          setLoading(false);
          return;
        }

        // Fetch current user to get followedVendors
        const userRes = await axios.get(`http://localhost:5000/api/auth/user/${uid}`, { headers: { Authorization: `Bearer ${token}` } });
        const followed = Array.isArray(userRes.data?.followedVendors) ? userRes.data.followedVendors : [];

        if (followed.length === 0) {
          setShops([]);
          setLoading(false);
          return;
        }

        // Fetch vendor details for each followed id
        const promises = followed.map(id => axios.get(`http://localhost:5000/api/vendor/details/id/${id}`).then(r => r.data).catch(() => null));
        const results = await Promise.all(promises);
        const vendorDetails = results.filter(Boolean).map(v => (typeof v.vendor === 'object' ? v.vendor : v));
        setShops(vendorDetails);
      } catch (err) {
        console.error('Failed loading following shops', err?.response?.data || err.message || err);
        setError('Could not load the shops you follow.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  // Split shops by role (wedding first, parlor second)
  const weddingShops = shops.filter(s => {
    const r = (s.role || s.roleName || '').toString().toLowerCase();
    return r.includes('wedding') || r.includes('bridal') || (!r && (s.shopName && s.shopName.toLowerCase().includes('wedding')));
  });
  const parlorShops = shops.filter(s => {
    const r = (s.role || s.roleName || '').toString().toLowerCase();
    return r.includes('parlor') || r.includes('salon') || (!r && !weddingShops.includes(s));
  });

  const getStorePath = (shop) => {
    const r = (shop.role || shop.roleName || '').toString().toLowerCase();
    if (r.includes('parlor') || r.includes('salon')) return `/parlor/store/${shop._id}`;
    return `/wedding/store/${shop._id}`;
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <main className={styles.container}>
        
        {loading ? (
          <div className={styles.loading}>Loading...</div>
        ) : error ? (
          <div className={styles.error}>{error}</div>
        ) : shops.length === 0 ? (
          <div className={styles.empty}>You are not following any shops yet.</div>
        ) : (
          <>
            <h2 className={styles.sectionTitle}>Wedding Shops</h2>
            {weddingShops.length === 0 ? (
              <div className={styles.emptySmall}>No Wedding shops followed.</div>
            ) : (
              <div className={styles.grid}>
                {weddingShops.map(shop => (
                  <div key={shop._id} className={styles.card} onClick={() => navigate(getStorePath(shop))}>
                    <div className={styles.imageWrap}>
                      <img src={shop.imageUrls?.profilePicture || shop.profilePicture || '/profile.png'} alt={shop.shopName || shop.firstName} />
                    </div>
                    <div className={styles.info}>
                      <h3 className={styles.name}>{shop.shopName || `${shop.firstName || ''} ${shop.lastName || ''}`.trim()}</h3>
                      <p className={styles.city}>{shop.city || shop.address || '—'}</p>
                      <div className={styles.meta}>
                        <span className={styles.followers}>{typeof shop.followersCount === 'number' ? `${shop.followersCount} followers` : '— followers'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <br />

            <h2 className={styles.sectionTitle}>Parlor Shops</h2>
            {parlorShops.length === 0 ? (
              <div className={styles.emptySmall}>No Parlor shops followed.</div>
            ) : (
              <div className={styles.grid}>
                {parlorShops.map(shop => (
                  <div key={shop._id} className={styles.card} onClick={() => navigate(getStorePath(shop))}>
                    <div className={styles.imageWrap}>
                      <img src={shop.imageUrls?.profilePicture || shop.profilePicture || '/profile.png'} alt={shop.shopName || shop.firstName} />
                    </div>
                    <div className={styles.info}>
                      <h3 className={styles.name}>{shop.shopName || `${shop.firstName || ''} ${shop.lastName || ''}`.trim()}</h3>
                      <p className={styles.city}>{shop.city || shop.address || '—'}</p>
                      <div className={styles.meta}>
                        <span className={styles.followers}>{typeof shop.followersCount === 'number' ? `${shop.followersCount} followers` : '— followers'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default FollowingShops;
