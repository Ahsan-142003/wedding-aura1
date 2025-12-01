import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Sidebar from '../../../sidebar/Sidebar';
import TopLayout from '../../../sidebar/TopLayout';
import ProductOrderStyle from './ProductOrders.module.css';
import { FaUserCircle, FaBoxOpen, FaCalendarAlt, FaRupeeSign, FaSync, FaEye, FaCheck, FaTimes, FaShoppingBag } from 'react-icons/fa';

// Resolve image paths coming from backend: absolute URLs or server-relative paths
const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path.startsWith('/') ? path : '/' + path}`;
};

const getStatusClass = (status) => {
  switch (status) {
    case 'Accepted': return ProductOrderStyle.productStatusAccepted;
    case 'Rejected': return ProductOrderStyle.productStatusRejected;
    default: return ProductOrderStyle.productStatusPending;
  }
};

const getStatusIcon = (status) => {
  switch (status) {
    case 'Accepted': return '✅';
    case 'Rejected': return '❌';
    default: return '⏳';
  }
};

const ProductOrders = () => {
  const navigate = useNavigate();
  const [productOrders, setProductOrders] = useState([]);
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

  const fetchProductOrders = async () => {
    if (!vendorId) return;
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await axios.get(`http://localhost:5000/api/product-orders/vendor/${vendorId}`);
      setProductOrders(response.data || []);
    } catch (err) {
      setErrorMessage('Failed to load product orders');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { 
    fetchProductOrders(); 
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

  const updateItemStatus = async (orderId, itemId, vendorStatus) => {
    setIsActionLoading(true);
    try {
      await axios.put(`http://localhost:5000/api/product-orders/item/${orderId}/${itemId}/status`, { vendorStatus });
      await fetchProductOrders();
    } catch (err) {
      alert('Failed to update status');
    } finally {
      setIsActionLoading(false);
    }
  };

  const filteredOrders = productOrders.filter(order => {
    if (statusFilter === 'All') return true;
    return order.items.some(item => item.vendorStatus === statusFilter);
  });

  // Only count delivered items for revenue
  const calculateTotalRevenue = () => {
    let total = 0;
    productOrders.forEach(order => {
      order.items.forEach(item => {
        if (item.vendorStatus === 'Delivered') {
          total += item.lineTotal || (item.price * item.quantity);
        }
      });
    });
    return total;
  };
  // Toggle delivery status
  const toggleItemDelivered = async (orderId, itemId, isDelivered) => {
    setIsActionLoading(true);
    try {
      if (!isDelivered) {
        await axios.put(`http://localhost:5000/api/product-orders/item/${orderId}/${itemId}/delivered`);
      } else {
        await axios.put(`http://localhost:5000/api/product-orders/item/${orderId}/${itemId}/undelivered`);
      }
      await fetchProductOrders();
    } catch (err) {
      alert('Failed to update delivery status');
    } finally {
      setIsActionLoading(false);
    }
  };

  const getOrderStatistics = () => {
    const statistics = {
      total: productOrders.length,
      pending: 0,
      accepted: 0,
      delivered: 0,
      rejected: 0
    };

    productOrders.forEach(order => {
      order.items.forEach(item => {
        if (item.vendorStatus === 'Pending') statistics.pending++;
        if (item.vendorStatus === 'Accepted') statistics.accepted++;
        if (item.vendorStatus === 'Delivered') statistics.delivered++;
        if (item.vendorStatus === 'Rejected') statistics.rejected++;
      });
    });

    return statistics;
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

        {/* Statistics Overview */}
        <div className={ProductOrderStyle.productStatsGrid}>
          <div className={ProductOrderStyle.productStatCard}>
            <div className={ProductOrderStyle.productStatIconTotal}>
              <FaBoxOpen />
            </div>
            <div className={ProductOrderStyle.productStatContent}>
              <span className={ProductOrderStyle.productStatNumber}>{orderStats.total}</span>
              <span className={ProductOrderStyle.productStatLabel}>Total Orders</span>
            </div>
          </div>
          
          <div className={ProductOrderStyle.productStatCard}>
            <div className={ProductOrderStyle.productStatIconPending}>
              <div className={ProductOrderStyle.productPendingDot}></div>
            </div>
            <div className={ProductOrderStyle.productStatContent}>
              <span className={ProductOrderStyle.productStatNumber}>{orderStats.pending}</span>
              <span className={ProductOrderStyle.productStatLabel}>Pending</span>
            </div>
          </div>
          
          <div className={ProductOrderStyle.productStatCard}>
            <div className={ProductOrderStyle.productStatIconAccepted}>
              <FaCheck />
            </div>
            <div className={ProductOrderStyle.productStatContent}>
              <span className={ProductOrderStyle.productStatNumber}>{orderStats.accepted}</span>
              <span className={ProductOrderStyle.productStatLabel}>Accepted</span>
            </div>
          </div>
          
          <div className={ProductOrderStyle.productStatCard}>
            <div className={ProductOrderStyle.productStatIconAccepted}>
              <FaCheck />
            </div>
            <div className={ProductOrderStyle.productStatContent}>
              <span className={ProductOrderStyle.productStatNumber}>{orderStats.delivered}</span>
              <span className={ProductOrderStyle.productStatLabel}>Delivered</span>
            </div>
          </div>
          
          <div className={ProductOrderStyle.productStatCard}>
            <div className={ProductOrderStyle.productStatIconRevenue}>
              <span className={ProductOrderStyle.productRsIcon}>Rs</span>
            </div>
            <div className={ProductOrderStyle.productStatContent}>
              <span className={ProductOrderStyle.productStatNumber}>Rs {calculateTotalRevenue()}</span>
              <span className={ProductOrderStyle.productStatLabel}>Total Revenue</span>
            </div>
          </div>
        </div>

        {/* Filter Section */}
        <div className={ProductOrderStyle.productFilterSection}>
          <div className={ProductOrderStyle.productFilterGroup}>
            <label className={ProductOrderStyle.productFilterLabel}>Filter by Status:</label>
            <select 
              className={ProductOrderStyle.productFilterSelect} 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Orders</option>
              <option value="Pending">Pending</option>
              <option value="Accepted">Accepted</option>
              <option value="Delivered">Delivered</option>
              <option value="Rejected">Rejected</option>
              {/* Fulfilled removed */}
            </select>
          </div>
          <div className={ProductOrderStyle.productFilterRightGroup}>
            <div className={ProductOrderStyle.productResultsCount}>
              Showing {filteredOrders.length} of {productOrders.length} orders
            </div>
            <div className={ProductOrderStyle.productViewToggle}>
              <button
                className={viewMode === 'card' ? ProductOrderStyle.productActiveViewBtn : ProductOrderStyle.productViewBtn}
                onClick={() => setViewMode('card')}
              >
                Card View
              </button>
              <button
                className={viewMode === 'table' ? ProductOrderStyle.productActiveViewBtn : ProductOrderStyle.productViewBtn}
                onClick={() => setViewMode('table')}
              >
                Table View
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {errorMessage && (
          <div className={ProductOrderStyle.productErrorMessage}>
            <div className={ProductOrderStyle.productErrorIcon}>⚠️</div>
            <div className={ProductOrderStyle.productErrorText}>{errorMessage}</div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && filteredOrders.length === 0 && (
          <div className={ProductOrderStyle.productEmptyState}>
            <div className={ProductOrderStyle.productEmptyIcon}>📦</div>
            <h3 className={ProductOrderStyle.productEmptyTitle}>No Orders Found</h3>
            <p className={ProductOrderStyle.productEmptyText}>
              {statusFilter === 'All' 
                ? "You don't have any product orders yet. They will appear here when customers place orders."
                : `No orders with ${statusFilter} status found.`
              }
            </p>
          </div>
        )}

        {/* Card View */}
        {!isLoading && filteredOrders.length > 0 && viewMode === 'card' && (
          <div className={ProductOrderStyle.productOrdersGrid}>
            {filteredOrders.map((order, orderIndex) => (
              <div className={ProductOrderStyle.productOrderCard} key={order._id}>
                {/* Order Header */}
                <div className={ProductOrderStyle.productOrderHeader}>
                  <div className={ProductOrderStyle.productOrderInfo}>
                    <div className={ProductOrderStyle.productOrderId}>
                      <FaBoxOpen className={ProductOrderStyle.productOrderIcon} />
                      {`Order ${orderIndex + 1}`}
                    </div>
                    <div className={ProductOrderStyle.productOrderDate}>
                      <FaCalendarAlt className={ProductOrderStyle.productDateIcon} />
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      }) : '—'}
                    </div>
                  </div>
                  <div className={ProductOrderStyle.productOrderTotal}>
                    <span className={ProductOrderStyle.productRsPrefix}>Rs</span>
                    {order.totalPrice || order.grandTotal || 0}
                  </div>
                </div>
                
                {/* Customer Info */}
                <div className={ProductOrderStyle.productCustomerSection}>
                  <FaUserCircle className={ProductOrderStyle.productCustomerAvatar} />
                  <div className={ProductOrderStyle.productCustomerDetails}>
                    <div className={ProductOrderStyle.productCustomerName}>
                      {order.userId?.fullName || 'Unknown Customer'}
                    </div>
                    <div className={ProductOrderStyle.productCustomerEmail}>
                      {order.userId?.email || 'No email provided'}
                    </div>
                  </div>
                </div>
                
                {/* Order Items */}
                <div className={ProductOrderStyle.productItemsSection}>
                  <h4 className={ProductOrderStyle.productItemsTitle}>Order Items</h4>
                  <div className={ProductOrderStyle.productItemsGrid}>
                    {order.items.map(item => (
                      <div className={ProductOrderStyle.productItemCard} key={item._id}>
                        <div className={ProductOrderStyle.productItemImageContainer}>
                          {item.image ? (
                            <img src={getImageUrl(item.image)} alt={item.name} className={ProductOrderStyle.productItemImage} />
                          ) : (
                            <div className={ProductOrderStyle.productItemImagePlaceholder}>
                              <FaBoxOpen />
                            </div>
                          )}
                          <div className={ProductOrderStyle.productItemStatusBadge}>
                            {getStatusIcon(item.vendorStatus)}
                          </div>
                        </div>
                        <div className={ProductOrderStyle.productItemDetails}>
                          <h5 className={ProductOrderStyle.productItemName}>{item.name}</h5>
                          <div className={ProductOrderStyle.productItemMeta}>
                            <span className={ProductOrderStyle.productItemQuantity}>Qty: {item.quantity}</span>
                            <span className={ProductOrderStyle.productItemPrice}>
                              {(() => {
                                const baseOriginal = item.basePrice || item.price || 0;
                                const isOnSale = !!item.isOnSale;
                                const salePercent = Number(item.salePercentage) || 0;
                                const salePrice = (isOnSale && salePercent > 0)
                                  ? Math.round(baseOriginal * (1 - salePercent / 100))
                                  : baseOriginal;
                                return (
                                  <>
                                    Rs {salePrice}
                                    {baseOriginal > salePrice && (
                                      <span className={ProductOrderStyle.productOriginalPrice}>Rs {baseOriginal}</span>
                                    )}
                                    {isOnSale && salePercent > 0 && (
                                      <span className={ProductOrderStyle.productDiscountBadge}>{salePercent}% OFF</span>
                                    )}
                                  </>
                                );
                              })()}
                            </span>
                          </div>
                          <div className={ProductOrderStyle.productItemStatus}>
                            Status: <span className={getStatusClass(item.vendorStatus)}>{item.vendorStatus}</span>
                          </div>
                          <div className={ProductOrderStyle.productItemActions}>
                            {item.vendorStatus === 'Pending' && (
                              <div className={ProductOrderStyle.productActionButtons}>
                                <button 
                                  className={ProductOrderStyle.productAcceptButton}
                                  onClick={() => updateItemStatus(order._id, item._id, 'Accepted')}
                                  disabled={isActionLoading}
                                >
                                  <FaCheck className={ProductOrderStyle.productButtonIcon} />
                                  Accept
                                </button>
                                <button 
                                  className={ProductOrderStyle.productRejectButton}
                                  onClick={() => updateItemStatus(order._id, item._id, 'Rejected')}
                                  disabled={isActionLoading}
                                >
                                  <FaTimes className={ProductOrderStyle.productButtonIcon} />
                                  Reject
                                </button>
                              </div>
                            )}
                            {item.vendorStatus === 'Accepted' && (
                              <button
                                className={ProductOrderStyle.productDeliveredButton}
                                onClick={() => toggleItemDelivered(order._id, item._id, false)}
                                disabled={isActionLoading}
                              >
                                Mark as Delivered
                              </button>
                            )}
                            {item.vendorStatus === 'Delivered' && (
                              <button
                                className={ProductOrderStyle.productDeliveredButton}
                                onClick={() => toggleItemDelivered(order._id, item._id, true)}
                                disabled={isActionLoading}
                                style={{ background: '#dc3545', color: '#fff', opacity: 0.95 }}
                              >
                                Cancel Delivered
                              </button>
                            )}
                            <button 
                              className={ProductOrderStyle.productDetailsButton}
                              onClick={() => setDetailsModalData({ order, item })}
                            >
                              <FaEye className={ProductOrderStyle.productButtonIcon} />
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

        {/* Table View */}
        {!isLoading && filteredOrders.length > 0 && viewMode === 'table' && (
          <div className={ProductOrderStyle.productOrdersTableWrapper}>
            <table className={ProductOrderStyle.productOrdersTable}>
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Revenue</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order, orderIndex) => (
                  order.items.map(item => (
                    <tr key={order._id + '-' + item._id}>
                      <td>{orderIndex + 1}</td>
                      <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                      <td>
                        <div>{order.userId?.fullName || 'Unknown'}</div>
                        <div className={ProductOrderStyle.productTableEmail}>{order.userId?.email || ''}</div>
                      </td>
                      <td>{item.name}</td>
                      <td>{item.quantity}</td>
                      <td>Rs {item.price}</td>
                      <td><span className={getStatusClass(item.vendorStatus)}>{item.vendorStatus}</span></td>
                      <td>{item.vendorStatus === 'Delivered' ? `Rs ${item.lineTotal || (item.price * item.quantity)}` : '-'}</td>
                      <td>
                        {item.vendorStatus === 'Pending' && (
                          <>
                            <button className={ProductOrderStyle.productAcceptButton} onClick={() => updateItemStatus(order._id, item._id, 'Accepted')} disabled={isActionLoading}><FaCheck /></button>
                            <button className={ProductOrderStyle.productRejectButton} onClick={() => updateItemStatus(order._id, item._id, 'Rejected')} disabled={isActionLoading}><FaTimes /></button>
                          </>
                        )}
                        {item.vendorStatus === 'Accepted' && (
                          <button
                            className={ProductOrderStyle.productDeliveredButton}
                            onClick={() => toggleItemDelivered(order._id, item._id, false)}
                            disabled={isActionLoading}
                          >
                            Mark as Delivered
                          </button>
                        )}
                        {item.vendorStatus === 'Delivered' && (
                          <button
                            className={ProductOrderStyle.productDeliveredButton}
                            onClick={() => toggleItemDelivered(order._id, item._id, true)}
                            disabled={isActionLoading}
                            style={{ background: '#dc3545', color: '#fff', opacity: 0.95 }}
                          >
                            Cancel Delivered
                          </button>
                        )}
                        <button className={ProductOrderStyle.productDetailsButton} onClick={() => setDetailsModalData({ order, item })}><FaEye /></button>
                      </td>
                    </tr>
                  ))
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className={ProductOrderStyle.productLoadingState}>
            <div className={ProductOrderStyle.productLoadingSpinner}></div>
            <p className={ProductOrderStyle.productLoadingText}>Loading your orders...</p>
          </div>
        )}

        {/* Details Modal */}
        {detailsModalData && (
          <div className={ProductOrderStyle.productModalOverlay} onClick={() => setDetailsModalData(null)}>
            <div className={ProductOrderStyle.productModalContainer} onClick={e => e.stopPropagation()}>
              <div className={ProductOrderStyle.productModalHeader}>
                <h3 className={ProductOrderStyle.productModalTitle}>Order Item Details</h3>
                <button 
                  className={ProductOrderStyle.productModalClose}
                  onClick={() => setDetailsModalData(null)}
                >
                  ×
                </button>
              </div>
              
              <div className={ProductOrderStyle.productModalContent}>
                <div className={ProductOrderStyle.productModalProduct}>
                  <div className={ProductOrderStyle.productModalImageContainer}>
                    {detailsModalData.item.image ? (
                      <img 
                        src={getImageUrl(detailsModalData.item.image)} 
                        alt={detailsModalData.item.name} 
                        className={ProductOrderStyle.productModalImage} 
                      />
                    ) : (
                      <div className={ProductOrderStyle.productModalImagePlaceholder}>
                        <FaBoxOpen />
                      </div>
                    )}
                  </div>
                  
                  <div className={ProductOrderStyle.productModalDetails}>
                    <h4 className={ProductOrderStyle.productModalProductName}>{detailsModalData.item.name}</h4>
                    
                    <div className={ProductOrderStyle.productModalInfoGrid}>
                      <div className={ProductOrderStyle.productModalInfoItem}>
                        <span className={ProductOrderStyle.productInfoLabel}>Quantity:</span>
                        <span className={ProductOrderStyle.productInfoValue}>{detailsModalData.item.quantity}</span>
                      </div>
                      <div className={ProductOrderStyle.productModalInfoItem}>
                        <span className={ProductOrderStyle.productInfoLabel}>Price:</span>
                        <span className={ProductOrderStyle.productInfoValue}>
                          {(() => {
                            const baseOriginal = detailsModalData.item.basePrice || detailsModalData.item.price || 0;
                            const isOnSale = !!detailsModalData.item.isOnSale;
                            const salePercent = Number(detailsModalData.item.salePercentage) || 0;
                            const salePrice = (isOnSale && salePercent > 0)
                              ? Math.round(baseOriginal * (1 - salePercent / 100))
                              : baseOriginal;
                            return (
                              <>
                                Rs {salePrice}
                                {baseOriginal > salePrice && (
                                  <span className={ProductOrderStyle.productOriginalPrice}>Rs {baseOriginal}</span>
                                )}
                                {isOnSale && salePercent > 0 && (
                                  <span className={ProductOrderStyle.productDiscountBadge}>{salePercent}% OFF</span>
                                )}
                              </>
                            );
                          })()}
                        </span>
                      </div>
                      {detailsModalData.item.color && (
                        <div className={ProductOrderStyle.productModalInfoItem}>
                          <span className={ProductOrderStyle.productInfoLabel}>Color:</span>
                          <span className={ProductOrderStyle.productInfoValue}>
                            <span className={ProductOrderStyle.productColorIndicator} style={{ backgroundColor: detailsModalData.item.color }}></span>
                            {detailsModalData.item.color}
                          </span>
                        </div>
                      )}
                      {detailsModalData.item.size && (
                        <div className={ProductOrderStyle.productModalInfoItem}>
                          <span className={ProductOrderStyle.productInfoLabel}>Size:</span>
                          <span className={ProductOrderStyle.productInfoValue}>{detailsModalData.item.size}</span>
                        </div>
                      )}
                      {detailsModalData.item.careInstructions && (
                        <div className={ProductOrderStyle.productModalInfoItem}>
                          <span className={ProductOrderStyle.productInfoLabel}>Care Instructions:</span>
                          <span className={ProductOrderStyle.productInfoValue}>{detailsModalData.item.careInstructions}</span>
                        </div>
                      )}
                      <div className={ProductOrderStyle.productModalInfoItem}>
                        <span className={ProductOrderStyle.productInfoLabel}>Status:</span>
                        <span className={getStatusClass(detailsModalData.item.vendorStatus)}>
                          {detailsModalData.item.vendorStatus}
                        </span>
                      </div>
                      <div className={ProductOrderStyle.productModalInfoItem}>
                        <span className={ProductOrderStyle.productInfoLabel}>Total:</span>
                        <span className={ProductOrderStyle.productInfoValue}>
                          {(() => {
                            const baseOriginal = detailsModalData.item.basePrice || detailsModalData.item.price || 0;
                            const isOnSale = !!detailsModalData.item.isOnSale;
                            const salePercent = Number(detailsModalData.item.salePercentage) || 0;
                            const salePrice = (isOnSale && salePercent > 0)
                              ? Math.round(baseOriginal * (1 - salePercent / 100))
                              : baseOriginal;
                            const total = salePrice * detailsModalData.item.quantity;
                            return `Rs ${total}`;
                          })()}
                        </span>
                      </div>
                    </div>
                    
                    {detailsModalData.item.description && (
                      <div className={ProductOrderStyle.productModalDescription}>
                        <span className={ProductOrderStyle.productInfoLabel}>Description:</span>
                        <p className={ProductOrderStyle.productDescriptionText}>{detailsModalData.item.description}</p>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className={ProductOrderStyle.productModalActions}>
                  <button 
                    className={ProductOrderStyle.productModalCloseButton}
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

export default ProductOrders;