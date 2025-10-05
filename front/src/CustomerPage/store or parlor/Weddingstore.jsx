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
				// 1) basic vendor
				const vRes = await axios.get(`http://localhost:5000/api/vendor/${vendorId}`);
				const vendorBasic = vRes.data && vRes.data.vendor ? vRes.data.vendor : vRes.data;

				// 2) vendor details (to get shopName/profile images)
				let vendorDetails = null;
				if (vendorBasic && vendorBasic.email) {
					try {
						const dRes = await axios.get(`http://localhost:5000/api/vendor/details/${encodeURIComponent(vendorBasic.email)}`);
						vendorDetails = dRes.data && dRes.data.vendor ? dRes.data.vendor : dRes.data;
					} catch (err) {
						vendorDetails = vendorBasic;
					}
				} else {
					vendorDetails = vendorBasic;
				}

				if (mounted) setFetchedVendor(vendorDetails || vendorBasic || null);

				// 3) products for vendor
				try {
					const pRes = await axios.get(`http://localhost:5000/api/products?vendorId=${vendorId}`);
					const prodList = Array.isArray(pRes.data) ? pRes.data : [];
					// normalize image urls
					const prods = prodList.map(p => ({ ...p, image: toImageUrl(p.image) }));
					if (mounted) setFetchedProducts(prods);
				} catch (err) {
					if (mounted) setFetchedProducts([]);
				}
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
	const displayShopName = v ? (v.shopName || `${v.firstName || ''} ${v.lastName || ''}`.trim() || 'Store') : 'Store';

	return (
		<div className={styles.storePage}>
			<header className={styles.cover} style={{ backgroundImage: `url(${v.imageUrls?.profilePicture || '/images/store-cover-placeholder.jpg'})` }}>
				<div className={styles.overlay} />
				<div className={styles.headerContent}>
					<div className={styles.shopInfo}>
						<h1 className={styles.shopName}>{v.shopName}</h1>
						<p className={styles.shopTag}>{v.city || v.address}</p>
					</div>
					<div className={styles.actions}>
						<button className={styles.contactBtn} onClick={() => alert('Contact action (UI demo)')}>Contact Shop</button>
					</div>
				</div>
			</header>

			<main className={styles.main}>
				<section className={styles.productsSection}>
					<h2 className={styles.sectionTitle}>Products</h2>
					<div className={styles.grid}>
						{items.map(p => (
							<article key={p._id} className={styles.card}>
								<div className={styles.cardImage} style={{ backgroundImage: `url(${p.image || '/images/product-placeholder.jpg'})` }} />
								<div className={styles.cardBody}>
									<h3 className={styles.cardTitle}>{p.name}</h3>
									<p className={styles.cardPrice}>Rs {typeof p.price === 'number' ? p.price.toLocaleString() : p.price}</p>
									<p className={styles.cardLocation}>{p.location}</p>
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

