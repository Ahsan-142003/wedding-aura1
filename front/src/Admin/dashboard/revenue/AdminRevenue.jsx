import React, { useEffect, useState } from 'react';
import styles from './AdminRevenue.module.css';
import axios from 'axios';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
dayjs.extend(relativeTime);

const AdminRevenue = () => {
  const [approvedCount, setApprovedCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);
  const [overviewType, setOverviewType] = useState('Weekly');
  const [revenueData, setRevenueData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [recentTransactions, setRecentTransactions] = useState([]);

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        setIsLoading(true);
        const adminToken = localStorage.getItem('adminToken');
        const response = await axios.get('http://localhost:5000/api/admin/vendors', {
          headers: { Authorization: `Bearer ${adminToken}` }
        });
        const vendors = response.data;
        // Correct logic for counts
        const approved = vendors.filter(v => v.isApproved).length;
        const pending = vendors.filter(v => !v.isApproved && !v.isRejected).length;
        const rejected = vendors.filter(v => v.isRejected).length;
        setApprovedCount(approved);
        setPendingCount(pending);
        setRejectedCount(rejected);
        // Dynamic revenue data for overview
        const weeklyRevenue = [
          { label: 'Mon', revenue: approved * 1000 * 0.2 },
          { label: 'Tue', revenue: approved * 1000 * 0.15 },
          { label: 'Wed', revenue: approved * 1000 * 0.18 },
          { label: 'Thu', revenue: approved * 1000 * 0.12 },
          { label: 'Fri', revenue: approved * 1000 * 0.22 },
          { label: 'Sat', revenue: approved * 1000 * 0.08 },
          { label: 'Sun', revenue: approved * 1000 * 0.05 },
        ];
        const monthlyRevenue = [
          { label: 'Jan', revenue: approved * 1000 * 0.8 },
          { label: 'Feb', revenue: approved * 1000 * 0.9 },
          { label: 'Mar', revenue: approved * 1000 * 1.1 },
          { label: 'Apr', revenue: approved * 1000 * 1.0 },
          { label: 'May', revenue: approved * 1000 * 1.2 },
          { label: 'Jun', revenue: approved * 1000 * 1.3 },
          { label: 'Jul', revenue: approved * 1000 },
          { label: 'Aug', revenue: approved * 1000 },
          { label: 'Sep', revenue: approved * 1000 },
          { label: 'Oct', revenue: approved * 1000 },
          { label: 'Nov', revenue: approved * 1000 },
          { label: 'Dec', revenue: approved * 1000 },
        ];
        const yearlyRevenue = [
          { label: '2021', revenue: approved * 1000 * 8 },
          { label: '2022', revenue: approved * 1000 * 10 },
          { label: '2023', revenue: approved * 1000 * 12 },
          { label: '2024', revenue: approved * 1000 * 15 },
          { label: '2025', revenue: approved * 1000 * 18 },
        ];
        if (overviewType === 'Weekly') setRevenueData(weeklyRevenue);
        else if (overviewType === 'Monthly') setRevenueData(monthlyRevenue);
        else setRevenueData(yearlyRevenue);

        // Recent transactions: approved vendors sorted by approvedAt desc
        const approvedVendors = vendors.filter(v => v.isApproved);
        // If approvedAt is not in Vendor, fetch from VendorDetails
        const detailsRes = await Promise.all(approvedVendors.map(v => axios.get(`http://localhost:5000/api/vendor/details/${v.email}`)));
        const transactions = detailsRes.map((res, idx) => {
          const vd = res.data;
          return {
            name: `${vd.firstName} ${vd.lastName}`,
            amount: 1000,
            time: vd.approvedAt ? dayjs(vd.approvedAt).fromNow() : 'Just now',
            approvedAt: vd.approvedAt ? new Date(vd.approvedAt).getTime() : 0
          };
        })
        // Sort by approvedAt descending (latest first)
        .sort((a, b) => b.approvedAt - a.approvedAt);
        setRecentTransactions(transactions);
      } catch (error) {
        setApprovedCount(0);
        setPendingCount(0);
        setRejectedCount(0);
        setRecentTransactions([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchVendors();
  }, [overviewType]);

  useEffect(() => {
    const fetchRevenueChart = async () => {
      try {
        const type = overviewType.toLowerCase();
        const adminToken = localStorage.getItem('adminToken');
        const res = await axios.get(`http://localhost:5000/api/admin/revenue-chart?type=${type}`, {
          headers: { Authorization: `Bearer ${adminToken}` }
        });
        let data = res.data;
        if (type === 'weekly') {
          const weekOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
          data = weekOrder.map(day => data.find(d => d.label === day) || { label: day, revenue: 0 });
        }
        setRevenueData(data);
      } catch {
        setRevenueData([]);
      }
    };
    fetchRevenueChart();
  }, [overviewType]);

  const totalRevenue = approvedCount * 1000;
  const growthPercentage = 12.5; // Sample growth data

  // Function to render the revenue chart bars
  const renderChartBars = () => {  
    const maxRevenue = Math.max(...revenueData.map(item => item.revenue));
    return revenueData.map((item, index) => {
      const heightPercentage = maxRevenue ? (item.revenue / maxRevenue) * 100 : 0;
      const isMax = item.revenue === maxRevenue;
      return (
        <div key={index} className={styles.chartBarContainer}>
          <div className={styles.chartBarWrapper}>
            <div 
              className={isMax ? `${styles.chartBar} ${styles.maxBar}` : styles.chartBar}
              style={{ height: `${heightPercentage}%` }}
              title={isMax ? 'Highest Revenue' : undefined}
            ></div>
          </div>
          <span className={styles.chartLabel}>{item.label}</span>
          {isMax && <span className={styles.maxLabel}>Peak</span>}
        </div>
      );
    });
  };

  return (
    <div className={styles.revenueContainer}>
      <div className={styles.header}>
        <h1 className={styles.title}>Revenue Dashboard</h1>
        <div className={styles.headerActions}>
          <button className={styles.downloadButton}>
            <i className="fas fa-download"></i> Export Report
          </button>
        </div>
      </div>
      
      <div className={styles.overviewCards}>
        <div className={styles.overviewCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardTitle}>Total Revenue</span>
            <div className={`${styles.growthIndicator} ${styles.positive}`}>
              <i className="fas fa-arrow-up"></i> {growthPercentage}%
            </div>
          </div>
          <div className={styles.cardContent}>
            <div className={styles.mainValue}>Rs. {isLoading ? '...' : totalRevenue.toLocaleString()}</div>
            <div className={styles.cardSubtext}>All revenue generated by approved vendors</div>
          </div>
          <div className={styles.cardIcon}>
            <i className="fas fa-rupee-sign"></i>
          </div>
        </div>
        
        <div className={styles.overviewCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardTitle}>Approved Vendors</span>
          </div>
          <div className={styles.cardContent}>
            <div className={styles.mainValue}>{isLoading ? '...' : approvedCount}</div>
            <div className={styles.cardSubtext}>Active revenue-generating vendors</div>
          </div>
          <div className={styles.cardIcon}>
            <i className="fas fa-check-circle"></i>
          </div>
        </div>
        
        <div className={styles.overviewCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardTitle}>Pending Approvals</span>
          </div>
          <div className={styles.cardContent}>
            <div className={styles.mainValue}>{isLoading ? '...' : pendingCount}</div>
            <div className={styles.cardSubtext}>Vendors awaiting approval</div>
          </div>
          <div className={styles.cardIcon}>
            <i className="fas fa-clock"></i>
          </div>
        </div>
        
        <div className={styles.overviewCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardTitle}>Rejected Vendors</span>
          </div>
          <div className={styles.cardContent}>
            <div className={styles.mainValue}>{isLoading ? '...' : rejectedCount}</div>
            <div className={styles.cardSubtext}>Vendors not meeting criteria</div>
          </div>
          <div className={styles.cardIcon}>
            <i className="fas fa-times-circle"></i>
          </div>
        </div>
      </div>
      
      <div className={styles.chartSection}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Revenue Overview</h2>
          <div className={styles.periodFilter}>
            <button className={overviewType === 'Weekly' ? styles.filterActive : ''} onClick={() => setOverviewType('Weekly')}>Weekly</button>
            <button className={overviewType === 'Monthly' ? styles.filterActive : ''} onClick={() => setOverviewType('Monthly')}>Monthly</button>
            <button className={overviewType === 'Yearly' ? styles.filterActive : ''} onClick={() => setOverviewType('Yearly')}>Yearly</button>
          </div>
        </div>
        <div className={styles.revenueChart}>
          <div className={styles.chartContainer}>
            {renderChartBars()}
          </div>
        </div>
      </div>
      
      <div className={styles.detailedStats}>
        <div className={styles.recentActivity}>
          <h2 className={styles.sectionTitle}>Recent Transactions</h2>
          <div className={styles.activityList}>
            {isLoading ? (
              <div>Loading...</div>
            ) : recentTransactions.length === 0 ? (
              <div>No transactions yet.</div>
            ) : (
              recentTransactions.map((tx, idx) => (
                <div key={idx} className={styles.activityItem}>
                  <div className={styles.activityIcon}>
                    <i className="fas fa-shopping-cart"></i>
                  </div>
                  <div className={styles.activityDetails}>
                    <div className={styles.activityTitle}>{tx.name}</div>
                    <div className={styles.activityTime}>{tx.time}</div>
                  </div>
                  <div className={styles.activityAmount}>+ Rs. {tx.amount.toLocaleString()}</div>
                </div>
              ))
            )}
          </div>
        </div>
        
        <div className={styles.vendorDistribution}>
          <h2 className={styles.sectionTitle}>Vendor Distribution</h2>
          <div className={styles.distributionChart}>
            {/* Pie chart with dynamic background */}
            {(() => {
              const total = approvedCount + pendingCount + rejectedCount;
              const approvedPercent = total ? (approvedCount / total) * 100 : 0;
              const pendingPercent = total ? (pendingCount / total) * 100 : 0;
              const pieGradient = `conic-gradient(
                #6366f1 0% ${approvedPercent}%,
                #f59e0b ${approvedPercent}% ${approvedPercent + pendingPercent}%,
                #ef4444 ${approvedPercent + pendingPercent}% 100%
              )`;
              return <div className={styles.pieChart} style={{ background: pieGradient }}></div>;
            })()}
            <div className={styles.distributionLegend}>
              <div className={styles.legendItem}>
                <div className={styles.colorIndicator} style={{backgroundColor: '#6366f1'}}></div>
                <span>Approved: {approvedCount}</span>
              </div>
              <div className={styles.legendItem}>
                <div className={styles.colorIndicator} style={{backgroundColor: '#f59e0b'}}></div>
                <span>Pending: {pendingCount}</span>
              </div>
              <div className={styles.legendItem}>
                <div className={styles.colorIndicator} style={{backgroundColor: '#ef4444'}}></div>
                <span>Rejected: {rejectedCount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminRevenue;