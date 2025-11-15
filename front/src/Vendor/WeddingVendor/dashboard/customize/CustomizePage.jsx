import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../../sidebar/Sidebar';
import { useNavigate } from 'react-router-dom';
import {
	FiRefreshCw,
	FiPlus,
	FiEye,
	FiEdit,
	FiTrash2,
	FiMapPin,
	FiGrid,
	FiList,
	FiInbox
} from 'react-icons/fi';
import { FaMoon, FaSun } from 'react-icons/fa';

import styles from './CustomizePage.module.css';

const getImageUrl = (path) => {
	if (!path) return '';
	if (path.startsWith('http')) return path;
	return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const CustomizePage = () => {
	const [items, setItems] = useState([]);
	const [filteredItems, setFilteredItems] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [categoryFilter, setCategoryFilter] = useState('');
	const [minPrice, setMinPrice] = useState('');
	const [maxPrice, setMaxPrice] = useState('');
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [viewMode, setViewMode] = useState('card');
	const [isDarkMode, setIsDarkMode] = useState(false);
	const navigate = useNavigate();

	const [customizeCategories, setCustomizeCategories] = useState([]);
	const [catLoading, setCatLoading] = useState(false);
	const [catError, setCatError] = useState('');

	const fetchCustomizeCategories = async () => {
		try {
			setCatLoading(true);
			setCatError('');
			const res = await axios.get('http://localhost:5000/api/category/categories/customize');
			const sorted = (res.data || []).slice().sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
			setCustomizeCategories(sorted);
		} catch (err) {
			console.error('Failed to load customize categories', err);
			setCatError('Failed to load categories');
		} finally {
			setCatLoading(false);
		}
	};

	const fetchItems = async () => {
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
			const response = await axios.get(`http://localhost:5000/api/customize?vendorId=${vendorId}`);
			setItems(response.data || []);
			setFilteredItems(response.data || []);
			setError(null);
		} catch (err) {
			setError('Failed to fetch customizations. Please try again.');
			console.error('Error fetching customizations:', err);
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

		const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo')) || {};
		if (!vendorInfo || !vendorInfo._id) {
			navigate('/vendor/login', { replace: true });
			return;
		}
		// optional role guard similar to other pages
		if (vendorInfo.role && vendorInfo.role !== 'Wedding Shop') {
			// if not wedding shop, redirect to parlor dashboard (as other files did)
			navigate('/parlor/dashboard', { replace: true });
			return;
		}

		fetchItems();
		fetchCustomizeCategories();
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
		let filtered = [...items];
		if (categoryFilter) {
			filtered = filtered.filter(it => (it.category || '').toLowerCase() === categoryFilter.toLowerCase());
		}
		if (minPrice) {
			filtered = filtered.filter(it => parseFloat(it.price || 0) >= parseFloat(minPrice));
		}
		if (maxPrice) {
			filtered = filtered.filter(it => parseFloat(it.price || 0) <= parseFloat(maxPrice));
		}
		setFilteredItems(filtered);
	};

	const resetFilters = () => {
		setCategoryFilter('');
		setMinPrice('');
		setMaxPrice('');
		setFilteredItems(items);
	};

	const handleDelete = async (id) => {
		if (!window.confirm('Are you sure you want to delete this customization?')) return;
		try {
			await axios.delete(`http://localhost:5000/api/customize/${id}`);
			fetchItems();
		} catch (err) {
			alert('Failed to delete customization. Please try again.');
		}
	};

	return (
		<div className={styles.containerGrid}>
			<div className={styles.sidebarWrapper}>
				<Sidebar />
			</div>

			<main className={styles.mainContent}>
				<div className={styles.header}>
					<div className={styles.headerLeft}>
						<h2>Customizations</h2>
						<button
							className={styles.refreshBtn}
							onClick={fetchItems}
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
						onClick={() => navigate('/add-customize')}
					>
						<FiPlus className={styles.btnIcon} />
						Add Customization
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
							{!catLoading && !catError && customizeCategories.length === 0 && (
								<option disabled>No categories</option>
							)}
							{!catLoading && !catError && customizeCategories.map(cat => (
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
						<p>Loading customizations...</p>
					</div>
				) : error ? (
					<div className={styles.errorContainer}>
						<p className={styles.errorText}>{error}</p>
						<button className={styles.retryBtn} onClick={fetchItems}>
							Retry
						</button>
					</div>
				) : filteredItems.length === 0 ? (
					<div className={styles.emptyState}>
						<div className={styles.emptyStateIconWrap}>
							<FiInbox className={styles.emptyStateIcon} />
						</div>
						<h3>No customizations found</h3>
						<p>Try adjusting your filters or add a new customization</p>
						<button
							className={styles.addBtn}
							onClick={() => navigate('/add-customize')}
						>
							<FiPlus className={styles.btnIcon} />
							Add Customization
						</button>
					</div>
				) : viewMode === 'card' ? (
					<div className={styles.cardGrid}>
						{filteredItems.map(item => {
							const genderLabel = item.gender || item.targetGender || 'Both';
							const availableSizes = Array.isArray(item.availableSizes) ? item.availableSizes.filter(Boolean) : [];
							const visibleSizes = availableSizes.slice(0, 3);
							const extraSizes = Math.max(availableSizes.length - visibleSizes.length, 0);
							const availableColors = Array.isArray(item.availableColors) ? item.availableColors.filter(Boolean) : [];
							const visibleColors = availableColors.slice(0, 5);
							const extraColors = Math.max(availableColors.length - visibleColors.length, 0);

							return (
								<div key={item._id} className={styles.serviceCard}>
									<div className={styles.cardImage}>
										{item.image ? (
											<img src={getImageUrl(item.image)} alt={item.name} className={styles.serviceImage} />
										) : (
											<div className={styles.imagePlaceholder}><FiGrid className={styles.placeholderIcon} /></div>
										)}
										<div className={styles.cardBadges}>
											<span className={styles.genderChip}>{genderLabel}</span>
											{item.customSize && (
												<span className={styles.customSizeChip} title={item.customSize}>Custom: {item.customSize}</span>
											)}
										</div>
									</div>
									<div className={styles.cardContent}>
										<div className={styles.cardHeader}>
											<h3 className={styles.serviceTitle}>{item.name}</h3>
											<span className={styles.servicePrice}>Rs. {item.price}</span>
										</div>
										<div className={styles.serviceMeta}>
											<span className={styles.serviceCategory}>{item.category}</span>
										</div>
										<div className={styles.serviceLocation}><FiMapPin /> {item.location}</div>
									</div>
									<div className={styles.cardActions}>
										<button className={styles.viewBtn} onClick={() => navigate(`/view-customize/${item._id}`)}><FiEye /> View</button>
										<button className={styles.editBtn} onClick={() => navigate(`/edit-customize/${item._id}`)}><FiEdit /> Edit</button>
										<button className={styles.deleteBtn} onClick={() => handleDelete(item._id)}><FiTrash2 /> Delete</button>
									</div>
								</div>
							);
						})}
					</div>
				) : (
					<div className={styles.tableContainer}>
						<table className={styles.serviceTable}>
							<thead>
								<tr>
									<th>Image</th>
									<th>Name</th>
									<th>Category</th>
									<th>Gender</th>
									<th>Stock</th>
									<th>Price</th>
									<th>Sizes</th>
									<th>Colors</th>
									<th>Location</th>
									<th>Actions</th>
								</tr>
							</thead>
							<tbody>
								{filteredItems.map(item => {
									const genderLabel = item.gender || item.targetGender || 'Both';
									const availableSizes = Array.isArray(item.availableSizes) ? item.availableSizes.filter(Boolean) : [];
									const visibleSizes = availableSizes.slice(0, 3);
									const extraSizes = Math.max(availableSizes.length - visibleSizes.length, 0);
									const availableColors = Array.isArray(item.availableColors) ? item.availableColors.filter(Boolean) : [];
									const visibleColors = availableColors.slice(0, 5);
									const extraColors = Math.max(availableColors.length - visibleColors.length, 0);

									return (
										<tr key={item._id}>
											<td>
												{item.image ? (
													<img src={getImageUrl(item.image)} alt={item.name} className={styles.tableImage} />
												) : (
													<div className={styles.tableImagePlaceholder}><FiGrid /></div>
												)}
											</td>
											<td>{item.name}</td>
											<td>{item.category}</td>
											<td><span className={styles.genderChipTable}>{genderLabel}</span></td>
											<td>{item.stock ?? 0}</td>
											<td>Rs {item.price}</td>
											<td>
												<div className={styles.sizeChipRow}>
													{visibleSizes.length > 0 ? (
														<>
															{visibleSizes.map(s => <span key={s} className={styles.sizeChip}>{s}</span>)}
															{extraSizes > 0 && <span className={styles.extraChip}>+{extraSizes}</span>}
														</>
													) : (
														<span className={styles.mutedText}>-</span>
													)}
												</div>
											</td>
											<td>
												<div className={styles.colorDotsRow}>
													{visibleColors.length > 0 ? (
														<>
															{visibleColors.map(c => (
																<span key={c} className={styles.colorDotSmall} style={{ backgroundColor: c }} title={c} />
															))}
															{extraColors > 0 && <span className={styles.extraChip}>+{extraColors}</span>}
														</>
													) : (
														<span className={styles.mutedText}>-</span>
													)}
												</div>
											</td>
											<td>{item.location}</td>
											<td>
												<div className={styles.tableActions}>
													<button className={styles.viewBtn} onClick={() => navigate(`/view-customize/${item._id}`)} title="View"><FiEye /></button>
													<button className={styles.editBtn} onClick={() => navigate(`/edit-customize/${item._id}`)} title="Edit"><FiEdit /></button>
													<button className={styles.deleteBtn} onClick={() => handleDelete(item._id)} title="Delete"><FiTrash2 /></button>
												</div>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				)}
			</main>
		</div>
	);
};

export default CustomizePage;
