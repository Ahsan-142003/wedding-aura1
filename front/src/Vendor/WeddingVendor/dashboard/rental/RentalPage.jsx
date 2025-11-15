import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../../sidebar/Sidebar';
import { useNavigate } from 'react-router-dom';
import 
{ 
	FiRefreshCw, FiPlus, 
	FiEye, FiEdit, FiTrash2, FiMapPin, 
	FiGrid, FiList, FiInbox
} from 'react-icons/fi';
import { FaMoon, FaSun } from 'react-icons/fa';

import styles from './RentalPage.module.css';

const getImageUrl = (path) => {
	if (!path) return '';
	if (path.startsWith('http')) return path;
	return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const RentalPage = () => {
	const [products, setProducts] = useState([]);
	const [filteredProducts, setFilteredProducts] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [categoryFilter, setCategoryFilter] = useState('');
	const [minPrice, setMinPrice] = useState('');
	const [maxPrice, setMaxPrice] = useState('');
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [viewMode, setViewMode] = useState('card');
	const [isDarkMode, setIsDarkMode] = useState(false);
	const navigate = useNavigate();
	// Dynamic rental categories from admin (type: rental)
	const [rentalCategories, setRentalCategories] = useState([]);
	const [catLoading, setCatLoading] = useState(false);
	const [catError, setCatError] = useState('');

	const fetchRentalCategories = async () => {
		try {
			setCatLoading(true);
			setCatError('');
			const res = await axios.get('http://localhost:5000/api/category/categories/rental');
			const sorted = (res.data || []).slice().sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
			setRentalCategories(sorted);
		} catch (err) {
			console.error('Failed to load rental categories', err);
			setCatError('Failed to load categories');
		} finally {
			setCatLoading(false);
		}
	};

	const fetchProducts = async () => {
		try {
			setIsRefreshing(true);
			setLoading(true);
			const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
			const vendorId = vendorInfo?._id;
			if (!vendorId) {
				setError('Vendor not logged in. Please log in again.');
				setLoading(false);
				setIsRefreshing(false);
				return;
			}
			// Fetch rentals from rentals collection
			const response = await axios.get(`http://localhost:5000/api/rentals?vendorId=${vendorId}`);
			setProducts(response.data);
			setFilteredProducts(response.data);
			setError(null);
		} catch (err) {
			setError('Failed to fetch rentals. Please try again.');
			console.error('Error fetching rentals:', err);
		} finally {
			setLoading(false);
			setIsRefreshing(false);
		}
	};

	useEffect(() => {
		// Apply vendor dark mode
		const saved = localStorage.getItem('vendorDarkMode');
		if (saved === 'true') {
			setIsDarkMode(true);
			document.body.classList.add('vendorDarkMode');
		} else {
			setIsDarkMode(false);
			document.body.classList.remove('vendorDarkMode');
		}

		const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
		if (!vendorInfo) {
			navigate('/vendor/login', { replace: true });
			return;
		}
		if (vendorInfo.role !== 'Wedding Shop') {
			navigate('/parlor/dashboard', { replace: true });
			return;
		}
	fetchProducts();
	fetchRentalCategories();
		// eslint-disable-next-line
	}, []);

	const toggleDarkMode = () => {
		setIsDarkMode(!isDarkMode);
		if (!isDarkMode) {
			document.body.classList.add('vendorDarkMode');
			localStorage.setItem('vendorDarkMode', 'true');
		} else {
			document.body.classList.remove('vendorDarkMode');
			localStorage.setItem('vendorDarkMode', 'false');
		}
	};

	const applyFilters = () => {
	let filtered = [...products];
    
		if (categoryFilter) {
			filtered = filtered.filter(product =>
				product.category?.toLowerCase() === categoryFilter.toLowerCase()
			);
		}
    
		if (minPrice) {
			filtered = filtered.filter(product => 
				parseFloat(product.price) >= parseFloat(minPrice))
		}
    
		if (maxPrice) {
			filtered = filtered.filter(product => 
				parseFloat(product.price) <= parseFloat(maxPrice))
		}
    
	setFilteredProducts(filtered);
	};

	const resetFilters = () => {
		setCategoryFilter('');
		setMinPrice('');
		setMaxPrice('');
	setFilteredProducts(products);
	};

	const handleDelete = async (id) => {
		if (!window.confirm('Are you sure you want to delete this rental?')) return;
		try {
			await axios.delete(`http://localhost:5000/api/rentals/${id}`);
			fetchProducts(); // Refresh the list after deletion
		} catch (err) {
			alert('Failed to delete rental. Please try again.');
		}
	};

	// Format date for display
	const formatDate = (dateString) => {
		if (!dateString) return 'Not specified';
		const date = new Date(dateString);
		return date.toLocaleDateString('en-US', { 
			year: 'numeric', 
			month: 'short', 
			day: 'numeric' 
		});
	};

	return (
		<div className={styles.containerGrid}>
			<div className={styles.sidebarWrapper}>
				<Sidebar />
			</div>
      
			<main className={styles.mainContent}>
		<div className={styles.header}>
					<div className={styles.headerLeft}>
						<h2>My Rentals</h2>
						<button 
							className={styles.refreshBtn}
			onClick={fetchProducts}
							disabled={isRefreshing}
						>
							<FiRefreshCw className={isRefreshing ? styles.refreshIconLoading : styles.refreshIcon} />
							{isRefreshing ? 'Refreshing...' : 'Refresh'}
						</button>
					</div>
          
					<div className={styles.userInfo}>
						<button 
							className={styles.themeToggle}
							onClick={toggleDarkMode}
							title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
						>
							{isDarkMode ? <FaSun /> : <FaMoon />}
						</button>
						{(() => {
							const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
							const profileUrl = vendorInfo.profilePicture
								? `http://localhost:5000/uploads/vendorProfiles/${vendorInfo.profilePicture}`
								: 'https://i.pravatar.cc/40';
							const name = vendorInfo.firstName || vendorInfo.lastName
								? `${vendorInfo.firstName || ''} ${vendorInfo.lastName || ''}`.trim()
								: 'Wedding Vendor';
							return (
								<>
									<img src={profileUrl} alt="Vendor" className={styles.userAvatar} />
									<span className={styles.userName}>{name}</span>
								</>
							);
						})()}
					</div>
				</div>

				<div className={styles.filters}>
					<button 
						className={styles.addBtn} 
						onClick={() => navigate('/add-rental')}
					>
						<FiPlus className={styles.btnIcon} />
						Add Rental
					</button>
          
					<div className={styles.filterGroup}>
						<select 
							value={categoryFilter} 
							onChange={(e) => setCategoryFilter(e.target.value)} 
							className={styles.select}
						>
							<option value="">All Categories</option>
							{catLoading && <option disabled>Loading...</option>}
							{catError && !catLoading && <option disabled>{catError}</option>}
							{!catLoading && !catError && rentalCategories.length === 0 && (
								<option disabled>No categories</option>
							)}
							{!catLoading && !catError && rentalCategories.map(cat => (
								<option key={cat._id} value={cat.name}>{cat.name}</option>
							))}
						</select>
					</div>
          
					<div className={styles.priceFilter}>
						<input 
							type="number" 
							placeholder="Min Price" 
							value={minPrice} 
							onChange={(e) => setMinPrice(e.target.value)} 
							className={styles.input} 
						/>
						<span>-</span>
						<input 
							type="number" 
							placeholder="Max Price" 
							value={maxPrice} 
							onChange={(e) => setMaxPrice(e.target.value)} 
							className={styles.input} 
						/>
					</div>
          
					<button className={styles.applyBtn} onClick={applyFilters}>
						Apply Filters
					</button>
          
					<button className={styles.resetBtn} onClick={resetFilters}>
						Reset
					</button>
          
					<div className={styles.viewToggle}>
						<button
							className={`${styles.viewToggleBtn} ${viewMode === 'card' ? styles.active : ''}`}
							onClick={() => setViewMode('card')}
							title="Card View"
						>
							<FiGrid />
						</button>
						<button
							className={`${styles.viewToggleBtn} ${viewMode === 'table' ? styles.active : ''}`}
							onClick={() => setViewMode('table')}
							title="Table View"
						>
							<FiList />
						</button>
					</div>
				</div>

				{loading ? (
					<div className={styles.loadingContainer}>
						<div className={styles.loadingSpinner}></div>
						<p>Loading rentals...</p>
					</div>
				) : error ? (
					<div className={styles.errorContainer}>
						<p className={styles.errorText}>{error}</p>
						<button className={styles.retryBtn} onClick={fetchProducts}>
							Retry
						</button>
					</div>
				) : filteredProducts.length === 0 ? (
					<div className={styles.emptyState}>
						<div className={styles.emptyStateIconWrap}>
							<FiInbox className={styles.emptyStateIcon} />
						</div>
						<h3>No rentals found</h3>
						<p>Try adjusting your filters or add a new rental</p>
						<button 
							className={styles.addBtn} 
							onClick={() => navigate('/add-rental')}
						>
							<FiPlus className={styles.btnIcon} />
							Add Rental
						</button>
					</div>
				) : viewMode === 'card' ? (
					<div className={styles.cardGrid}>
						{filteredProducts.map(product => (
							<div key={product._id} className={styles.serviceCard}>
								<div className={styles.cardImage}>
									{product.image ? (
										<img 
											src={getImageUrl(product.image)} 
											alt={product.name} 
											className={styles.serviceImage} 
										/>
									) : (
										<div className={styles.imagePlaceholder}>
											<FiGrid className={styles.placeholderIcon} />
										</div>
									)}
								</div>
								<div className={styles.cardContent}>
									<div className={styles.cardHeader}>
										<h3 className={styles.serviceTitle}>{product.name}</h3>
										<span className={styles.servicePrice}>Rs. {product.price}</span>
									</div>
									<div className={styles.serviceMeta}>
										<span className={styles.serviceCategory}>{product.category}</span>
									</div>
									<div className={styles.serviceLocation}>
										<FiMapPin /> {product.location}
									</div>
									{product.stock !== undefined && (
										<div className={styles.slotInfo}>
											<div className={styles.slotRow}>
												<span>Stock:</span>
												<span>{product.stock}</span>
											</div>
										</div>
									)}
								</div>
								<div className={styles.cardActions}>
									<button 
										className={styles.viewBtn}
										onClick={() => navigate(`/view-rental/${product._id}`)}
									>
										<FiEye /> View
									</button>
									<button 
										className={styles.editBtn}
										onClick={() => navigate(`/edit-rental/${product._id}`)}
									>
										<FiEdit /> Edit
									</button>
									<button 
										className={styles.deleteBtn}
										onClick={() => handleDelete(product._id)}
									>
										<FiTrash2 /> Delete
									</button>
								</div>
							</div>
						))}
					</div>
				) : (
					<div className={styles.tableContainer}>
						<table className={styles.serviceTable}>
							<thead>
								<tr>
									<th>Image</th>
									<th>Name</th>
									<th>Category</th>
									<th>Price</th>
									<th>Location</th>
									<th>Stock</th>
									<th>Actions</th>
								</tr>
							</thead>
							<tbody>
								{filteredProducts.map(product => (
									<tr key={product._id}>
										<td>
											{product.image ? (
												<img 
													src={getImageUrl(product.image)} 
													alt={product.name} 
													className={styles.tableImage} 
												/>
											) : (
												<div className={styles.tableImagePlaceholder}>
													<FiGrid />
												</div>
											)}
										</td>
										<td>{product.name}</td>
										<td>{product.category}</td>
										<td>Rs {product.price}</td>
										<td>{product.location}</td>
										<td>{product.stock}</td>
										<td>
											<div className={styles.tableActions}>
												<button 
													className={styles.viewBtn}
													onClick={() => navigate(`/view-rental/${product._id}`)}
													title="View"
												>
													<FiEye />
												</button>
												<button 
													className={styles.editBtn}
													onClick={() => navigate(`/edit-rental/${product._id}`)}
													title="Edit"
												>
													<FiEdit />
												</button>
												<button 
													className={styles.deleteBtn}
													onClick={() => handleDelete(product._id)}
													title="Delete"
												>
													<FiTrash2 />
												</button>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</main>
		</div>
	);
};

export default RentalPage;
