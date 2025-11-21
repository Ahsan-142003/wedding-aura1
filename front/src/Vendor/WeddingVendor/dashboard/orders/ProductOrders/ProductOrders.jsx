import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Sidebar from '../../../sidebar/Sidebar';
import styles from './ProductOrders.module.css';
import { FaUserCircle, FaBoxOpen, FaCalendarAlt, FaRupeeSign, FaSync, FaEye, FaCheck, FaTimes, FaShoppingBag } from 'react-icons/fa';

const statusClass = (status) => {
  switch (status) {
    case 'Accepted': return styles.statusAccepted;
    case 'Rejected': return styles.statusRejected;
    case 'Fulfilled': return styles.statusFulfilled;
    default: return styles.statusPending;
  }
};

const statusIcon = (status) => {
  switch (status) {
    case 'Accepted': return '✅';
    case 'Rejected': return '❌';
    case 'Fulfilled': return '🚀';
    default: return '⏳';
  }
};

const ProductOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detailsModal, setDetailsModal] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState('All');

  const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
  const vendorId = vendorInfo ? vendorInfo._id : null;

  const fetchOrders = async () => {
    if (!vendorId) return;
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`http://localhost:5000/api/product-orders/vendor/${vendorId}`);
      setOrders(res.data || []);
    } catch (err) {
      setError('Failed to load product orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(); }, [vendorId]);

  const updateItemStatus = async (orderId, itemId, vendorStatus) => {
    setActionLoading(true);
    try {
      await axios.put(`http://localhost:5000/api/product-orders/item/${orderId}/${itemId}/status`, { vendorStatus });
      await fetchOrders();
    } catch (err) {
      alert('Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredOrders = orders.filter(order => {
    if (filterStatus === 'All') return true;
    return order.items.some(item => item.vendorStatus === filterStatus);
  });

  const getTotalRevenue = () => {
    return filteredOrders.reduce((total, order) => {
      return total + (order.totalPrice || order.grandTotal || 0);
    }, 0);
  };

  const getOrderStats = () => {
    const stats = {
      total: orders.length,
      pending: 0,
      accepted: 0,
      rejected: 0,
      fulfilled: 0
    };

    orders.forEach(order => {
      order.items.forEach(item => {
        if (item.vendorStatus === 'Pending') stats.pending++;
        if (item.vendorStatus === 'Accepted') stats.accepted++;
        if (item.vendorStatus === 'Rejected') stats.rejected++;
        if (item.vendorStatus === 'Fulfilled') stats.fulfilled++;
      });
    });

    return stats;
  };

  const stats = getOrderStats();

  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.sidebarSection}><Sidebar /></div>
      
      <main className={styles.mainSection}>
        {/* Header Section */}
        <div className={styles.pageHeader}>
          <div className={styles.headerContent}>
            <div className={styles.titleSection}>
              <FaShoppingBag className={styles.titleIcon} />
              <div>
                <h1 className={styles.pageTitle}>Product Orders</h1>
                <p className={styles.pageSubtitle}>Manage and track customer product orders</p>
              </div>
            </div>
            <button 
              className={`${styles.refreshButton} ${loading ? styles.loading : ''}`} 
              onClick={fetchOrders} 
              disabled={loading}
            >
              <FaSync className={styles.refreshIcon} />
              {loading ? 'Refreshing...' : 'Refresh Orders'}
            </button>
          </div>
        </div>

        {/* Stats Overview */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statIconTotal}>
              <FaBoxOpen />
            </div>
            <div className={styles.statContent}>
              <span className={styles.statNumber}>{stats.total}</span>
              <span className={styles.statLabel}>Total Orders</span>
            </div>
          </div>
          
          <div className={styles.statCard}>
            <div className={styles.statIconPending}>
              <div className={styles.pendingDot}></div>
            </div>
            <div className={styles.statContent}>
              <span className={styles.statNumber}>{stats.pending}</span>
              <span className={styles.statLabel}>Pending</span>
            </div>
          </div>
          
          <div className={styles.statCard}>
            <div className={styles.statIconAccepted}>
              <FaCheck />
            </div>
            <div className={styles.statContent}>
              <span className={styles.statNumber}>{stats.accepted}</span>
              <span className={styles.statLabel}>Accepted</span>
            </div>
          </div>
          
          <div className={styles.statCard}>
            <div className={styles.statIconRevenue}>
              <span className={styles.rsIcon}>Rs</span>
            </div>
            <div className={styles.statContent}>
              <span className={styles.statNumber}>Rs {getTotalRevenue()}</span>
              <span className={styles.statLabel}>Total Revenue</span>
            </div>
          </div>
        </div>

        {/* Filter Section */}
        <div className={styles.filterSection}>
          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Filter by Status:</label>
            <select 
              className={styles.filterSelect} 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="All">All Orders</option>
              <option value="Pending">Pending</option>
              <option value="Accepted">Accepted</option>
              <option value="Rejected">Rejected</option>
              <option value="Fulfilled">Fulfilled</option>
            </select>
          </div>
          <div className={styles.resultsCount}>
            Showing {filteredOrders.length} of {orders.length} orders
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className={styles.errorMessage}>
            <div className={styles.errorIcon}>⚠️</div>
            <div className={styles.errorText}>{error}</div>
          </div>
        )}

        {/* Orders Grid */}
        {!loading && filteredOrders.length === 0 && (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📦</div>
            <h3 className={styles.emptyTitle}>No Orders Found</h3>
            <p className={styles.emptyText}>
              {filterStatus === 'All' 
                ? "You don't have any product orders yet. They will appear here when customers place orders."
                : `No orders with ${filterStatus} status found.`
              }
            </p>
          </div>
        )}

        {!loading && filteredOrders.length > 0 && (
          <div className={styles.ordersGrid}>
            {filteredOrders.map(order => (
              <div className={styles.orderCard} key={order._id}>
                {/* Order Header */}
                <div className={styles.orderHeader}>
                  <div className={styles.orderInfo}>
                    <div className={styles.orderId}>
                      <FaBoxOpen className={styles.orderIcon} />
                      Order #{order._id.slice(-8).toUpperCase()}
                    </div>
                    <div className={styles.orderDate}>
                      <FaCalendarAlt className={styles.dateIcon} />
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      }) : '—'}
                    </div>
                  </div>
                  <div className={styles.orderTotal}>
                    <span className={styles.rsPrefix}>Rs</span>
                    {order.totalPrice || order.grandTotal || 0}
                  </div>
                </div>

                {/* Customer Info */}
                <div className={styles.customerSection}>
                  <FaUserCircle className={styles.customerAvatar} />
                  <div className={styles.customerDetails}>
                    <div className={styles.customerName}>
                      {order.userId?.fullName || 'Unknown Customer'}
                    </div>
                    <div className={styles.customerEmail}>
                      {order.userId?.email || 'No email provided'}
                    </div>
                  </div>
                </div>

                {/* Order Items */}
                <div className={styles.itemsSection}>
                  <h4 className={styles.itemsTitle}>Order Items</h4>
                  <div className={styles.itemsGrid}>
                    {order.items.map(item => (
                      <div className={styles.itemCard} key={item._id}>
                        <div className={styles.itemImageContainer}>
                          {item.image ? (
                            <img src={item.image} alt={item.name} className={styles.itemImage} />
                          ) : (
                            <div className={styles.itemImagePlaceholder}>
                              <FaBoxOpen />
                            </div>
                          )}
                          <div className={styles.itemStatusBadge}>
                            {statusIcon(item.vendorStatus)}
                          </div>
                        </div>
                        
                        <div className={styles.itemDetails}>
                          <h5 className={styles.itemName}>{item.name}</h5>
                          <div className={styles.itemMeta}>
                            <span className={styles.itemQuantity}>Qty: {item.quantity}</span>
                            <span className={styles.itemPrice}>
                              Rs {item.price}
                            </span>
                          </div>
                          <div className={styles.itemStatus}>
                            Status: <span className={statusClass(item.vendorStatus)}>{item.vendorStatus}</span>
                          </div>
                          
                          <div className={styles.itemActions}>
                            {item.vendorStatus === 'Pending' && (
                              <div className={styles.actionButtons}>
                                <button 
                                  className={styles.acceptButton}
                                  onClick={() => updateItemStatus(order._id, item._id, 'Accepted')}
                                  disabled={actionLoading}
                                >
                                  <FaCheck className={styles.buttonIcon} />
                                  Accept
                                </button>
                                <button 
                                  className={styles.rejectButton}
                                  onClick={() => updateItemStatus(order._id, item._id, 'Rejected')}
                                  disabled={actionLoading}
                                >
                                  <FaTimes className={styles.buttonIcon} />
                                  Reject
                                </button>
                              </div>
                            )}
                            <button 
                              className={styles.detailsButton}
                              onClick={() => setDetailsModal({ order, item })}
                            >
                              <FaEye className={styles.buttonIcon} />
                              Details
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className={styles.loadingState}>
            <div className={styles.loadingSpinner}></div>
            <p className={styles.loadingText}>Loading your orders...</p>
          </div>
        )}

        {/* Details Modal */}
        {detailsModal && (
          <div className={styles.modalOverlay} onClick={() => setDetailsModal(null)}>
            <div className={styles.modalContainer} onClick={e => e.stopPropagation()}>
              <div className={styles.modalHeader}>
                <h3 className={styles.modalTitle}>Order Item Details</h3>
                <button 
                  className={styles.modalClose}
                  onClick={() => setDetailsModal(null)}
                >
                  ×
                </button>
              </div>
              
              <div className={styles.modalContent}>
                <div className={styles.modalProduct}>
                  <div className={styles.modalImageContainer}>
                    {detailsModal.item.image ? (
                      <img 
                        src={detailsModal.item.image} 
                        alt={detailsModal.item.name} 
                        className={styles.modalImage} 
                      />
                    ) : (
                      <div className={styles.modalImagePlaceholder}>
                        <FaBoxOpen />
                      </div>
                    )}
                  </div>
                  
                  <div className={styles.modalDetails}>
                    <h4 className={styles.modalProductName}>{detailsModal.item.name}</h4>
                    
                    <div className={styles.modalInfoGrid}>
                      <div className={styles.modalInfoItem}>
                        <span className={styles.infoLabel}>Quantity:</span>
                        <span className={styles.infoValue}>{detailsModal.item.quantity}</span>
                      </div>
                      <div className={styles.modalInfoItem}>
                        <span className={styles.infoLabel}>Price:</span>
                        <span className={styles.infoValue}>
                          Rs {detailsModal.item.price}
                        </span>
                      </div>
                      <div className={styles.modalInfoItem}>
                        <span className={styles.infoLabel}>Status:</span>
                        <span className={statusClass(detailsModal.item.vendorStatus)}>
                          {detailsModal.item.vendorStatus}
                        </span>
                      </div>
                      <div className={styles.modalInfoItem}>
                        <span className={styles.infoLabel}>Total:</span>
                        <span className={styles.infoValue}>
                          Rs {detailsModal.item.quantity * detailsModal.item.price}
                        </span>
                      </div>
                    </div>
                    
                    {detailsModal.item.description && (
                      <div className={styles.modalDescription}>
                        <span className={styles.infoLabel}>Description:</span>
                        <p className={styles.descriptionText}>{detailsModal.item.description}</p>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className={styles.modalActions}>
                  <button 
                    className={styles.modalCloseButton}
                    onClick={() => setDetailsModal(null)}
                  >
                    Close Details
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ProductOrders;