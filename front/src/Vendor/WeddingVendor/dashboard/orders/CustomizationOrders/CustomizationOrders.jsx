import React, { useEffect, useState } from 'react';
import styles from './CustomizationOrders.module.css';
import { FaUserCircle, FaBoxOpen, FaCalendarAlt, FaSync, FaEye, FaCheck, FaTimes, FaPenNib, FaFilter, FaTable, FaTh, FaRupeeSign } from 'react-icons/fa';
import Sidebar from '../../../sidebar/Sidebar';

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

const CustomizationOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detailsModal, setDetailsModal] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState('All');
  const [viewMode, setViewMode] = useState('card');

  // Replace with vendor info if needed
  const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
  const vendorId = vendorInfo ? vendorInfo._id : null;

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      // Correct API route for vendor's customize orders
      const res = await fetch(`http://localhost:5000/api/customize-orders/vendor/${vendorId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setError('Failed to load customization orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(); }, [vendorId]);

  const handleAction = async (orderId, action) => {
    setActionLoading(true);
    try {
      const token = localStorage.getItem('token');
      // Correct API route for Accept/Reject
      await fetch(`http://localhost:5000/api/customize-orders/${orderId}/${action}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchOrders();
    } catch {}
    setActionLoading(false);
  };

  const filteredOrders = orders.filter(order => {
    if (filterStatus === 'All') return true;
    return order.status === filterStatus;
  });

  const getOrderStats = () => {
    const stats = {
      total: orders.length,
      pending: 0,
      accepted: 0,
      rejected: 0,
      fulfilled: 0
    };
    orders.forEach(order => {
      if (order.status === 'Pending') stats.pending++;
      if (order.status === 'Accepted') stats.accepted++;
      if (order.status === 'Rejected') stats.rejected++;
      if (order.status === 'Fulfilled') stats.fulfilled++;
    });
    return stats;
  };
  const stats = getOrderStats();

  // For revenue stat (if needed in future)
  const getTotalRevenue = () => {
    let total = 0;
    orders.forEach(order => {
      if (order.status === 'Accepted' && order.details?.price) {
        total += order.details.price * (order.details.quantity || 1);
      }
    });
    return total;
  };

  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.sidebarSection}><Sidebar /></div>
      <main className={styles.mainSection}>
        {/* Header Section */}
        <div className={styles.pageHeader}>
          <div className={styles.headerContent}>
            <div className={styles.titleSection}>
              <div className={styles.titleIconContainer}>
                <FaPenNib className={styles.titleIcon} />
              </div>
              <div>
                <h1 className={styles.pageTitle}>Customization Orders</h1>
                <p className={styles.pageSubtitle}>Manage and track customer customization requests</p>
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
            <div className={styles.statIconContainer}>
              <div className={`${styles.statIcon} ${styles.statIconTotal}`}>
                <FaBoxOpen />
              </div>
            </div>
            <div className={styles.statContent}>
              <span className={styles.statNumber}>{stats.total}</span>
              <span className={styles.statLabel}>Total Orders</span>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIconContainer}>
              <div className={`${styles.statIcon} ${styles.statIconPending}`}>
                <FaBoxOpen />
              </div>
            </div>
            <div className={styles.statContent}>
              <span className={styles.statNumber}>{stats.pending}</span>
              <span className={styles.statLabel}>Pending</span>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIconContainer}>
              <div className={`${styles.statIcon} ${styles.statIconAccepted}`}>
                <FaCheck />
              </div>
            </div>
            <div className={styles.statContent}>
              <span className={styles.statNumber}>{stats.accepted}</span>
              <span className={styles.statLabel}>Accepted</span>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIconContainer}>
              <div className={`${styles.statIcon} ${styles.statIconRevenue}`}>
                <span style={{fontSize: '2.1rem', fontWeight: 'bold'}}>₨</span>
              </div>
            </div>
            <div className={styles.statContent}>
              <span className={styles.statNumber}>Rs {getTotalRevenue()}</span>
              <span className={styles.statLabel}>Total Revenue</span>
            </div>
          </div>
        </div>

        {/* Filter Section with View Toggle */}
        <div className={styles.filterSection}>
          <div className={styles.filterGroup}>
            <div className={styles.filterLabelContainer}>
              <FaFilter className={styles.filterIcon} />
              <span className={styles.filterLabel}>Filter by Status:</span>
            </div>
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
          <div className={styles.filterRightGroup}>
            <div className={styles.resultsCount}>
              Showing <span className={styles.resultsHighlight}>{filteredOrders.length}</span> of {orders.length} orders
            </div>
            <div className={styles.viewToggle}>
              <button
                className={`${styles.viewBtn} ${viewMode === 'card' ? styles.activeViewBtn : ''}`}
                onClick={() => setViewMode('card')}
              >
                <FaTh className={styles.viewIcon} />
                Card View
              </button>
              <button
                className={`${styles.viewBtn} ${viewMode === 'table' ? styles.activeViewBtn : ''}`}
                onClick={() => setViewMode('table')}
              >
                <FaTable className={styles.viewIcon} />
                Table View
              </button>
            </div>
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
                ? "You don't have any customization orders yet. They will appear here when customers place orders."
                : `No orders with ${filterStatus} status found.`
              }
            </p>
            <button className={styles.refreshButton} onClick={fetchOrders}>
              <FaSync className={styles.refreshIcon} />
              Refresh
            </button>
          </div>
        )}

        {!loading && filteredOrders.length > 0 && viewMode === 'card' && (
          <div className={styles.ordersGrid}>
            {filteredOrders.map(order => (
              <div className={styles.orderCard} key={order._id}>
                <div className={styles.orderHeader}>
                  <div className={styles.orderInfo}>
                    <div className={styles.orderId}>
                      <FaBoxOpen className={styles.orderIcon} />
                      Order #{order._id.slice(-8).toUpperCase()}
                    </div>
                    <div className={styles.orderDate}>
                      <FaCalendarAlt className={styles.dateIcon} />
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      }) : '—'}
                    </div>
                  </div>
                  <div className={`${styles.orderStatus} ${statusClass(order.status)}`}>
                    {statusIcon(order.status)} {order.status}
                  </div>
                </div>
                
                <div className={styles.customerSection}>
                  <div className={styles.customerAvatarContainer}>
                    <FaUserCircle className={styles.customerAvatar} />
                  </div>
                  <div className={styles.customerDetails}>
                    <div className={styles.customerName}>{order.customerName || order.userId?.fullName || 'Unknown Customer'}</div>
                    <div className={styles.customerEmail}>{order.userId?.email || 'No email provided'}</div>
                  </div>
                </div>
                
                <div className={styles.customizationDetails}>
                  <h4 className={styles.detailsTitle}>Customization Details</h4>
                  <div className={styles.detailsContent}>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Title:</span>
                      <span className={styles.detailValue}>{order.details?.title || 'Customization'}</span>
                    </div>
                    {order.details?.description && (
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Description:</span>
                        <span className={styles.detailValue}>{order.details.description}</span>
                      </div>
                    )}
                    <div className={styles.detailsRow}>
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Quantity:</span>
                        <span className={styles.detailValue}>{order.details?.quantity || 1}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Price:</span>
                        {order.details?.isOnSale && order.details?.salePercentage > 0 ? (
                          <>
                            <span className={styles.detailValue} style={{ textDecoration: 'line-through', color: '#f00' }}>
                              Rs {order.details?.price}
                            </span>
                            <span className={styles.detailValue} style={{ color: '#28a745', fontWeight: 'bold', marginLeft: 8 }}>
                              Sale: Rs {Math.round(order.details?.price - (order.details?.price * order.details?.salePercentage / 100))}
                            </span>
                          </>
                        ) : (
                          <span className={styles.detailValue}>Rs {order.details?.price || '-'}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className={styles.orderActions}>
                  {order.status === 'Pending' && (
                    <div className={styles.pendingActions}>
                      <button 
                        className={styles.acceptButton}
                        onClick={() => handleAction(order._id, 'accept')}
                        disabled={actionLoading}
                      >
                        <FaCheck className={styles.buttonIcon} /> Accept
                      </button>
                      <button 
                        className={styles.rejectButton}
                        onClick={() => handleAction(order._id, 'reject')}
                        disabled={actionLoading}
                      >
                        <FaTimes className={styles.buttonIcon} /> Reject
                      </button>
                    </div>
                  )}
                  <button 
                    className={styles.detailsButton}
                    onClick={() => setDetailsModal(order)}
                  >
                    <FaEye className={styles.buttonIcon} /> View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Table View */}
        {!loading && filteredOrders.length > 0 && viewMode === 'table' && (
          <div className={styles.ordersTableWrapper}>
            <table className={styles.ordersTable}>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Title</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map(order => (
                  <tr key={order._id}>
                    <td className={styles.orderIdCell}>#{order._id.slice(-8).toUpperCase()}</td>
                    <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                    <td>
                      <div className={styles.customerCell}>
                        <div className={styles.customerName}>{order.customerName || order.userId?.fullName || 'Unknown'}</div>
                        <div className={styles.customerEmail}>{order.userId?.email || ''}</div>
                      </div>
                    </td>
                    <td>{order.details?.title || 'Customization'}</td>
                    <td>{order.details?.quantity || 1}</td>
                    <td>Rs {order.details?.price || '-'}</td>
                    <td><span className={`${styles.statusBadge} ${statusClass(order.status)}`}>{order.status}</span></td>
                    <td>
                      <div className={styles.tableActions}>
                        {order.status === 'Pending' && (
                          <>
                            <button 
                              className={styles.acceptButton} 
                              onClick={() => handleAction(order._id, 'accept')} 
                              disabled={actionLoading}
                              title="Accept Order"
                            >
                              <FaCheck />
                            </button>
                            <button 
                              className={styles.rejectButton} 
                              onClick={() => handleAction(order._id, 'reject')} 
                              disabled={actionLoading}
                              title="Reject Order"
                            >
                              <FaTimes />
                            </button>
                          </>
                        )}
                        <button 
                          className={styles.detailsButton} 
                          onClick={() => setDetailsModal(order)}
                          title="View Details"
                        >
                          <FaEye />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
                <h3 className={styles.modalTitle}>Customization Order Details</h3>
                <button 
                  className={styles.modalClose}
                  onClick={() => setDetailsModal(null)}
                >
                  ×
                </button>
              </div>
              <div className={styles.modalContent}>
                <div className={styles.modalSection}>
                  <h4 className={styles.modalSectionTitle}>Order Information</h4>
                  <div className={styles.modalInfoGrid}>
                    <div className={styles.modalInfoItem}>
                      <span className={styles.infoLabel}>Order ID:</span>
                      <span className={styles.infoValue}>#{detailsModal._id.slice(-8).toUpperCase()}</span>
                    </div>
                    <div className={styles.modalInfoItem}>
                      <span className={styles.infoLabel}>Date:</span>
                      <span className={styles.infoValue}>
                        {detailsModal.createdAt ? new Date(detailsModal.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        }) : '—'}
                      </span>
                    </div>
                    <div className={styles.modalInfoItem}>
                      <span className={styles.infoLabel}>Status:</span>
                      <span className={`${styles.statusBadge} ${statusClass(detailsModal.status)}`}>
                        {detailsModal.status}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className={styles.modalSection}>
                  <h4 className={styles.modalSectionTitle}>Customer Details</h4>
                  <div className={styles.customerInfo}>
                    <div className={styles.customerAvatarContainer}>
                      <FaUserCircle className={styles.customerAvatar} />
                    </div>
                    <div className={styles.customerDetails}>
                      <div className={styles.customerName}>{detailsModal.customerName || detailsModal.userId?.fullName || 'Unknown Customer'}</div>
                      <div className={styles.customerEmail}>{detailsModal.userId?.email || 'No email provided'}</div>
                    </div>
                  </div>
                </div>
                
                <div className={styles.modalSection}>
                  <h4 className={styles.modalSectionTitle}>Customization Details</h4>
                  <div className={styles.customizationInfo}>
                    <div className={styles.customizationHeader}>
                      <div className={styles.customizationIcon}>
                        <FaPenNib />
                      </div>
                      <div className={styles.customizationTitle}>
                        <h5>{detailsModal.details?.title || 'Customization'}</h5>
                        <div className={styles.customizationMeta}>
                          <span className={styles.customizationQuantity}>Quantity: {detailsModal.details?.quantity || 1}</span>
                          <span className={styles.customizationPrice}>Rs {detailsModal.details?.price || '-'}</span>
                                                {detailsModal.details?.isOnSale && detailsModal.details?.salePercentage > 0 ? (
                                                  <>
                                                    <span className={styles.customizationPrice} style={{ textDecoration: 'line-through', color: '#f00' }}>
                                                      Rs {detailsModal.details?.price}
                                                    </span>
                                                    <span className={styles.customizationPrice} style={{ color: '#28a745', fontWeight: 'bold', marginLeft: 8 }}>
                                                      Sale: Rs {Math.round(detailsModal.details?.price - (detailsModal.details?.price * detailsModal.details?.salePercentage / 100))}
                                                    </span>
                                                  </>
                                                ) : (
                                                  <span className={styles.customizationPrice}>Rs {detailsModal.details?.price || '-'}</span>
                                                )}
                        </div>
                      </div>
                    </div>
                    {/* Show all customization fields if present */}
                    {detailsModal.details?.description && (
                      <div className={styles.customizationDescription}>
                        <span className={styles.descriptionLabel}>Description:</span>
                        <p className={styles.descriptionText}>{detailsModal.details.description}</p>
                      </div>
                    )}
                    {detailsModal.details?.color && (
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Color:</span>
                        <span className={styles.detailValue}>{detailsModal.details.color}</span>
                      </div>
                    )}
                    {detailsModal.details?.selectedColor && (
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Selected Color:</span>
                        <span className={styles.detailValue}>{detailsModal.details.selectedColor}</span>
                      </div>
                    )}
                    {detailsModal.details?.selectedSize && (
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Selected Size:</span>
                        <span className={styles.detailValue}>{detailsModal.details.selectedSize}</span>
                      </div>
                    )}
                    {detailsModal.details?.customMeasurements && (
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Custom Measurements:</span>
                        <span className={styles.detailValue}>{detailsModal.details.customMeasurements}</span>
                      </div>
                    )}
                    {detailsModal.details?.customizationDetails && (
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Customer Instructions:</span>
                        <span className={styles.detailValue}>{detailsModal.details.customizationDetails}</span>
                      </div>
                    )}
                    {/* Show any other options if present */}
                    {detailsModal.details?.options && typeof detailsModal.details.options === 'object' && (
                      Object.entries(detailsModal.details.options).map(([key, value]) => (
                        <div className={styles.detailItem} key={key}>
                          <span className={styles.detailLabel}>{key}:</span>
                          <span className={styles.detailValue}>{String(value)}</span>
                        </div>
                      ))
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

export default CustomizationOrders;