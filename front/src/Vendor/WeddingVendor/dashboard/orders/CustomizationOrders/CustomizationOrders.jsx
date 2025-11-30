import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Sidebar from '../../../sidebar/Sidebar';
import TopLayout from '../../../sidebar/TopLayout';
import CustomizeOrderStyle from './CustomizationOrders.module.css';
import { FaUserCircle, FaBoxOpen, FaCalendarAlt, FaRupeeSign, FaSync, FaEye, FaCheck, FaTimes, FaShoppingBag, FaFilter, FaTable, FaTh, FaPenNib } from 'react-icons/fa';

// Resolve image paths coming from backend: absolute URLs or server-relative paths
const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const getStatusClass = (status) => {
  switch (status) {
    case 'Accepted': return CustomizeOrderStyle.customizeStatusAccepted;
    case 'Rejected': return CustomizeOrderStyle.customizeStatusRejected;
    case 'Fulfilled': return CustomizeOrderStyle.customizeStatusFulfilled;
    default: return CustomizeOrderStyle.customizeStatusPending;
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
  const [customizeOrders, setCustomizeOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [detailsModalData, setDetailsModalData] = useState(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewMode, setViewMode] = useState('card');

  // Dark theme state (persisted). Uses same localStorage key as TopLayout fallback
  const [isDarkTheme, setIsDarkTheme] = useState(() => {
    try {
      return localStorage.getItem('vendorDarkMode') === 'true';
    } catch (e) {
      return false;
    }
  });

  const vendorData = JSON.parse(localStorage.getItem('vendorInfo'));
  const vendorId = vendorData ? vendorData._id : null;

  const fetchCustomizeOrders = async () => {
    // Guard: ensure we have vendorId and token before calling API
    if (!vendorId) {
      setErrorMessage('Vendor not authenticated. Please sign in.');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      setErrorMessage('Missing auth token. Please sign in.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await axios.get(`http://localhost:5000/api/customize-orders/vendor/${vendorId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCustomizeOrders(response.data.orders || []);
    } catch (err) {
      // Better error messaging for common auth/network issues
      if (err.response) {
        // Server responded with a status code outside 2xx
        console.error('fetchCustomizeOrders error response:', err.response);
        if (err.response.status === 401) {
          setErrorMessage('Unauthorized (401). Your session may have expired — please sign in again.');
          // Clear stale auth so user can re-login
          try { localStorage.removeItem('token'); localStorage.removeItem('vendorInfo'); } catch(e){}
        } else if (err.response.data && err.response.data.message) {
          setErrorMessage(err.response.data.message);
        } else {
          setErrorMessage('Failed to load customization orders (server error)');
        }
      } else if (err.request) {
        // Request made but no response received
        console.error('fetchCustomizeOrders no response:', err.request);
        setErrorMessage('No response from server. Check your network or backend server.');
      } else {
        console.error('fetchCustomizeOrders error:', err.message);
        setErrorMessage('Failed to load customization orders');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { 
    fetchCustomizeOrders(); 
  }, [vendorId]);

  // Sync body class + localStorage whenever theme changes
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
      await fetchCustomizeOrders();
    } catch (err) {
      alert('Failed to update order status');
    } finally {
      setIsActionLoading(false);
    }
  };

  const filteredOrders = customizeOrders.filter(order => {
    if (statusFilter === 'All') return true;
    return order.status === statusFilter;
  });

  const calculateTotalRevenue = () => {
    let total = 0;
    filteredOrders.forEach(order => {
      if (order.status === 'Accepted' && order.details?.price) {
        total += order.details.price * (order.details.quantity || 1);
      }
    });
    return total;
  };

  const getOrderStatistics = () => {
    const statistics = {
      total: customizeOrders.length,
      pending: 0,
      accepted: 0,
      rejected: 0,
      fulfilled: 0
    };

    customizeOrders.forEach(order => {
      if (order.status === 'Pending') statistics.pending++;
      if (order.status === 'Accepted') statistics.accepted++;
      if (order.status === 'Rejected') statistics.rejected++;
      if (order.status === 'Fulfilled') statistics.fulfilled++;
    });

    return statistics;
  };

  const orderStats = getOrderStatistics();

  return (
    <div className={`${CustomizeOrderStyle.customizeDashboardContainer} ${isDarkTheme ? CustomizeOrderStyle.darkTheme : ''}`}>
      <div className={CustomizeOrderStyle.customizeSidebarSection}><Sidebar /></div>
      
      <main className={CustomizeOrderStyle.customizeMainSection}>
        <TopLayout onThemeToggle={() => setIsDarkTheme(prev => !prev)} isDarkMode={isDarkTheme} />

        {/* Statistics Overview */}
        <div className={CustomizeOrderStyle.customizeStatsGrid}>
          <div className={CustomizeOrderStyle.customizeStatCard}>
            <div className={CustomizeOrderStyle.customizeStatIconTotal}>
              <FaBoxOpen />
            </div>
            <div className={CustomizeOrderStyle.customizeStatContent}>
              <span className={CustomizeOrderStyle.customizeStatNumber}>{orderStats.total}</span>
              <span className={CustomizeOrderStyle.customizeStatLabel}>Total Orders</span>
            </div>
          </div>
          
          <div className={CustomizeOrderStyle.customizeStatCard}>
            <div className={CustomizeOrderStyle.customizeStatIconPending}>
              <div className={CustomizeOrderStyle.customizePendingDot}></div>
            </div>
            <div className={CustomizeOrderStyle.customizeStatContent}>
              <span className={CustomizeOrderStyle.customizeStatNumber}>{orderStats.pending}</span>
              <span className={CustomizeOrderStyle.customizeStatLabel}>Pending</span>
            </div>
          </div>
          
          <div className={CustomizeOrderStyle.customizeStatCard}>
            <div className={CustomizeOrderStyle.customizeStatIconAccepted}>
              <FaCheck />
            </div>
            <div className={CustomizeOrderStyle.customizeStatContent}>
              <span className={CustomizeOrderStyle.customizeStatNumber}>{orderStats.accepted}</span>
              <span className={CustomizeOrderStyle.customizeStatLabel}>Accepted</span>
            </div>
          </div>
          
          <div className={CustomizeOrderStyle.customizeStatCard}>
            <div className={CustomizeOrderStyle.customizeStatIconRevenue}>
              <span className={CustomizeOrderStyle.customizeRsIcon}>Rs</span>
            </div>
            <div className={CustomizeOrderStyle.customizeStatContent}>
              <span className={CustomizeOrderStyle.customizeStatNumber}>Rs {calculateTotalRevenue()}</span>
              <span className={CustomizeOrderStyle.customizeStatLabel}>Total Revenue</span>
            </div>
          </div>
        </div>

        {/* Filter Section */}
        <div className={CustomizeOrderStyle.customizeFilterSection}>
          <div className={CustomizeOrderStyle.customizeFilterGroup}>
            <label className={CustomizeOrderStyle.customizeFilterLabel}>Filter by Status:</label>
            <select 
              className={CustomizeOrderStyle.customizeFilterSelect} 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Orders</option>
              <option value="Pending">Pending</option>
              <option value="Accepted">Accepted</option>
              <option value="Rejected">Rejected</option>
              <option value="Fulfilled">Fulfilled</option>
            </select>
          </div>
          <div className={CustomizeOrderStyle.customizeFilterRightGroup}>
            <div className={CustomizeOrderStyle.customizeResultsCount}>
              Showing {filteredOrders.length} of {customizeOrders.length} orders
            </div>
            <div className={CustomizeOrderStyle.customizeViewToggle}>
              <button
                className={viewMode === 'card' ? CustomizeOrderStyle.customizeActiveViewBtn : CustomizeOrderStyle.customizeViewBtn}
                onClick={() => setViewMode('card')}
              >
                Card View
              </button>
              <button
                className={viewMode === 'table' ? CustomizeOrderStyle.customizeActiveViewBtn : CustomizeOrderStyle.customizeViewBtn}
                onClick={() => setViewMode('table')}
              >
                Table View
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {errorMessage && (
          <div className={CustomizeOrderStyle.customizeErrorMessage}>
            <div className={CustomizeOrderStyle.customizeErrorIcon}>⚠️</div>
            <div className={CustomizeOrderStyle.customizeErrorText}>{errorMessage}</div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && filteredOrders.length === 0 && (
          <div className={CustomizeOrderStyle.customizeEmptyState}>
            <div className={CustomizeOrderStyle.customizeEmptyIcon}>🎨</div>
            <h3 className={CustomizeOrderStyle.customizeEmptyTitle}>No Orders Found</h3>
            <p className={CustomizeOrderStyle.customizeEmptyText}>
              {statusFilter === 'All' 
                ? "You don't have any customization orders yet. They will appear here when customers place orders."
                : `No orders with ${statusFilter} status found.`
              }
            </p>
          </div>
        )}

        {/* Card View */}
        {!isLoading && filteredOrders.length > 0 && viewMode === 'card' && (
          <div className={CustomizeOrderStyle.customizeOrdersGrid}>
            {filteredOrders.map((order, orderIndex) => (
              <div className={CustomizeOrderStyle.customizeOrderCard} key={order._id}>
                {/* Order Header */}
                <div className={CustomizeOrderStyle.customizeOrderHeader}>
                  <div className={CustomizeOrderStyle.customizeOrderInfo}>
                    <div className={CustomizeOrderStyle.customizeOrderId}>
                      <FaPenNib className={CustomizeOrderStyle.customizeOrderIcon} />
                      {`Custom Order ${orderIndex + 1}`}
                    </div>
                    <div className={CustomizeOrderStyle.customizeOrderDate}>
                      <FaCalendarAlt className={CustomizeOrderStyle.customizeDateIcon} />
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      }) : '—'}
                    </div>
                  </div>
                  <div className={CustomizeOrderStyle.customizeOrderTotal}>
                    <span className={CustomizeOrderStyle.customizeRsPrefix}>Rs</span>
                    {order.details?.price || 0}
                  </div>
                </div>
                
                {/* Customer Info */}
                <div className={CustomizeOrderStyle.customizeCustomerSection}>
                  <FaUserCircle className={CustomizeOrderStyle.customizeCustomerAvatar} />
                  <div className={CustomizeOrderStyle.customizeCustomerDetails}>
                    <div className={CustomizeOrderStyle.customizeCustomerName}>
                      {order.customerName || order.userId?.fullName || 'Unknown Customer'}
                    </div>
                    <div className={CustomizeOrderStyle.customizeCustomerEmail}>
                      {order.userId?.email || 'No email provided'}
                    </div>
                  </div>
                </div>
                
                {/* Customization Details */}
                <div className={CustomizeOrderStyle.customizeItemsSection}>
                  <h4 className={CustomizeOrderStyle.customizeItemsTitle}>Customization Details</h4>
                  <div className={CustomizeOrderStyle.customizeItemsGrid}>
                    <div className={CustomizeOrderStyle.customizeItemCard}>
                      <div className={CustomizeOrderStyle.customizeItemImageContainer}>
                        {order.details?.image ? (
                          <img src={getImageUrl(order.details.image)} alt={order.details?.title} className={CustomizeOrderStyle.customizeItemImage} />
                        ) : (
                          <div className={CustomizeOrderStyle.customizeItemImagePlaceholder}>
                            <FaPenNib />
                          </div>
                        )}
                        <div className={CustomizeOrderStyle.customizeItemStatusBadge}>
                          {getStatusIcon(order.status)}
                        </div>
                      </div>
                      <div className={CustomizeOrderStyle.customizeItemDetails}>
                        <h5 className={CustomizeOrderStyle.customizeItemName}>{order.details?.title || 'Custom Order'}</h5>
                        <div className={CustomizeOrderStyle.customizeItemMeta}>
                          <span className={CustomizeOrderStyle.customizeItemQuantity}>Qty: {order.details?.quantity || 1}</span>
                          <span className={CustomizeOrderStyle.customizeItemPrice}>
                            {(() => {
                              const baseOriginal = order.details?.price || 0;
                              const isOnSale = !!order.details?.isOnSale;
                              const salePercent = Number(order.details?.salePercentage) || 0;
                              const salePrice = (isOnSale && salePercent > 0)
                                ? Math.round(baseOriginal * (1 - salePercent / 100))
                                : baseOriginal;
                              return (
                                <>
                                  Rs {salePrice}
                                  {baseOriginal > salePrice && (
                                    <span className={CustomizeOrderStyle.customizeOriginalPrice}>Rs {baseOriginal}</span>
                                  )}
                                  {isOnSale && salePercent > 0 && (
                                    <span className={CustomizeOrderStyle.customizeDiscountBadge}>{salePercent}% OFF</span>
                                  )}
                                </>
                              );
                            })()}
                          </span>
                        </div>
                        <div className={CustomizeOrderStyle.customizeItemStatus}>
                          Status: <span className={getStatusClass(order.status)}>{order.status}</span>
                        </div>
                        <div className={CustomizeOrderStyle.customizeItemActions}>
                          {order.status === 'Pending' && (
                            <div className={CustomizeOrderStyle.customizeActionButtons}>
                              <button 
                                className={CustomizeOrderStyle.customizeAcceptButton}
                                onClick={() => updateOrderStatus(order._id, 'accept')}
                                disabled={isActionLoading}
                              >
                                <FaCheck className={CustomizeOrderStyle.customizeButtonIcon} />
                                Accept
                              </button>
                              <button 
                                className={CustomizeOrderStyle.customizeRejectButton}
                                onClick={() => updateOrderStatus(order._id, 'reject')}
                                disabled={isActionLoading}
                              >
                                <FaTimes className={CustomizeOrderStyle.customizeButtonIcon} />
                                Reject
                              </button>
                            </div>
                          )}
                          <button 
                            className={CustomizeOrderStyle.customizeDetailsButton}
                            onClick={() => setDetailsModalData(order)}
                          >
                            <FaEye className={CustomizeOrderStyle.customizeButtonIcon} />
                            Details
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Table View */}
        {!isLoading && filteredOrders.length > 0 && viewMode === 'table' && (
          <div className={CustomizeOrderStyle.customizeOrdersTableWrapper}>
            <table className={CustomizeOrderStyle.customizeOrdersTable}>
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Customization</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Revenue (Accepted)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order, orderIndex) => (
                  <tr key={order._id}>
                    <td>{orderIndex + 1}</td>
                    <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                    <td>
                      <div>{order.customerName || order.userId?.fullName || 'Unknown'}</div>
                      <div className={CustomizeOrderStyle.customizeTableEmail}>{order.userId?.email || ''}</div>
                    </td>
                    <td>{order.details?.title || 'Custom Order'}</td>
                    <td>{order.details?.quantity || 1}</td>
                    <td>Rs {order.details?.price || 0}</td>
                    <td><span className={getStatusClass(order.status)}>{order.status}</span></td>
                    <td>{order.status === 'Accepted' ? `Rs ${order.details?.price * (order.details?.quantity || 1)}` : '-'}</td>
                    <td>
                      <div className={CustomizeOrderStyle.customizeActionButtonsContainer}>
                        {order.status === 'Pending' && (
                          <>
                            <button className={CustomizeOrderStyle.customizeAcceptButton} onClick={() => updateOrderStatus(order._id, 'accept')} disabled={isActionLoading}><FaCheck /></button>
                            <button className={CustomizeOrderStyle.customizeRejectButton} onClick={() => updateOrderStatus(order._id, 'reject')} disabled={isActionLoading}><FaTimes /></button>
                          </>
                        )}
                        <button className={CustomizeOrderStyle.customizeDetailsButton} onClick={() => setDetailsModalData(order)}><FaEye /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className={CustomizeOrderStyle.customizeLoadingState}>
            <div className={CustomizeOrderStyle.customizeLoadingSpinner}></div>
            <p className={CustomizeOrderStyle.customizeLoadingText}>Loading your orders...</p>
          </div>
        )}

        {/* Details Modal */}
        {detailsModalData && (
          <div className={CustomizeOrderStyle.customizeModalOverlay} onClick={() => setDetailsModalData(null)}>
            <div className={CustomizeOrderStyle.customizeModalContainer} onClick={e => e.stopPropagation()}>
              <div className={CustomizeOrderStyle.customizeModalHeader}>
                <h3 className={CustomizeOrderStyle.customizeModalTitle}>Customization Order Details</h3>
                <button 
                  className={CustomizeOrderStyle.customizeModalClose}
                  onClick={() => setDetailsModalData(null)}
                >
                  ×
                </button>
              </div>
              
              <div className={CustomizeOrderStyle.customizeModalContent}>
                <div className={CustomizeOrderStyle.customizeModalProduct}>
                  <div className={CustomizeOrderStyle.customizeModalImageContainer}>
                    {detailsModalData.details?.image ? (
                      <img 
                        src={getImageUrl(detailsModalData.details.image)} 
                        alt={detailsModalData.details?.title} 
                        className={CustomizeOrderStyle.customizeModalImage} 
                      />
                    ) : (
                      <div className={CustomizeOrderStyle.customizeModalImagePlaceholder}>
                        <FaPenNib />
                      </div>
                    )}
                  </div>
                  
                  <div className={CustomizeOrderStyle.customizeModalDetails}>
                    <h4 className={CustomizeOrderStyle.customizeModalProductName}>{detailsModalData.details?.title || 'Custom Order'}</h4>
                    
                    <div className={CustomizeOrderStyle.customizeModalInfoGrid}>
                      <div className={CustomizeOrderStyle.customizeModalInfoItem}>
                        <span className={CustomizeOrderStyle.customizeInfoLabel}>Quantity:</span>
                        <span className={CustomizeOrderStyle.customizeInfoValue}>{detailsModalData.details?.quantity || 1}</span>
                      </div>
                      <div className={CustomizeOrderStyle.customizeModalInfoItem}>
                        <span className={CustomizeOrderStyle.customizeInfoLabel}>Price:</span>
                        <span className={CustomizeOrderStyle.customizeInfoValue}>
                          {(() => {
                            const baseOriginal = detailsModalData.details?.price || 0;
                            const isOnSale = !!detailsModalData.details?.isOnSale;
                            const salePercent = Number(detailsModalData.details?.salePercentage) || 0;
                            const salePrice = (isOnSale && salePercent > 0)
                              ? Math.round(baseOriginal * (1 - salePercent / 100))
                              : baseOriginal;
                            return (
                              <>
                                Rs {salePrice}
                                {baseOriginal > salePrice && (
                                  <span className={CustomizeOrderStyle.customizeOriginalPrice}>Rs {baseOriginal}</span>
                                )}
                                {isOnSale && salePercent > 0 && (
                                  <span className={CustomizeOrderStyle.customizeDiscountBadge}>{salePercent}% OFF</span>
                                )}
                              </>
                            );
                          })()}
                        </span>
                      </div>
                      {detailsModalData.details?.color && (
                        <div className={CustomizeOrderStyle.customizeModalInfoItem}>
                          <span className={CustomizeOrderStyle.customizeInfoLabel}>Color:</span>
                          <span className={CustomizeOrderStyle.customizeInfoValue}>
                            <div className={CustomizeOrderStyle.customizeColorIndicator} style={{ backgroundColor: detailsModalData.details.color }}></div>
                            {detailsModalData.details.color}
                          </span>
                        </div>
                      )}
                      {detailsModalData.details?.selectedSize && (
                        <div className={CustomizeOrderStyle.customizeModalInfoItem}>
                          <span className={CustomizeOrderStyle.customizeInfoLabel}>Size:</span>
                          <span className={CustomizeOrderStyle.customizeInfoValue}>{detailsModalData.details.selectedSize}</span>
                        </div>
                      )}
                      {detailsModalData.details?.customMeasurements && (
                        <div className={CustomizeOrderStyle.customizeModalInfoItem}>
                          <span className={CustomizeOrderStyle.customizeInfoLabel}>Measurements:</span>
                          <span className={CustomizeOrderStyle.customizeInfoValue}>{detailsModalData.details.customMeasurements}</span>
                        </div>
                      )}
                      <div className={CustomizeOrderStyle.customizeModalInfoItem}>
                        <span className={CustomizeOrderStyle.customizeInfoLabel}>Status:</span>
                        <span className={getStatusClass(detailsModalData.status)}>
                          {detailsModalData.status}
                        </span>
                      </div>
                      <div className={CustomizeOrderStyle.customizeModalInfoItem}>
                        <span className={CustomizeOrderStyle.customizeInfoLabel}>Total:</span>
                        <span className={CustomizeOrderStyle.customizeInfoValue}>
                          {(() => {
                            const baseOriginal = detailsModalData.details?.price || 0;
                            const isOnSale = !!detailsModalData.details?.isOnSale;
                            const salePercent = Number(detailsModalData.details?.salePercentage) || 0;
                            const salePrice = (isOnSale && salePercent > 0)
                              ? Math.round(baseOriginal * (1 - salePercent / 100))
                              : baseOriginal;
                            const total = salePrice * (detailsModalData.details?.quantity || 1);
                            return `Rs ${total}`;
                          })()}
                        </span>
                      </div>
                    </div>
                    
                    {detailsModalData.details?.description && (
                      <div className={CustomizeOrderStyle.customizeModalDescription}>
                        <span className={CustomizeOrderStyle.customizeInfoLabel}>Description:</span>
                        <p className={CustomizeOrderStyle.customizeDescriptionText}>{detailsModalData.details.description}</p>
                      </div>
                    )}
                    
                    {detailsModalData.details?.customizationDetails && (
                      <div className={CustomizeOrderStyle.customizeModalDescription}>
                        <span className={CustomizeOrderStyle.customizeInfoLabel}>Customization Details:</span>
                        <p className={CustomizeOrderStyle.customizeDescriptionText}>{detailsModalData.details.customizationDetails}</p>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className={CustomizeOrderStyle.customizeModalActions}>
                  <button 
                    className={CustomizeOrderStyle.customizeModalCloseButton}
                    onClick={() => setDetailsModalData(null)}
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