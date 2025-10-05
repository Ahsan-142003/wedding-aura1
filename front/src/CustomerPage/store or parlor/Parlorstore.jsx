import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import styles from './Weddingstore.module.css';

const toImageUrl = (path) => {
  if (!path) return '';
  const raw = String(path);
  if (/^https?:\/\//i.test(raw)) return raw;
  let normalized = raw.replace(/\\/g, '/').replace(/^backend\//i, '');
  if (!normalized.startsWith('/')) normalized = '/' + normalized;
  return `http://localhost:5000${normalized}`;
};

const formatShopName = (s) => {
  if (!s) return 'Parlor';
  const str = String(s).trim().replace(/\s+/g, ' ');
  return str.split(/[-\s]+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
};

const Parlorstore = () => {
  const { vendorId } = useParams();
  const [vendor, setVendor] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    if (!vendorId) return;
    setLoading(true);
    const load = async () => {
      try {
        let vendorBasic = null;
        let vendorDetails = null;
        // try vendor basic
        try {
          const vRes = await axios.get(`http://localhost:5000/api/vendor/${vendorId}`);
          vendorBasic = vRes.data && vRes.data.vendor ? vRes.data.vendor : vRes.data;
        } catch (err) {
          // if 404, we'll try details by id
          if (!(err.response && err.response.status === 404)) console.warn('vendor basic error', err.message || err);
        }

        // try vendor details by id if basic missing
        if (!vendorBasic) {
          try {
            const dRes = await axios.get(`http://localhost:5000/api/vendor/details/id/${vendorId}`);
            vendorDetails = dRes.data && dRes.data.vendor ? dRes.data.vendor : dRes.data;
          } catch (err) {
            console.warn('vendor details by id failed', err?.message || err);
          }
        }

        // if we have basic, try fetch details by email for richer info
        if (vendorBasic && vendorBasic.email) {
          try {
            const dByEmail = await axios.get(`http://localhost:5000/api/vendor/details/${encodeURIComponent(vendorBasic.email)}`);
            vendorDetails = dByEmail.data && dByEmail.data.vendor ? dByEmail.data.vendor : dByEmail.data;
          } catch (err) {
            // ignore, we will use basic
          }
        }

        const effectiveVendor = vendorDetails || vendorBasic;
        if (mounted) setVendor(effectiveVendor || null);

        // fetch services by vendorId (try vendorId param first)
        let sv = [];
        try {
          const sRes = await axios.get(`http://localhost:5000/api/services?vendorId=${vendorId}`);
          sv = Array.isArray(sRes.data) ? sRes.data : [];
        } catch (err) {
          console.warn('services fetch by vendorId failed', err?.message || err);
        }

        // fallback: if services empty and we have vendorDetails.email, try looking up vendor by email to get correct _id
        if ((!sv || sv.length === 0) && (effectiveVendor && effectiveVendor.email)) {
          try {
            const vb = await axios.get(`http://localhost:5000/api/vendor/email/${encodeURIComponent(effectiveVendor.email)}`);
            const vendorRecord = vb.data && vb.data.vendor ? vb.data.vendor : vb.data;
            if (vendorRecord && vendorRecord._id) {
              const s2 = await axios.get(`http://localhost:5000/api/services?vendorId=${vendorRecord._id}`);
              sv = Array.isArray(s2.data) ? s2.data : [];
            }
          } catch (err) {
            console.warn('services fallback by email failed', err?.message || err);
          }
        }

        const svNormalized = (sv || []).map(s => ({ ...s, image: toImageUrl(s.image) }));
        if (mounted) setServices(svNormalized);
      } catch (err) {
        if (mounted) setError(err.message || 'Failed to load store');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [vendorId]);

  if (!vendorId) return <div className={styles.empty}>No vendor selected.</div>;
  if (loading) return <div className={styles.loader}>Loading parlor...</div>;
  if (error) return <div className={styles.error}>{error}</div>;

  const v = vendor || { shopName: 'Parlor', city: '', description: '', imageUrls: {} };
  const prettyName = formatShopName(v.shopName || `${v.firstName || ''} ${v.lastName || ''}`.trim() || 'Parlor');
  const coverImage = v?.imageUrls?.profilePicture ? toImageUrl(v.imageUrls.profilePicture) : toImageUrl(v.profilePicture) || '/images/store-cover-placeholder.jpg';

  return (
    <div className={styles.storePage}>
      <header className={styles.cover} style={{ backgroundImage: `url(${coverImage})` }}>
        <div className={styles.overlay} />
        <div className={styles.headerContent}>
          <div className={styles.shopMeta}>
            <img className={styles.avatar} src={v?.imageUrls?.profilePicture || toImageUrl(v.profilePicture) || '/images/store-avatar-placeholder.png'} alt={prettyName} />
            <div className={styles.shopText}>
              <h1 className={styles.shopName}>{prettyName}</h1>
              <p className={styles.shopTag}>{v.city || v.address}</p>
              {v.description && <p className={styles.shopDesc}>{v.description}</p>}
            </div>
          </div>

          <div className={styles.shopContactBox}>
            <div className={styles.contactRow}><strong>Contact</strong></div>
            {v.phone && <div className={styles.contactRow}>📞 <a href={`tel:${v.phone}`} className={styles.contactLink}>{v.phone}</a></div>}
            {v.email && <div className={styles.contactRow}>✉️ <a href={`mailto:${v.email}`} className={styles.contactLink}>{v.email}</a></div>}
            <div className={styles.contactRow}>📍 {v.city || v.address || '—'}</div>
            <div className={styles.contactActions} style={{ marginTop: 10 }}>
              <button className={styles.contactBtn} onClick={() => alert('Contact (demo)')}>Contact</button>
              <button className={styles.followBtn} onClick={() => alert('Followed (demo)')}>Follow</button>
            </div>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <section>
          <div className={styles.productsHeader}>
            <h2 className={styles.sectionTitle}>Services</h2>
            <div className={styles.productsCount}>{services.length} service{services.length !== 1 ? 's' : ''}</div>
          </div>

          <div className={styles.grid}>
            {services.length === 0 && <div className={styles.empty}>This parlor has not added services yet.</div>}
            {services.map(s => (
              <article key={s._id} className={styles.card}>
                <div className={styles.cardImage} style={{ backgroundImage: `url(${s.image || '/images/service-placeholder.jpg'})` }} />
                <div className={styles.cardBody}>
                  <h3 className={styles.cardTitle}>{s.name || s.title || 'Service'}</h3>
                  {s.duration && <div className={styles.cardLocation}>Duration: {s.duration}</div>}
                  {s.price !== undefined && <div className={styles.cardPrice}>Rs {typeof s.price === 'number' ? s.price.toLocaleString() : s.price}</div>}
                  {s.shortDescription && <p style={{ marginTop: 8, color: '#555' }}>{s.shortDescription}</p>}
                  <div className={styles.cardFooter}>
                    <div />
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className={styles.viewBtn} onClick={() => alert('View service: ' + s._id)}>View</button>
                      <button className={styles.followBtn} onClick={() => alert('Book demo for: ' + (s.name || s.title))}>Book</button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Parlorstore;
