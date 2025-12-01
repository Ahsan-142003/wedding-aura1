import React, { useEffect, useState, useCallback } from 'react';
import styles from './OrderHistory.module.css';
import axios from 'axios';
import { Navbar } from '../Navbar';
import GiveRating from '../../Review and Rating/GiveRating';
import { FaShoppingBag, FaCalendarAlt, FaTshirt, FaPalette } from 'react-icons/fa';

const statusClassMap = {
  Placed: styles.statusPlaced,
  Processing: styles.statusProcessing,
  Shipped: styles.statusShipped,
  Delivered: styles.statusDelivered,
  Cancelled: styles.statusCancelled,
  Pending: styles.statusPending,
  'Advance Requested': styles.statusAdvance,
  'Advance Payment Requested': styles.statusAdvance,
  Confirmed: styles.statusConfirmed,
  Accepted: styles.statusConfirmed,
  Rejected: styles.statusCancelled,
  Completed: styles.statusDelivered
};

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [rentalBookings, setRentalBookings] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [customizations, setCustomizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('products'); // products, rentals, appointments, customizations
  const [error, setError] = useState('');
  const [isRatingOpen, setIsRatingOpen] = useState(false);
  const [ratingTarget, setRatingTarget] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchOrders = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const rawUser = localStorage.getItem('user');
      const token = localStorage.getItem('token');
      if (!rawUser) { setError('Login required'); setLoading(false); return; }
      let userId = '', userEmail = '';
      try { 
        const parsed = JSON.parse(rawUser); 
        userId = parsed?._id || parsed.id || ''; 
        userEmail = parsed?.email || '';
      } catch { /* ignore */ }
      if (!userId) { setError('User ID missing'); setLoading(false); return; }
      
      // Fetch product orders
      try {
        const ordersRes = await axios.get(`http://localhost:5000/api/orders/me?userId=${encodeURIComponent(userId)}`);
        setOrders(Array.isArray(ordersRes.data.orders) ? ordersRes.data.orders : []);
      } catch (e) {
        console.warn('Failed to fetch product orders:', e);
        setOrders([]);
      }
      
      // Fetch rental bookings
      if (token) {
        try {
          const rentalsRes = await axios.get('http://localhost:5000/api/bookings/rental/mine', { 
            headers: { Authorization: `Bearer ${token}` } 
          });
          setRentalBookings(Array.isArray(rentalsRes.data) ? rentalsRes.data : []);
        } catch (e) {
          console.warn('Failed to fetch rentals:', e);
          setRentalBookings([]);
        }
      }

      // Fetch appointments (service bookings)
      if (userEmail) {
        try {
          const appointmentsRes = await axios.get(`http://localhost:5000/api/bookings/user/${encodeURIComponent(userEmail)}`);
          setAppointments(Array.isArray(appointmentsRes.data) ? appointmentsRes.data : []);
        } catch (e) {
          console.warn('Failed to fetch appointments:', e);
          setAppointments([]);
        }
      }

      // Fetch customization orders (from CustomizeOrder model)
      try {
        const token = localStorage.getItem('token');
        const customizeRes = await axios.get(`http://localhost:5000/api/customize-orders/customer/${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const customizeData = Array.isArray(customizeRes.data?.orders) ? customizeRes.data.orders : [];
        console.log('CUSTOMIZATION API RESPONSE:', customizeData);
        setCustomizations(customizeData.map(item => ({ ...item, status: item.status })));
      } catch (e) {
        console.warn('Failed to fetch customizations:', e);
        setCustomizations([]);
      }

    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to load orders');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  // Get current section data
  const getCurrentData = () => {
    switch (activeSection) {
      case 'products': return orders;
      case 'rentals': return rentalBookings;
      case 'appointments': return appointments;
      case 'customizations': return customizations;
      default: return [];
    }
  };

  const currentData = getCurrentData();
  const sortedData = [...currentData]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .filter(item => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      const fields = [
        item.name,
        item.serviceName,
        item.rentalName,
        item.customerName,
        item.rentalCategory,
        item.serviceCategory
      ].filter(Boolean).map(v => String(v).toLowerCase());
      return fields.some(f => f.includes(q));
    });

  // Dynamic status list for active section (data-derived or defaults)
  const sectionStatuses = React.useMemo(() => {
    // Default status sets per section (used if current data has no statuses yet)
    const defaultStatuses = {
      products: ['Pending','Confirmed','Accepted','Rejected'],
      rentals: ['Pending','Advance Payment Requested','Confirmed','Completed','Cancelled'],
      appointments: ['Pending','Confirmed','Completed','Cancelled'],
      customizations: ['Ordered','Completed','Cancelled']
    };
    
    let dataStatuses = [];
    if (activeSection === 'products') {
      // collect item-level statuses from order items (vendorStatus / isDelivered)
      const set = new Set();
      (currentData || []).forEach(order => {
        (order.items || []).forEach(it => {
          const s = it.isDelivered ? 'Delivered' : (it.vendorStatus || it.status || 'Pending');
          if (s) set.add(s);
        });
      });
      dataStatuses = Array.from(set);
    } else {
      dataStatuses = Array.from(new Set(currentData.map(d => d.status).filter(Boolean)));
    }
    const base = dataStatuses.length ? dataStatuses : (defaultStatuses[activeSection] || []);
    return [''].concat(base); // prepend empty for 'All'
  }, [currentData, activeSection]);

  return (
    <>
      <Navbar />
      <div className={styles.ordersWrapper}>
        <div className={styles.header}>
          <h1 className={styles.title}>Order History</h1>
          <button className={styles.refreshBtn} onClick={fetchOrders}>Refresh</button>
        </div>


        {/* Section Tabs - Like Wishlist */}
        <div className={styles.sectionTabs}>
          <button 
            className={`${styles.sectionTab} ${activeSection === 'products' ? styles.sectionTabActive : ''}`}
            onClick={() => { setActiveSection('products'); setStatusFilter(''); }}
          >
            <FaShoppingBag /> Products ({orders.length})
          </button>
          <button 
            className={`${styles.sectionTab} ${activeSection === 'rentals' ? styles.sectionTabActive : ''}`}
            onClick={() => { setActiveSection('rentals'); setStatusFilter(''); }}
          >
            <FaTshirt /> Rentals ({rentalBookings.length})
          </button>
          <button 
            className={`${styles.sectionTab} ${activeSection === 'appointments' ? styles.sectionTabActive : ''}`}
            onClick={() => { setActiveSection('appointments'); setStatusFilter(''); }}
          >
            <FaCalendarAlt /> Appointments ({appointments.length})
          </button>
          <button 
            className={`${styles.sectionTab} ${activeSection === 'customizations' ? styles.sectionTabActive : ''}`}
            onClick={() => { setActiveSection('customizations'); setStatusFilter(''); }}
          >
            <FaPalette /> Customizations ({customizations.length})
          </button>
        </div>
        {/* Filters: Only status chips, search bar removed */}
        <div className={styles.filtersRow}>
          <div className={styles.statusChips}>
            {sectionStatuses.map(st => {
              // Display label (handle special casing)
              const label = st || 'All';
              return (
                <button 
                  key={label}
                  onClick={() => setStatusFilter(prev => prev === st ? '' : st)}
                  className={`${styles.statusChip} ${(statusFilter === st || (!statusFilter && st === '')) ? styles.statusChipActive : ''}`}
                >{label}</button>
              );
            })}
          </div>
        </div>

        {loading && (
          <div className={styles.grid}>
            {Array.from({ length: 6 }).map((_,i) => <div key={i} className={styles.skeletonCard} />)}
          </div>
        )}
        {!loading && error && <div className={styles.empty}>{error}</div>}
        {!loading && !error && sortedData.length === 0 && (
          <div className={styles.emptyFancy}>
            <div className={styles.emptyArt} aria-hidden="true">
              <svg width="140" height="140" viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="10" y="20" width="120" height="90" rx="18" fill="url(#grad)" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
                <circle cx="45" cy="55" r="14" fill="#d51c5c" opacity="0.85" />
                <rect x="70" y="45" width="40" height="8" rx="4" fill="#ff4d7a" opacity="0.7" />
                <rect x="30" y="78" width="80" height="10" rx="5" fill="#ff5d84" opacity="0.35" />
                <defs>
                  <linearGradient id="grad" x1="10" y1="20" x2="130" y2="110" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#2d2d3d" />
                    <stop offset="1" stopColor="#252533" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <h2 className={styles.emptyTitle}>No records found</h2>
            <p className={styles.emptyText}>
              {activeSection === 'products' && 'No product orders yet. Start shopping!'}
              {activeSection === 'rentals' && 'No rental bookings yet. Explore rentals!'}
              {activeSection === 'appointments' && 'No appointments yet.'}
              {activeSection === 'customizations' && 'No customization orders yet.'}
            </p>
            <div className={styles.emptyActions}>
              <button className={styles.actionBtn} onClick={() => setActiveSection('products')}>Products</button>
              <button className={styles.actionBtn} onClick={() => setActiveSection('rentals')}>Rentals</button>
              <button className={styles.actionBtn} onClick={() => setActiveSection('appointments')}>Appointments</button>
              <button className={styles.actionBtn} onClick={() => setActiveSection('customizations')}>Customizations</button>
            </div>
          </div>
        )}
        {!loading && !error && sortedData.length > 0 && (
          <div className={styles.grid}>
            {sortedData.map(item => {
              const badgeClass = statusClassMap[item.status] || styles.statusPlaced;
              const created = new Date(item.createdAt);
              const dateStr = created.toLocaleDateString(undefined,{ year:'numeric', month:'short', day:'numeric' });
              
              // Product Orders
              if (activeSection === 'products') {
                // when a status filter is active, show only items within the order
                // that match the selected status. If no items match, skip the order.
                const visibleItems = (item.items || []).filter(it => {
                  if (!statusFilter) return true;
                  const s = it.vendorStatus || it.status || 'Pending';
                  return s === statusFilter;
                });
                if (!visibleItems.length) return null;

                return (
                  <div key={item._id} className={styles.card}>
                    <div className={styles.items}>
                      {visibleItems.map((it, idx) => {
                        // Sale price logic
                        const baseOriginal = it.basePrice || it.price || 0;
                        const isOnSale = !!it.isOnSale;
                        const salePercent = Number(it.salePercentage) || 0;
                        const salePrice = (isOnSale && salePercent > 0)
                          ? Math.round(baseOriginal * (1 - salePercent / 100))
                          : baseOriginal;
                        const subtotal = (salePrice * it.quantity) + (it.deliveryFee || 0);
                        return (
                          <div key={idx} className={styles.itemRow}>
                            {/* per-item status badge */}
                            <div className={`${styles.itemStatusBadge} ${statusClassMap[it.vendorStatus || it.status || 'Pending'] || ''}`}>
                              {it.vendorStatus || it.status || 'Pending'}
                            </div>
                            {it.image ? (
                              <img src={it.image.startsWith('/')? `http://localhost:5000${it.image}`: it.image} alt={it.name} className={styles.thumb} />
                            ) : <div className={styles.thumb} />}
                            <div className={styles.itemInfo}>
                              <div className={styles.name}>{it.name}</div>
                              <div className={styles.meta}>Qty: {it.quantity}</div>
                              {it.selectedColor && <div className={styles.meta}>Color: {it.selectedColor}</div>}
                              {it.selectedSize && <div className={styles.meta}>Size: {it.selectedSize}</div>}
                              <div className={styles.meta}>
                                Price: <span style={{ color: '#28a745', fontWeight: 'bold' }}>Rs. {salePrice.toLocaleString()}</span>
                                {baseOriginal > salePrice && (
                                  <span style={{ textDecoration: 'line-through', color: '#888', marginLeft: 8 }}>Rs. {baseOriginal.toLocaleString()}</span>
                                )}
                                {isOnSale && salePercent > 0 && (
                                  <span style={{ background: '#FFD700', color: '#333', fontWeight: 700, padding: '2px 6px', borderRadius: 4, marginLeft: 8 }}>{salePercent}% OFF</span>
                                )}
                              </div>
                              {it.deliveryFee > 0 && (
                                <div className={styles.meta}>Delivery: Rs. {it.deliveryFee.toLocaleString()}</div>
                              )}
                              <div className={styles.meta}>Subtotal: Rs. {subtotal.toLocaleString()}</div>
                              {/* Give Rating pill (visible when delivered) */}
                              {it.vendorStatus === 'Delivered' && (
                                <div style={{ marginTop: 8 }}>
                                  <button
                                    className={styles.giveRatingPill}
                                    onClick={() => { setRatingTarget({ itemId: it.productId || it.product || it._id, itemType: 'product', vendorId: it.vendorId || item.vendorId }); setIsRatingOpen(true); }}
                                  >
                                    <span style={{ marginRight: 8, color: 'var(--ratingAccent, #ffc107)' }}>★</span>
                                    Give Rating
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className={styles.footer}>
                      <div className={styles.date}>{dateStr}</div>
                    </div>
                  </div>
                );
              }
              
              // Rental Bookings
              if (activeSection === 'rentals') {
                // Price logic (booking.price is the effective price saved at booking time)
                const bookingPrice = Number(item.price) || 0;
                const isOnSale = !!item.isOnSale;
                const salePercent = Number(item.salePercentage) || 0;
                // original price may be present from populated rental as rentalOriginalPrice
                let originalPrice = item.rentalOriginalPrice || null;
                if (!originalPrice && isOnSale && salePercent > 0) {
                  // estimate original if not provided
                  originalPrice = Math.round(bookingPrice / (1 - salePercent / 100));
                }
                const deliveryFee = item.deliveryFee || 0;
                return (
                  <div key={item._id} className={styles.card}>
                    <div className={`${styles.badge} ${badgeClass}`}>{item.status}</div>
                    <div className={styles.rentalInfo}>
                      <div className={styles.itemRow}>
                        {item.image && typeof item.image === 'string' && item.image.trim() && item.image !== 'null' && item.image !== 'undefined' ? (
                          <img 
                            src={item.image.startsWith('/')? `http://localhost:5000${item.image}`: item.image} 
                            alt={item.rentalName || 'Rental Item'} 
                            className={styles.thumb} 
                            onError={e => { e.target.src = '/api/placeholder/80/80'; }}
                          />
                        ) : (
                          <img 
                            src={'/api/placeholder/80/80'} 
                            alt="No image" 
                            className={styles.thumb}
                          />
                        )}
                        <div className={styles.itemInfo}>
                          <div className={styles.rentalTitle}>{item.rentalName || 'Rental Item'}</div>
                          <div className={styles.rentalMeta}>{item.rentalCategory}</div>
                          <div className={styles.rentalDates}>
                            <strong>Duration:</strong> {item.startDate} to {item.endDate}
                          </div>
                          <div className={styles.rentalCustomer}>
                            <strong>Name:</strong> {item.customerName}
                          </div>
                          {item.customerPhone && (
                            <div className={styles.rentalCustomer}>
                              <strong>Phone:</strong> {item.customerPhone}
                            </div>
                          )}
                          <div className={styles.rentalCustomer}>
                            <strong>Price:</strong>
                            <span style={{ color: '#28a745', fontWeight: 'bold', marginLeft: 8 }}>Rs. {bookingPrice.toLocaleString()}</span>
                            {originalPrice && originalPrice > bookingPrice && (
                              <span style={{ textDecoration: 'line-through', color: '#888', marginLeft: 8 }}>Rs. {originalPrice.toLocaleString()}</span>
                            )}
                            {isOnSale && salePercent > 0 && (
                              <span style={{ background: '#FFD700', color: '#333', fontWeight: 700, padding: '2px 6px', borderRadius: 4, marginLeft: 8 }}>{salePercent}% OFF</span>
                            )}
                          </div>
                          {deliveryFee > 0 && (
                            <div className={styles.rentalCustomer}>
                              <strong>Delivery:</strong> Rs. {deliveryFee.toLocaleString()}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className={styles.footer}>
                      <div className={styles.date}>{dateStr}</div>
                      {/* Give Rating for customization (order-level status) */}
                      {item.status === 'Delivered' && (
                        <div>
                          <button
                            className={styles.giveRatingPill}
                            onClick={() => { setRatingTarget({ itemId: item._id, itemType: 'customize', vendorId: item.vendorId }); setIsRatingOpen(true); }}
                          >
                            <span style={{ marginRight: 8, color: 'var(--ratingAccent, #ffc107)' }}>★</span>
                            Give Rating
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }
              
              // Appointments
              if (activeSection === 'appointments') {
                // Price logic: booking.price is the effective price saved at booking time
                const bookingPrice = Number(item.price) || 0;
                const bookingIsOnSale = !!item.isOnSale;
                const bookingSalePercent = Number(item.salePercentage) || 0;
                // serviceOriginalPrice was attached by backend when available
                const serviceOriginalPrice = item.serviceOriginalPrice || null;
                // Fallback: estimate original price if booking snapshot indicates sale but original not provided
                let originalPrice = serviceOriginalPrice;
                if (!originalPrice && bookingIsOnSale && bookingSalePercent > 0) {
                  originalPrice = Math.round(bookingPrice / (1 - bookingSalePercent / 100));
                }

                return (
                  <div key={item._id} className={styles.card}>
                    <div className={`${styles.badge} ${badgeClass}`}>{item.status}</div>
                    <div className={styles.rentalInfo}>
                      <div className={styles.itemRow}>
                        {item.image && typeof item.image === 'string' && item.image.trim() && item.image !== 'null' && item.image !== 'undefined' ? (
                          <img 
                            src={item.image.startsWith('/')? `http://localhost:5000${item.image}`: item.image} 
                            alt={item.serviceName || 'Service'} 
                            className={styles.thumb} 
                            onError={e => { e.target.src = '/api/placeholder/80/80'; }}
                          />
                        ) : (
                          <img 
                            src={'/api/placeholder/80/80'} 
                            alt="No image" 
                            className={styles.thumb}
                          />
                        )}
                        <div className={styles.itemInfo}>
                          <div className={styles.rentalTitle}>{item.serviceName || 'Service'}</div>
                          <div className={styles.rentalMeta}>{item.serviceCategory}</div>
                          <div className={styles.rentalDates}>
                            <strong>Date:</strong> {item.date}
                          </div>
                          <div className={styles.rentalDates}>
                            <strong>Time:</strong> {item.timeSlot}
                          </div>
                          <div className={styles.rentalCustomer}>
                            <strong>Name:</strong> {item.customerName}
                          </div>
                          <div className={styles.rentalCustomer}>
                            <strong>Phone:</strong> {item.customerPhone}
                          </div>
                          {typeof bookingPrice !== 'undefined' && (
                            <div className={styles.rentalCustomer}>
                              <strong>Price:</strong>
                              <span style={{ color: '#28a745', fontWeight: 'bold', marginLeft: 8 }}>Rs. {bookingPrice.toLocaleString()}</span>
                              {originalPrice && originalPrice > bookingPrice && (
                                <span style={{ textDecoration: 'line-through', color: '#888', marginLeft: 8 }}>Rs. {Number(originalPrice).toLocaleString()}</span>
                              )}
                              {bookingIsOnSale && bookingSalePercent > 0 && (
                                <span style={{ background: '#FFD700', color: '#333', fontWeight: 700, padding: '2px 6px', borderRadius: 4, marginLeft: 8 }}>{bookingSalePercent}% OFF</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className={styles.footer}>
                      <div className={styles.date}>{dateStr}</div>
                    </div>
                  </div>
                );
              }
              
              // Customizations
              if (activeSection === 'customizations') {
                return (
                  <div key={item._id} className={styles.card}>
                    <div className={`${styles.badge} ${badgeClass}`}>{item.status}</div>
                    <div className={styles.rentalInfo}>
                      <div className={styles.itemRow}>
                        {(item.details?.image || item.image) && typeof (item.details?.image || item.image) === 'string' && (item.details?.image || item.image).trim() && (item.details?.image || item.image) !== 'null' && (item.details?.image || item.image) !== 'undefined' ? (
                          <img 
                            src={(item.details?.image || item.image).startsWith('/')? `http://localhost:5000${item.details?.image || item.image}`: (item.details?.image || item.image)} 
                            alt={item.details?.title || 'Customization'} 
                            className={styles.thumb} 
                            onError={e => { e.target.src = '/api/placeholder/80/80'; }}
                          />
                        ) : (
                          <img 
                            src={'/api/placeholder/80/80'} 
                            alt="No image" 
                            className={styles.thumb}
                          />
                        )}
                        <div className={styles.itemInfo}>
                          <div className={styles.rentalTitle}>{item.details?.title || '-'}</div>
                          <div className={styles.rentalMeta}>{item.details?.description || '-'}</div>
                          <div className={styles.rentalDates}><strong>Quantity:</strong> {item.details?.quantity || 1}</div>
                          <div className={styles.rentalCustomer}><strong>Price:</strong> <span style={{ color: '#28a745', fontWeight: 'bold', marginLeft: 8 }}>Rs. {item.details?.price ? item.details.price.toLocaleString() : '-'}</span></div>
                        </div>
                      </div>
                    </div>
                    <div className={styles.footer}>
                      <div className={styles.date}>{dateStr}</div>
                    </div>
                  </div>
                );
              }
              
              return null;
            })}
          </div>
        )}
        {/* Rating modal */}
        <GiveRating
          isOpen={isRatingOpen}
          onClose={() => { setIsRatingOpen(false); setRatingTarget(null); }}
          itemId={ratingTarget?.itemId}
          itemType={ratingTarget?.itemType}
          vendorId={ratingTarget?.vendorId}
          userId={JSON.parse(localStorage.getItem('user') || 'null')?._id}
          onSubmitted={() => { fetchOrders(); }}
        />
      </div>
    </>
  );
};

export default OrderHistory;
