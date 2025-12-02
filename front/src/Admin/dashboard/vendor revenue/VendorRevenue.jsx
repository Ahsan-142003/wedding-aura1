import React, { useState, useEffect } from 'react';
import styles from './VendorRevenue.module.css';
import { FaDollarSign, FaChartLine, FaUsers, FaStore, FaCrown, FaFilter, FaCalendarAlt } from 'react-icons/fa';

const VendorRevenue = () => {
  const [vendorRevenueData, setVendorRevenueData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all'); // all, wedding, parlor
  const [dateRange, setDateRange] = useState('all'); // all, month, week, today
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [totalVendors, setTotalVendors] = useState(0);

  useEffect(() => {
    fetchVendorRevenue();
  }, [filterType, dateRange]);

  const fetchVendorRevenue = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      
      console.log('Fetching vendor revenue with params:', { filterType, dateRange });
      
      // Use localhost:5000 as the API URL
      const apiUrl = 'http://localhost:5000';
      const fullUrl = `${apiUrl}/api/admin/vendor-revenue?type=${filterType}&range=${dateRange}`;
      
      console.log('Full API URL:', fullUrl);
      console.log('Auth token:', token ? 'Token exists' : 'No token');
      
      const response = await fetch(fullUrl, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('API Response data:', data);
        console.log('Total Revenue:', data.totalRevenue);
        console.log('Total Vendors:', data.totalVendors);
        console.log('Vendors array:', data.vendors);
        
        setVendorRevenueData(data.vendors || []);
        setTotalRevenue(data.totalRevenue || 0);
        setTotalVendors(data.totalVendors || 0);
      } else {
        console.error('Failed to fetch vendor revenue data', response.status, response.statusText);
        const errorText = await response.text();
        console.error('Error response:', errorText);
      }
    } catch (error) {
      console.error('Error fetching vendor revenue:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getVendorTypeIcon = (type) => {
    return type === 'wedding' ? <FaCrown /> : <FaStore />;
  };

  const getVendorTypeBadge = (type) => {
    return (
      <span className={`${styles.typeBadge} ${styles[type]}`}>
        {getVendorTypeIcon(type)}
        {type === 'wedding' ? 'Wedding' : 'Parlor'}
      </span>
    );
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner}></div>
        <div className={styles.loadingText}>Loading vendor revenue data...</div>
      </div>
    );
  }

  return (
    <div className={styles.vendorRevenueContainer}>
      <div className={styles.header}>
        <div className={styles.title}>
          <FaDollarSign className={styles.titleIcon} />
          <span>Vendor Revenue Dashboard</span>
        </div>
        <div className={styles.subtitle}>
          Track revenue performance of all wedding and parlor vendors
        </div>
      </div>

      {/* Filters */}
      <div className={styles.filtersContainer}>
        <div className={styles.filterGroup}>
          <label className={styles.filterLabel}>
            <FaFilter /> Vendor Type
          </label>
          <select 
            value={filterType} 
            onChange={(e) => setFilterType(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="all">All Vendors</option>
            <option value="wedding">Wedding Vendors</option>
            <option value="parlor">Parlor Vendors</option>
          </select>
        </div>

        <div className={styles.filterGroup}>
          <label className={styles.filterLabel}>
            <FaCalendarAlt /> Date Range
          </label>
          <select 
            value={dateRange} 
            onChange={(e) => setDateRange(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="all">All Time</option>
            <option value="month">This Month</option>
            <option value="week">This Week</option>
            <option value="today">Today</option>
          </select>
        </div>
      </div>

      {/* Summary Stats */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaDollarSign />
          </div>
          <div className={styles.statInfo}>
            <div className={styles.statValue}>{formatCurrency(totalRevenue)}</div>
            <div className={styles.statLabel}>Total Revenue</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaUsers />
          </div>
          <div className={styles.statInfo}>
            <div className={styles.statValue}>{totalVendors}</div>
            <div className={styles.statLabel}>Active Vendors</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaChartLine />
          </div>
          <div className={styles.statInfo}>
            <div className={styles.statValue}>
              {totalVendors > 0 ? formatCurrency(totalRevenue / totalVendors) : formatCurrency(0)}
            </div>
            <div className={styles.statLabel}>Average per Vendor</div>
          </div>
        </div>
      </div>

      {/* Vendor Revenue Table */}
      <div className={styles.tableContainer}>
        <div className={styles.tableHeader}>
          <div className={styles.tableTitle}>Vendor Revenue Details</div>
          <span className={styles.resultCount}>
            {vendorRevenueData.length} vendors found
          </span>
        </div>

        {vendorRevenueData.length === 0 ? (
          <div className={styles.emptyState}>
            <FaDollarSign className={styles.emptyIcon} />
            <div className={styles.emptyTitle}>No Revenue Data Found</div>
            <div className={styles.emptyDescription}>No vendor revenue data available for the selected filters.</div>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.vendorTable}>
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Type</th>
                  <th>Location</th>
                  <th>Total Orders</th>
                  <th>Revenue</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {vendorRevenueData.map((vendor) => (
                  <tr key={vendor._id} className={styles.vendorRow}>
                    <td className={styles.vendorInfo}>
                      <div className={styles.vendorDetails}>
                        <img 
                          src={vendor.profileImage || '/default-vendor.png'} 
                          alt={vendor.name}
                          className={styles.vendorImage}
                        />
                        <div>
                          <div className={styles.vendorName}>{vendor.name}</div>
                          <div className={styles.vendorEmail}>{vendor.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {getVendorTypeBadge(vendor.type)}
                    </td>
                    <td className={styles.location}>{vendor.city || 'N/A'}</td>
                    <td className={styles.orders}>
                      <span className={styles.orderCount}>{vendor.totalOrders || 0}</span>
                    </td>
                    <td className={styles.revenue}>
                      <span className={styles.revenueAmount}>
                        {formatCurrency(vendor.totalRevenue || 0)}
                      </span>
                    </td>
                    <td>
                      <span className={`${styles.statusBadge} ${styles[vendor.status || 'active']}`}>
                        {vendor.status || 'Active'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default VendorRevenue;