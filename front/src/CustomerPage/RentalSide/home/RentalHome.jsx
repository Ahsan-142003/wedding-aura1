
import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { AppNavbar as Navbar } from '../../MainPage/Navbar';
import { Footer } from '../../MainPage/Footer';
import styles from './RentalHome.module.css';
import RentalGigs from './Gigs';
import CartSidebar from '../../WeddingSide/cart sidebar/cartSidebar';
import AppointmentsSidebar from '../../ParlorSide/appointment/AppointmentsSidebar';
import RentalSidebar from '../rental sidebar/RentalSidebar';
import CustomizeSidebar from '../../Customization Side/customize sidebar/CustomizeSidebar';


const RentalHome = () => {
	const scrollRef = useRef(null);
	const [rentalCategories, setRentalCategories] = useState([]);
	const [catLoading, setCatLoading] = useState(true);
	const [catError, setCatError] = useState('');

	useEffect(() => {
		const load = async () => {
			try {
				setCatLoading(true); setCatError('');
				// Load rental-specific categories with counts
				const res = await axios.get('http://localhost:5000/api/category/public/rental-categories-with-count');
				const list = Array.isArray(res.data) ? res.data : [];
				const normalized = list.map(c => ({
					name: c.name,
					subtitle: c.subtitle || '',
					img: c.imageUrl && c.imageUrl.startsWith('http') ? c.imageUrl : `http://localhost:5000${c.imageUrl || ''}`,
					items: (c.count || 0) + '+'
				}));
				setRentalCategories(normalized);
			} catch (err) {
				console.error('Failed to load rental categories', err);
				setCatError('Failed to load categories');
			} finally {
				setCatLoading(false);
			}
		};
		load();
	}, []);

	const scrollLeft = () => { if (scrollRef.current) scrollRef.current.scrollBy({ left: -320, behavior: 'smooth' }); };
	const scrollRight = () => { if (scrollRef.current) scrollRef.current.scrollBy({ left: 320, behavior: 'smooth' }); };

	return (
		<div className={styles.royalWeddingMart}>
			<Navbar />

			<section className={`${styles['hero-main']} ${styles.grandBanner}`}>
				<div className={styles.bannerOverlay}>
					<Container>
						<div className={styles.bannerContent}>
							<h1 className={styles.bannerHeading}>Rentals for Every Occasion</h1>
							<p className={styles.bannerText}>Browse curated rental collections for weddings, events and shoots</p>
							<div className={styles.bannerButtons}>
								<Button className={`${styles['cta-button']} ${styles.mainActionButton}`}>Browse Rentals</Button>
								<Button className={styles.secondaryActionButton}>List Your Rental</Button>
							</div>
						</div>
					</Container>
				</div>
			</section>

			<section className={styles.weddingCollections}>
				<Container fluid className={styles.fullWidthContainer}>
					<div className={styles.collectionsHeader}>
						<h2 className={styles.collectionsTitle}>Rental Categories</h2>
						<h3 className={styles.collectionsSubtitle}>Find the perfect rental category</h3>
						<div className={styles.headerDivider}></div>
					</div>

					<div className={styles.carouselContainer}>
						<button className={`${styles.scrollButton} ${styles.scrollLeft}`} onClick={scrollLeft}>&lt;</button>
						<div className={styles.categoriesScroll} ref={scrollRef}>
							{catLoading ? (
								<div className={styles.loadingPlaceholder}>Loading categories...</div>
							) : catError ? (
								<div className={styles.errorPlaceholder}>{catError}</div>
							) : rentalCategories.length === 0 ? (
								<div className={styles.emptyPlaceholder}>No categories found</div>
							) : (
								rentalCategories.map((category, index) => (
									<div key={index} className={styles.categoryItem}>
										<Link to={`/rental/products/${encodeURIComponent(category.name)}`} state={{ categoryImage: category.img }} className={styles.categoryLink}>
											<div className={styles.categoryImageBox}>
												<img src={category.img} alt={category.name} className={styles.categoryImage} loading="lazy" onError={(e)=>{ e.currentTarget.src='http://localhost:5000/uploads/categories/default-placeholder.png'; e.currentTarget.onerror=null; }} />
												<span className={styles.itemsBadge}>{category.items}</span>
											</div>
											<div className={styles.categoryContent}>
												<h4 className={styles.categoryName}>{category.name}</h4>
												<p className={styles.categorySubtitle}>{category.subtitle}</p>
												<div className={styles.categoryDivider}></div>
											</div>
										</Link>
									</div>
								))
							)}
						</div>
						<button className={`${styles.scrollButton} ${styles.scrollRight}`} onClick={scrollRight}>&gt;</button>
					</div>
				</Container>
			</section>

			<section className={styles.featuredProductsSection}>
				<Container fluid className={styles.wide1400Container}>
					<div className={styles.sectionHeaderWithLink}>
						<div className={styles.collectionsHeader}>
							<h2 className={styles.collectionsTitle}>Featured Rentals</h2>
							<h3 className={styles.collectionsSubtitle}>Top-rated and popular rentals</h3>
							<div className={styles.headerDivider}></div>
						</div>
					</div>
					<RentalGigs />
				</Container>
			</section>

			<br />
			<br />
			<Footer />
			<AppointmentsSidebar />
			<CartSidebar />
			<RentalSidebar />
			<CustomizeSidebar />
		</div>
	);
};

export default RentalHome;
