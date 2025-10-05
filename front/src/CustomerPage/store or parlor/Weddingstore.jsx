import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import styles from './Weddingstore.module.css';

/**
 * Presentational Weddingstore component
 * Props:
 * - vendor: { shopName, city, address, imageUrls: { profilePicture } }
 * - products: array of { _id, name, price, image, location }
 * - onViewProduct(productId) optional callback when clicking View
 */
const Weddingstore = ({ vendor = null, products = [], onViewProduct }) => {
	const { vendorId } = useParams();
	const [fetchedVendor, setFetchedVendor] = useState(null);
	const [fetchedProducts, setFetchedProducts] = useState([]);
	const [loading, setLoading] = useState(false);

	// helper to convert backend image paths to full URL
	const toImageUrl = (path) => {
		if (!path) return '';
		const raw = String(path);
		if (/^https?:\/\//i.test(raw)) return raw;
		let normalized = raw.replace(/\\/g, '/').replace(/^backend\//i, '');
		if (!normalized.startsWith('/')) normalized = '/' + normalized;
		return `http://localhost:5000${normalized}`;
	};

	// If vendor prop not passed and route param present, fetch vendor and products
	useEffect(() => {
		let mounted = true;
		if (vendor || !vendorId) return;
		setLoading(true);
		const fetchStore = async () => {
			try {
				// 1) Try to fetch basic vendor. If not found, try vendor details by id fallback
				let vendorBasic = null;
				let vendorDetails = null;
				try {
					const vRes = await axios.get(`http://localhost:5000/api/vendor/${vendorId}`);
					vendorBasic = vRes.data && vRes.data.vendor ? vRes.data.vendor : vRes.data;
				} catch (err) {
					if (err.response && err.response.status === 404) {
						// try to get VendorDetails by id (we added this endpoint on the backend)
						try {
							const dById = await axios.get(`http://localhost:5000/api/vendor/details/id/${vendorId}`);
							vendorDetails = dById.data && dById.data.vendor ? dById.data.vendor : dById.data;
							if (mounted) setFetchedVendor(vendorDetails);
						} catch (err2) {
							console.warn('Vendor not found by id or details by id also failed', err2?.response?.status || err2.message);
						}
					} else {
						console.error('Failed loading vendor basic:', err.message || err);
					}
				}

				// If we have vendorBasic, try to enrich with vendor details by email
				if (vendorBasic && vendorBasic.email) {
					try {
						const dRes = await axios.get(`http://localhost:5000/api/vendor/details/${encodeURIComponent(vendorBasic.email)}`);
						vendorDetails = dRes.data && dRes.data.vendor ? dRes.data.vendor : dRes.data;
						if (mounted && vendorDetails) setFetchedVendor(vendorDetails);
					} catch (err) {
						// no details by email; we'll proceed with basic
						console.debug('Vendor details by email not found, using vendor basic');
						if (mounted) setFetchedVendor(vendorBasic);
					}
				}

				// 3) products for vendor (try direct vendorId first)
				let prods = [];
				try {
					const pRes = await axios.get(`http://localhost:5000/api/products?vendorId=${vendorId}`);
					prods = Array.isArray(pRes.data) ? pRes.data : [];
				} catch (err) {
					console.warn('Error fetching products by vendorId:', err?.response?.status || err.message);
				}

				// If no products found and we have vendorDetails with email, try resolving Vendor._id by email then fetch products
				if ((!prods || prods.length === 0) && vendorDetails?.email) {
					try {
						const vb = await axios.get(`http://localhost:5000/api/vendor/email/${encodeURIComponent(vendorDetails.email)}`);
						const vendorRecord = vb.data && vb.data.vendor ? vb.data.vendor : vb.data;
						if (vendorRecord && vendorRecord._id) {
							const pRes2 = await axios.get(`http://localhost:5000/api/products?vendorId=${vendorRecord._id}`);
							prods = Array.isArray(pRes2.data) ? pRes2.data : [];
						}
					} catch (err) {
						console.warn('Fallback fetch by vendor email failed:', err?.response?.status || err.message);
					}
				}

				// normalize image urls
				const prodsNormalized = (prods || []).map(p => ({ ...p, image: toImageUrl(p.image) }));
				if (mounted) setFetchedProducts(prodsNormalized);
			} catch (err) {
				console.error('Failed to load store:', err);
				if (mounted) {
					setFetchedVendor(null);
					setFetchedProducts([]);
				}
			} finally {
				if (mounted) setLoading(false);
			}
		};

		fetchStore();
		return () => { mounted = false; };
	}, [vendor, vendorId]);

	// If parent passed products, prefer them; otherwise use fetchedProducts
	const effectiveProducts = (products && products.length > 0) ? products : fetchedProducts;
	// If parent passed vendor, prefer it; otherwise use fetchedVendor
	const effectiveVendor = vendor || fetchedVendor;

	// If still loading and no data, show a simple loading state
	if (loading && !effectiveVendor && (!effectiveProducts || effectiveProducts.length === 0)) {
		return <div style={{ padding: 40 }}>Loading store...</div>;
	}

	// If no vendor found at all, fall back to placeholders (existing behavior)
	// If no vendor/products passed, show polished placeholders
	const sampleVendor = {
		shopName: 'Elegant Wedding Shop',
		city: 'Lahore',
		address: 'Mall Road, Lahore',
		imageUrls: { profilePicture: '/images/store-cover-placeholder.jpg' }
	};

	const sampleProducts = [
		{ _id: 'p1', name: 'Bridal Bouquet', price: 2500, image: '/images/product-placeholder.jpg', location: 'Lahore' },
		{ _id: 'p2', name: 'Groom Tuxedo', price: 12000, image: '/images/product-placeholder.jpg', location: 'Lahore' },
		{ _id: 'p3', name: 'Decor Package', price: 45000, image: '/images/product-placeholder.jpg', location: 'Lahore' }
	];

	const v = effectiveVendor || sampleVendor;
	const items = (effectiveProducts && effectiveProducts.length > 0) ? effectiveProducts : sampleProducts;

	// compute display values (handle vendorDetails shape where profilePicture may be in imageUrls)
	const coverImage = (v && (v.imageUrls?.profilePicture || v.profilePicture)) ? (v.imageUrls?.profilePicture || toImageUrl(v.profilePicture)) : '/images/store-cover-placeholder.jpg';
	const rawShopName = v ? (v.shopName || `${v.firstName || ''} ${v.lastName || ''}`.trim() || 'Store') : 'Store';

	// format shop name to look professional
	const formatShopName = (s) => {
		if (!s) return 'Store';
		s = String(s).trim();
		// handle simple 'drmian' -> 'Dr. Mian'
		const drConcat = s.match(/^\s*dr([A-Za-z].*)$/i);
		if (drConcat) {
			const rest = drConcat[1].replace(/([A-Z])/g, ' $1').trim();
			return 'Dr. ' + rest.split(/\s+/).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
		}
		// title case
		return s.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
	};

	const prettyShopName = formatShopName(rawShopName);

	return (
		<div className={styles.storePage}>
			<header className={styles.cover} style={{ backgroundImage: `url(${coverImage})` }}>
				<div className={styles.overlay} />
				<div className={styles.headerInner}>
					<div className={styles.leftMeta}>
						<img className={styles.avatar} src={v.imageUrls?.profilePicture || toImageUrl(v.profilePicture) || '/images/store-avatar-placeholder.png'} alt={prettyShopName} />
						<div className={styles.shopText}>
							<h1 className={styles.shopName}>{prettyShopName}</h1>
							<p className={styles.shopTag}>{v.city || v.address}</p>
							{v.description && <p className={styles.shopDesc}>{v.description}</p>}
						</div>
					</div>
					<div className={styles.rightMeta}>
						<div className={styles.contactActions}>
							<button className={styles.followBtn} onClick={() => alert('Followed (demo)')}>Follow</button>
							<button className={styles.messageBtn} onClick={() => alert('Message sent (demo)')}>Message</button>
						</div>
						<div className={styles.contactInfo}>
							{v.phone && <div className={styles.contactRow}>📞 <a href={`tel:${v.phone}`} className={styles.contactLink}>{v.phone}</a></div>}
							{v.email && <div className={styles.contactRow}>✉️ <a href={`mailto:${v.email}`} className={styles.contactLink}>{v.email}</a></div>}
							<div className={styles.contactRow}>📍 {v.city || v.address || '—'}</div>
						</div>
					</div>
				</div>
			</header>

			<main className={styles.main}>
				<section className={styles.productsSection}>
					<div className={styles.productsHeader}>
						<h2 className={styles.sectionTitle}>Products</h2>
						<div className={styles.productsCount}>{items.length} items</div>
					</div>
					<div className={styles.grid}>
						{items.map(p => (
							<article key={p._id} className={styles.card}>
								<div className={styles.cardImage} style={{ backgroundImage: `url(${p.image || '/images/product-placeholder.jpg'})` }}>
									<div className={styles.cardOverlay}>
										<button className={styles.iconBtn} onClick={() => onViewProduct ? onViewProduct(p._id) : alert('View product: ' + p._id)}>Quick View</button>
										<button className={styles.iconBtn} onClick={() => alert('Added to cart (demo)')}>Add to Cart</button>
									</div>
								</div>
								<div className={styles.cardBody}>
									<h3 className={styles.cardTitle}>{p.name}</h3>
									<div className={styles.priceRow}>
										<div className={styles.cardPrice}>Rs {typeof p.price === 'number' ? p.price.toLocaleString() : p.price}</div>
									</div>
									<div className={styles.cardMeta}>
										<div className={styles.cardLocation}>{p.location}</div>
										<div className={styles.cardRating}>⭐️ 4.4</div>
									</div>
									<div className={styles.cardFooter}>
										<button className={styles.viewBtn} onClick={() => onViewProduct ? onViewProduct(p._id) : alert('View product: ' + p._id)}>View</button>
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

export default Weddingstore;

