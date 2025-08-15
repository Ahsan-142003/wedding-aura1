import React, { useEffect, useState } from 'react';
import styles from './AllVendors.module.css';
import axios from 'axios';

const AllVendors = () => {
  const handleApprove = async (vendorId) => {
    try {
      await axios.put(`http://localhost:5000/api/admin/approve/${vendorId}`);
      fetchVendors();
    } catch (error) {
      console.error('Error approving vendor:', error);
    }
  };

  const handleReject = async (vendorId) => {
    try {
      await axios.put(`http://localhost:5000/api/admin/reject/${vendorId}`);
      fetchVendors();
    } catch (error) {
      console.error('Error rejecting vendor:', error);
    }
  };
  const [vendors, setVendors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      setIsLoading(true);
      const response = await axios.get('http://localhost:5000/api/admin/vendors');
      setVendors(response.data);
    } catch (error) {
      console.error('Error fetching vendors:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.dashboard}>
      <div className={styles.header}>
        <h1 className={styles.title}>Vendor Management</h1>
        <p className={styles.subtitle}>View and manage all registered vendors</p>
      </div>
      <div className={styles.content}>
        {isLoading ? (
          <div className={styles.loaderContainer}>
            <div className={styles.loader}></div>
            <p>Loading vendors...</p>
          </div>
        ) : vendors.length === 0 ? (
          <div className={styles.emptyState}>
            <img src="/images/no-vendors.svg" alt="No vendors" className={styles.emptyImage} />
            <h3>No Vendors Found</h3>
            <p>There are currently no vendors registered in the system.</p>
          </div>
        ) : (
          <div className={styles.cardList}>
            {vendors.map((vendor) => (
              <div key={vendor._id} className={styles.vendorCard}>
                <div className={styles.cardHeader}>
                  <div className={styles.avatar}>
                    {vendor.firstName.charAt(0)}{vendor.lastName.charAt(0)}
                  </div>
                  <div className={styles.nameWrapper}>
                    <span className={styles.name}>{vendor.firstName} {vendor.lastName}</span>
                    <span className={styles.role}>{vendor.role}</span>
                  </div>
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.cardField}>
                    <div className={styles.cardLabel}>Contact</div>
                    <div className={styles.contactInfo}>
                      <div className={styles.contactItem}>
                        <span className={styles.contactIcon}>✉️</span>
                        <span>{vendor.email}</span>
                      </div>
                      <div className={styles.contactItem}>
                        <span className={styles.contactIcon}>📱</span>
                        <span>{vendor.phone || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                  <div className={styles.cardField}>
                    <div className={styles.cardLabel}>Business</div>
                    <div className={styles.businessInfo}>
                      <div className={styles.businessItem}>
                        <strong>Shop:</strong> {vendor.shopName || 'N/A'}
                      </div>
                      <div className={styles.businessItem}>
                        <strong>Location:</strong> {vendor.city || 'N/A'}
                      </div>
                    </div>
                  </div>
                  <div className={styles.cardField}>
                    <div className={styles.cardLabel}>Status</div>
                    {vendor.isRejected ? (
                      <span className={`${styles.statusBadge} ${styles.rejected}`}>
                        Rejected
                        <span className={styles.statusIndicator}></span>
                      </span>
                    ) : (
                      <span className={`${styles.statusBadge} ${vendor.isApproved ? styles.approved : styles.pending}`}>
                        {vendor.isApproved ? 'Approved' : 'Pending Approval'}
                        <span className={styles.statusIndicator}></span>
                      </span>
                    )}
                  </div>
                  <div className={styles.cardField}>
                    <div className={styles.cardLabel}>Actions</div>
                    <div className={styles.actions}>
                      <button className={styles.actionButton}>
                        <span className={styles.buttonIcon}>👁️</span> View
                      </button>
                      <div className={styles.dropdownWrapper}>
                        <button className={styles.dropdownButton}>
                          <span className={styles.buttonIcon}>⋮</span> Actions
                        </button>
                        <div className={styles.dropdownMenu}>
                          <button className={styles.dropdownItem} onClick={() => handleApprove(vendor._id)}>Approve</button>
                          <button className={styles.dropdownItem} onClick={() => handleReject(vendor._id)}>Reject</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            <div className={styles.tableFooter}>
              <div className={styles.pagination}>
                <button className={styles.pageButton} disabled>Previous</button>
                <span className={styles.pageInfo}>Page 1 of 5</span>
                <button className={styles.pageButton}>Next</button>
              </div>
              <div className={styles.resultsInfo}>
                Showing {vendors.length} of {vendors.length} vendors
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllVendors;
