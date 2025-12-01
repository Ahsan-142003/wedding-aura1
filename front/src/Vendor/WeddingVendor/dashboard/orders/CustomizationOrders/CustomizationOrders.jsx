import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import ProductOrderStyle from '../ProductOrders/ProductOrders.module.css'; // Using shared styles
// import CustomizationOrder from './CustomizationOrder.module.css';
import { FaUserCircle, FaBoxOpen, FaCalendarAlt, FaEye, FaCheck, FaTimes, FaPenNib } from 'react-icons/fa';
import Sidebar from '../../../sidebar/Sidebar';
import TopLayout from '../../../sidebar/TopLayout';

// Resolve image paths
const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

// Consistent status styling
const getStatusClass = (status) => {
  switch (status) {
    case 'Accepted': return ProductOrderStyle.productStatusAccepted;
    case 'Rejected': return ProductOrderStyle.productStatusRejected;
    case 'Fulfilled': return ProductOrderStyle.productStatusFulfilled;
    default: return ProductOrderStyle.productStatusPending;
  }
};

const getStatusIcon = (status) => {
  switch (status) {
    case 'Accepted': return '✅';
    case 'Rejected': return '❌';
    case 'Fulfilled': return '🚀';
    default: return '⏳';
  }
};

const CustomizationOrders = () => {
  const navigate = useNavigate();
  const [customizationOrders, setCustomizationOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [detailsModalData, setDetailsModalData] = useState(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewMode, setViewMode] = useState('card');

  const [isDarkTheme, setIsDarkTheme] = useState(() => {
    try {
      return localStorage.getItem('vendorDarkMode') === 'true';
    } catch (e) {
      return false;
    }
  });

  const vendorInfo = JSON.parse(localStorage.getItem('vendorInfo'));
  const vendorId = vendorInfo ? vendorInfo._id : null;

  const fetchCustomizationOrders = async () => {
    if (!vendorId) return;
    setIsLoading(true);
    setErrorMessage('');
    try {
      // Do NOT send Authorization header for this GET request
      const response = await axios.get(`http://localhost:5000/api/customize-orders/vendor/${vendorId}`);
      setCustomizationOrders(Array.isArray(response.data.orders) ? response.data.orders : []);
    } catch (err) {
      setErrorMessage('Failed to load customization orders.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomizationOrders();
  }, [vendorId]);

  useEffect(() => {
    try {
      if (isDarkTheme) {
        document.body.classList.add('vendorDarkMode');
        localStorage.setItem('vendorDarkMode', 'true');
      } else {
        document.body.classList.remove('vendorDarkMode');
        localStorage.setItem('vendorDarkMode', 'false');
      }
    } catch (e) {
      // ignore
    }
  }, [isDarkTheme]);

  const updateOrderStatus = async (orderId, action) => {
    setIsActionLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:5000/api/customize-orders/${orderId}/${action}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchCustomizationOrders();
    } catch (err) {
      alert('Failed to update status.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const filteredOrders = customizationOrders.filter(order => {
    if (statusFilter === 'All') return true;
    return order.status === statusFilter;
  });

  // Revenue should NOT be affected by filter; only count delivered orders
  const calculateTotalRevenue = () => {
    return customizationOrders.reduce((total, order) => {
      if (order.status === 'Delivered' && order.details?.price) {
        const price = order.details.price || 0;
        const quantity = order.details.quantity || 1;
        return total + (price * quantity);
      }
      return total;
    }, 0);
  };

  const getOrderStatistics = () => {
    return customizationOrders.reduce((stats, order) => {
      stats.total++;
      if (order.status === 'Pending') stats.pending++;
      if (order.status === 'Accepted') stats.accepted++;
      if (order.status === 'Delivered') stats.delivered++;
      if (order.status === 'Rejected') stats.rejected++;
      if (order.status === 'Fulfilled') stats.fulfilled++;
      return stats;
    }, { total: 0, pending: 0, accepted: 0, delivered: 0, rejected: 0, fulfilled: 0 });
  };


  // Mark as delivered/undelivered
  const toggleDelivered = async (orderId, isDelivered) => {
    setIsActionLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/customize-orders/${orderId}/${isDelivered ? 'undelivered' : 'delivered'}`,
        {}, { headers: { Authorization: `Bearer ${token}` } });
      await fetchCustomizationOrders();
    } catch (err) {
      alert('Failed to update delivery status.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const orderStats = getOrderStatistics();

  return (
    <div className={`${ProductOrderStyle.productDashboardContainer} ${isDarkTheme ? ProductOrderStyle.darkTheme : ''}`}>
      <div className={ProductOrderStyle.productSidebarSection}><Sidebar /></div>

      <main className={ProductOrderStyle.productMainSection}>
        {/* Back Button */}
        <button
          style={{
            marginBottom: '1.2rem',
            background: '#6f42c1',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: '0.5rem 1.2rem',
            fontWeight: 600,
            fontSize: '1rem',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(111,66,193,0.08)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
          onClick={() => navigate('/wedding/orders')}
        >
          <span style={{fontSize: '1.2rem', lineHeight: 1, display: 'inline-block', transform: 'translateY(1px)'}}>&larr;</span>
          Back to Orders
        </button>

        <TopLayout onThemeToggle={() => setIsDarkTheme(prev => !prev)} isDarkMode={isDarkTheme} />

        <div className={ProductOrderStyle.productStatsGrid}>
          {/* Stats Cards */}
          <div className={ProductOrderStyle.productStatCard}><div className={ProductOrderStyle.productStatIconTotal}><FaBoxOpen /></div><div className={ProductOrderStyle.productStatContent}><span className={ProductOrderStyle.productStatNumber}>{orderStats.total}</span><span className={ProductOrderStyle.productStatLabel}>Total Orders</span></div></div>
          <div className={ProductOrderStyle.productStatCard}><div className={ProductOrderStyle.productStatIconPending}><div className={ProductOrderStyle.productPendingDot}></div></div><div className={ProductOrderStyle.productStatContent}><span className={ProductOrderStyle.productStatNumber}>{orderStats.pending}</span><span className={ProductOrderStyle.productStatLabel}>Pending</span></div></div>
          <div className={ProductOrderStyle.productStatCard}><div className={ProductOrderStyle.productStatIconAccepted}><FaCheck /></div><div className={ProductOrderStyle.productStatContent}><span className={ProductOrderStyle.productStatNumber}>{orderStats.accepted}</span><span className={ProductOrderStyle.productStatLabel}>Accepted</span></div></div>
          <div className={ProductOrderStyle.productStatCard}><div className={ProductOrderStyle.productStatIconAccepted}><FaCheck /></div><div className={ProductOrderStyle.productStatContent}><span className={ProductOrderStyle.productStatNumber}>{orderStats.delivered}</span><span className={ProductOrderStyle.productStatLabel}>Delivered</span></div></div>
          <div className={ProductOrderStyle.productStatCard}><div className={ProductOrderStyle.productStatIconRevenue}><span className={ProductOrderStyle.productRsIcon}>Rs</span></div><div className={ProductOrderStyle.productStatContent}><span className={ProductOrderStyle.productStatNumber}>Rs {calculateTotalRevenue()}</span><span className={ProductOrderStyle.productStatLabel}>Total Revenue</span></div></div>
        </div>

        <div className={ProductOrderStyle.productFilterSection}>
          {/* Filter & View Toggle */}
          <div className={ProductOrderStyle.productFilterGroup}>
            <label className={ProductOrderStyle.productFilterLabel}>Filter by Status:</label>
            <select className={ProductOrderStyle.productFilterSelect} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Orders</option>
              <option value="Pending">Pending</option>
              <option value="Accepted">Accepted</option>
              <option value="Delivered">Delivered</option>
              <option value="Rejected">Rejected</option>
              {/* <option value="Fulfilled">Fulfilled</option> */}
            </select>
          </div>
          <div className={ProductOrderStyle.productFilterRightGroup}>
            <div className={ProductOrderStyle.productResultsCount}>Showing {filteredOrders.length} of {customizationOrders.length} orders</div>
            <div className={ProductOrderStyle.productViewToggle}>
              <button className={viewMode === 'card' ? ProductOrderStyle.productActiveViewBtn : ProductOrderStyle.productViewBtn} onClick={() => setViewMode('card')}>Card View</button>
              <button className={viewMode === 'table' ? ProductOrderStyle.productActiveViewBtn : ProductOrderStyle.productViewBtn} onClick={() => setViewMode('table')}>Table View</button>
            </div>
          </div>
        </div>
        
        {errorMessage && <div className={ProductOrderStyle.productErrorMessage}><div className={ProductOrderStyle.productErrorIcon}>⚠️</div><div className={ProductOrderStyle.productErrorText}>{errorMessage}</div></div>}

        {!isLoading && filteredOrders.length === 0 && (
          <div className={ProductOrderStyle.productEmptyState}>
            <div className={ProductOrderStyle.productEmptyIcon}>📦</div>
            <h3 className={ProductOrderStyle.productEmptyTitle}>No Customization Orders</h3>
            <p className={ProductOrderStyle.productEmptyText}>{statusFilter === 'All' ? "When customers request customizations, they'll appear here." : `No orders with '${statusFilter}' status found.`}</p>
          </div>
        )}

        {/* Card View */}
        {!isLoading && viewMode === 'card' && (
          <div className={ProductOrderStyle.productOrdersGrid}>
            {filteredOrders.map((order, index) => {
              const isDelivered = order.status === 'Delivered';
              return (
              <div className={ProductOrderStyle.productOrderCard} key={order._id}>
                <div className={ProductOrderStyle.productOrderHeader}>
                  <div className={ProductOrderStyle.productOrderInfo}>
                    <div className={ProductOrderStyle.productOrderId}><FaBoxOpen className={ProductOrderStyle.productOrderIcon} />{`Order ${index + 1}`}</div>
                    <div className={ProductOrderStyle.productOrderDate}><FaCalendarAlt className={ProductOrderStyle.productDateIcon} />{new Date(order.createdAt).toLocaleDateString('en-IN')}</div>
                  </div>
                  <div className={ProductOrderStyle.productOrderTotal}><span className={ProductOrderStyle.productRsPrefix}>Rs</span>{(order.details?.price || 0) * (order.details?.quantity || 1)}</div>
                </div>
                
                <div className={ProductOrderStyle.productCustomerSection}><FaUserCircle className={ProductOrderStyle.productCustomerAvatar} /><div className={ProductOrderStyle.productCustomerDetails}><div className={ProductOrderStyle.productCustomerName}>{order.userId?.fullName || 'Unknown'}</div><div className={ProductOrderStyle.productCustomerEmail}>{order.userId?.email}</div></div></div>
                
                <div className={ProductOrderStyle.productItemsSection}>
                  <h4 className={ProductOrderStyle.productItemsTitle}>Order Items</h4>
                  <div className={ProductOrderStyle.productItemsGrid}>
                    <div className={ProductOrderStyle.productItemCard}>
                      <div className={ProductOrderStyle.productItemImageContainer}>
                        {/* Show actual image if available, else fallback to icon */}
                        {order.details?.image ? (
                          <img
                            src={getImageUrl(order.details.image)}
                            alt={order.details?.title || 'Product'}
                            className={ProductOrderStyle.productItemImage}
                            style={{ width: 56, height: 56, borderRadius: 8, objectFit: 'cover', background: '#222' }}
                          />
                        ) : (
                          <div className={ProductOrderStyle.productItemImagePlaceholder}><FaPenNib /></div>
                        )}
                        <div className={ProductOrderStyle.productItemStatusBadge}>{getStatusIcon(order.status)}</div>
                      </div>
                      <div className={ProductOrderStyle.productItemDetails}>
                        <h5 className={ProductOrderStyle.productItemName}>{order.details?.title || 'No Title'}</h5>
                        <div className={ProductOrderStyle.productItemMeta}><span className={ProductOrderStyle.productItemQuantity}>Qty: {order.details?.quantity || 1}</span><span className={ProductOrderStyle.productItemPrice}>Rs {order.details?.price || 0}</span></div>
                        <div className={ProductOrderStyle.productItemStatus}>Status: <span className={getStatusClass(order.status)}>{order.status}</span></div>
                        <div className={ProductOrderStyle.productItemActions}>
                          {order.status === 'Pending' && (
                            <div className={ProductOrderStyle.productActionButtons}>
                              <button className={ProductOrderStyle.productAcceptButton} onClick={() => updateOrderStatus(order._id, 'accept')} disabled={isActionLoading}><FaCheck className={ProductOrderStyle.productButtonIcon} />Accept</button>
                              <button className={ProductOrderStyle.productRejectButton} onClick={() => updateOrderStatus(order._id, 'reject')} disabled={isActionLoading}><FaTimes className={ProductOrderStyle.productButtonIcon} />Reject</button>
                            </div>
                          )}
                          {order.status === 'Accepted' && !isDelivered && (
                            <button
                              className={ProductOrderStyle.productDeliveredButton}
                              onClick={() => toggleDelivered(order._id, false)}
                              disabled={isActionLoading}
                            >Mark as Delivered</button>
                          )}
                          {order.status === 'Delivered' && (
                            <button
                              className={ProductOrderStyle.productDeliveredButton}
                              onClick={() => toggleDelivered(order._id, true)}
                              disabled={isActionLoading}
                              style={{ background: '#dc3545', color: '#fff', opacity: 0.95 }}
                            >Cancel Delivered</button>
                          )}
                          <button className={ProductOrderStyle.productDetailsButton} onClick={() => setDetailsModalData(order)}><FaEye className={ProductOrderStyle.productButtonIcon} />Details</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
            })}
          </div>
        )}

        {/* Table View */}
        {!isLoading && viewMode === 'table' && (
          <div className={ProductOrderStyle.productOrdersTableWrapper}>
            <table className={ProductOrderStyle.productOrdersTable}>
              <thead><tr><th>No.</th><th>Date</th><th>Customer</th><th>Title</th><th>Qty</th><th>Price</th><th>Status</th><th>Revenue (Delivered)</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredOrders.map((order, index) => (
                  <tr key={order._id}>
                    <td>{index + 1}</td>
                    <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                    <td><div>{order.userId?.fullName || 'Unknown'}</div><div className={ProductOrderStyle.productTableEmail}>{order.userId?.email}</div></td>
                    <td>{order.details?.title || 'No Title'}</td>
                    <td>{order.details?.quantity || 1}</td>
                    <td>Rs {order.details?.price || 0}</td>
                    <td><span className={getStatusClass(order.status)}>{order.status}</span></td>
                    <td>{order.status === 'Delivered' ? `Rs ${(order.details?.price || 0) * (order.details?.quantity || 1)}` : '-'}</td>
                    <td>
                      {order.status === 'Pending' && (
                        <><button className={ProductOrderStyle.productAcceptButton} onClick={() => updateOrderStatus(order._id, 'accept')} disabled={isActionLoading}><FaCheck /></button>
                        <button className={ProductOrderStyle.productRejectButton} onClick={() => updateOrderStatus(order._id, 'reject')} disabled={isActionLoading}><FaTimes /></button></>
                      )}
                      {order.status === 'Accepted' && (
                        <button
                          className={ProductOrderStyle.productDeliveredButton}
                          onClick={() => toggleDelivered(order._id, false)}
                          disabled={isActionLoading}
                        >Mark as Delivered</button>
                      )}
                      {order.status === 'Delivered' && (
                        <button
                          className={ProductOrderStyle.productDeliveredButton}
                          onClick={() => toggleDelivered(order._id, true)}
                          disabled={isActionLoading}
                          style={{ background: '#dc3545', color: '#fff', opacity: 0.95 }}
                        >Cancel Delivered</button>
                      )}
                      <button className={ProductOrderStyle.productDetailsButton} onClick={() => setDetailsModalData(order)}><FaEye /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isLoading && <div className={ProductOrderStyle.productLoadingState}><div className={ProductOrderStyle.productLoadingSpinner}></div><p className={ProductOrderStyle.productLoadingText}>Loading Customization Orders...</p></div>}
        
        {/* Details Modal */}
        {detailsModalData && (
          <div className={ProductOrderStyle.productModalOverlay} onClick={() => setDetailsModalData(null)}>
            <div className={ProductOrderStyle.productModalContainer} onClick={e => e.stopPropagation()}>
              <div className={ProductOrderStyle.productModalHeader}>
                <h3 className={ProductOrderStyle.productModalTitle}>Customization Details</h3>
                <button className={ProductOrderStyle.productModalClose} onClick={() => setDetailsModalData(null)}>×</button>
              </div>
              <div className={ProductOrderStyle.productModalContent}>
                <div className={ProductOrderStyle.productModalDetails}>
                  <h4 className={ProductOrderStyle.productModalProductName}>{detailsModalData.details?.title}</h4>
                  <div className={ProductOrderStyle.productModalInfoGrid}>
                    {/* Title */}
                    <div className={ProductOrderStyle.productModalInfoItem}>
                      <span className={ProductOrderStyle.productInfoLabel}>Title:</span>
                      <span className={ProductOrderStyle.productInfoValue}>{detailsModalData.details?.title || '-'}</span>
                    </div>
                    {/* Quantity */}
                    <div className={ProductOrderStyle.productModalInfoItem}>
                      <span className={ProductOrderStyle.productInfoLabel}>Quantity:</span>
                      <span className={ProductOrderStyle.productInfoValue}>{detailsModalData.details?.quantity || 1}</span>
                    </div>
                    {/* Price per unit */}
                    <div className={ProductOrderStyle.productModalInfoItem}>
                      <span className={ProductOrderStyle.productInfoLabel}>Price per unit:</span>
                      <span className={ProductOrderStyle.productInfoValue}>{detailsModalData.details?.price || '-'}</span>
                    </div>
                    {/* Total price */}
                    <div className={ProductOrderStyle.productModalInfoItem}>
                      <span className={ProductOrderStyle.productInfoLabel}>Total price:</span>
                      <span className={ProductOrderStyle.productInfoValue}>{(detailsModalData.details?.price && detailsModalData.details?.quantity) ? (detailsModalData.details.price * detailsModalData.details.quantity) : detailsModalData.details?.price || '-'}</span>
                    </div>
                    {/* Image */}
                    {detailsModalData.details?.image && (
                      <div className={ProductOrderStyle.productModalInfoItem} style={{gridColumn:'1/3'}}>
                        <span className={ProductOrderStyle.productInfoLabel}>Image:</span>
                        <img src={getImageUrl(detailsModalData.details.image)} alt="Product" style={{maxWidth:'80px',maxHeight:'80px',borderRadius:'8px',marginLeft:'0.5rem',background:'#222'}} />
                      </div>
                    )}
                    {/* Options (without deliveryFee, pretty customizationDetails) */}
                    {detailsModalData.details?.options && typeof detailsModalData.details.options === 'object' && !Array.isArray(detailsModalData.details.options) ? (
                      <div className={ProductOrderStyle.productModalInfoItem} style={{gridColumn:'1/3'}}>
                        <span className={ProductOrderStyle.productInfoLabel}>Options:</span>
                        <span className={ProductOrderStyle.productInfoValue}>
                          {Object.entries(detailsModalData.details.options).filter(([k]) => k !== 'deliveryFee').length === 0 ? '-' : (
                            <ul style={{margin:0,paddingLeft:'1.1em'}}>
                              {Object.entries(detailsModalData.details.options)
                                .filter(([k]) => k !== 'deliveryFee')
                                .map(([k,v]) => {
                                  if (k === 'customizationDetails') {
                                    // Try to parse and show as simple text
                                    let text = '';
                                    if (typeof v === 'string') {
                                      try {
                                        const parsed = JSON.parse(v);
                                        if (typeof parsed === 'object' && parsed !== null) {
                                          text = Object.entries(parsed).map(([pk, pv]) => `${pk}: ${pv}`).join(', ');
                                        } else {
                                          text = String(parsed);
                                        }
                                      } catch (e) {
                                        text = v.replace(/[{}\[\]"]+/g, '');
                                      }
                                    } else if (typeof v === 'object' && v !== null) {
                                      text = Object.entries(v).map(([pk, pv]) => `${pk}: ${pv}`).join(', ');
                                    } else {
                                      text = String(v).replace(/[{}\[\]"]+/g, '');
                                    }
                                    return <li key={k}><b>{k}:</b> {text || '-'}</li>;
                                  }
                                  return <li key={k}><b>{k}:</b> {String(v)}</li>;
                                })}
                            </ul>
                          )}
                        </span>
                      </div>
                    ) : null}
                    {/* Status */}
                    <div className={ProductOrderStyle.productModalInfoItem} style={{gridColumn:'1/3'}}>
                      <span className={ProductOrderStyle.productInfoLabel}>Status:</span>
                      <span className={getStatusClass(detailsModalData.status)}>{detailsModalData.status}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className={ProductOrderStyle.productModalActions}>
                <button className={ProductOrderStyle.productModalCloseButton} onClick={() => setDetailsModalData(null)}>Close</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default CustomizationOrders;