import React from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './AdminDashboard.module.css';

export const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = React.useState({
    totalVendors: 0,
    approvedVendors: 0,
    pendingVendors: 0,
    rejectedVendors: 0,
    totalRevenue: 0,
  });

  React.useEffect(() => {
    const fetchStats = async () => {
      try {
        const adminToken = localStorage.getItem('adminToken');
        const response = await fetch('http://localhost:5000/api/admin/vendors', {
          headers: { Authorization: `Bearer ${adminToken}` }
        });
        const vendors = await response.json();
        const approved = vendors.filter(v => v.isApproved).length;
        setStats({
          totalVendors: vendors.length,
          approvedVendors: approved,
          pendingVendors: vendors.filter(v => !v.isApproved && !v.isRejected).length,
          rejectedVendors: vendors.filter(v => v.isRejected).length,
          totalRevenue: approved * 1000,
        });
      } catch (error) {
        // fallback: keep stats as 0
      }
    };
    fetchStats();
  }, []);

  return (
    <div className={styles.dashboardContainer}>
      <header className={styles.dashboardHeader}>
        <h1>Vendor Management Dashboard</h1>
        
      </header>

      <div className={styles.statsContainer}>
        

        {/* Total Vendors Card */}
        <div className={`${styles.statCard} ${styles.totalCard}`} onClick={() => navigate('/admin/all-vendors')} style={{cursor: 'pointer'}}>
          <div className={styles.cardContent}>
            <h3>Total Vendors</h3>
            <p className={styles.statValue}>{stats.totalVendors}</p>
            <div className={styles.cardIcon}>
              <i className="fas fa-users"></i>
            </div>
          </div>
          <div className={styles.cardFooter}>
            <span>View all vendors</span>
            <i className="fas fa-arrow-right"></i>
          </div>
        </div>

        {/* Approved Vendors Card */}
        <div className={`${styles.statCard} ${styles.approvedCard}`} onClick={() => navigate('/admin/all-vendors?status=approved')} style={{cursor: 'pointer'}}>
          <div className={styles.cardContent}>
            <h3>Approved Vendors</h3>
            <p className={styles.statValue}>{stats.approvedVendors}</p>
            <div className={styles.cardIcon}>
              <i className="fas fa-check-circle"></i>
            </div>
          </div>
          <div className={styles.cardFooter}>
            <span>View approved</span>
            <i className="fas fa-arrow-right"></i>
          </div>
        </div>

        {/* Pending Vendors Card */}
        <div className={`${styles.statCard} ${styles.pendingCard}`} onClick={() => navigate('/admin/all-vendors?status=pending')} style={{cursor: 'pointer'}}>
          <div className={styles.cardContent}>
            <h3>Pending Vendors</h3>
            <p className={styles.statValue}>{stats.pendingVendors}</p>
            <div className={styles.cardIcon}>
              <i className="fas fa-clock"></i>
            </div>
          </div>
          <div className={styles.cardFooter}>
            <span>Review pending</span>
            <i className="fas fa-arrow-right"></i>
          </div>
        </div>

        {/* Rejected Vendors Card */}
        <div className={`${styles.statCard} ${styles.rejectedCard}`} onClick={() => navigate('/admin/all-vendors?status=rejected')} style={{cursor: 'pointer'}}>
          <div className={styles.cardContent}>
            <h3>Rejected Vendors</h3>
            <p className={styles.statValue}>{stats.rejectedVendors}</p>
            <div className={styles.cardIcon}>
              <i className="fas fa-times-circle"></i>
            </div>
          </div>
          <div className={styles.cardFooter}>
            <span>View rejected</span>
            <i className="fas fa-arrow-right"></i>
          </div>
        </div>

        {/* Total Revenue Card */}
        <div className={`${styles.statCard} ${styles.revenueCard}`} onClick={() => navigate('/admin/revenue')} style={{cursor: 'pointer'}}>
          <div className={styles.cardContent}>
            <h3>Total Revenue</h3>
            <p className={styles.statValue}>Rs. {stats.totalRevenue?.toLocaleString() || '0'}</p>
            <div className={styles.cardIcon}>
              <i className="fas fa-rupee-sign"></i>
            </div>
          </div>
          <div className={styles.cardFooter}>
            <span>View revenue</span>
            <i className="fas fa-arrow-right"></i>
          </div>
        </div>
        
      </div>

      
    </div>
  );
};