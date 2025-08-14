import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { FiMail, FiPhone, FiUser, FiShoppingBag, FiMapPin, FiEye, FiMoreVertical, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import styles from './AllVendors.module.css';

const AllVendors = () => {
  const [vendors, setVendors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const vendorsPerPage = 8;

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

  // Pagination logic
  const indexOfLastVendor = currentPage * vendorsPerPage;
  const indexOfFirstVendor = indexOfLastVendor - vendorsPerPage;
  const currentVendors = vendors.slice(indexOfFirstVendor, indexOfLastVendor);
  const totalPages = Math.ceil(vendors.length / vendorsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  return (
    <div className={styles.dashboard}>
      <div className={styles.header}>
        <h1 className={styles.title}>Vendor Management</h1>
        <p className={styles.subtitle}>Review and manage vendor applications</p>
      </div>

      <div className={styles.content}>
        {isLoading ? (
          <div className={styles.loaderContainer}>
            <div className={styles.loader}></div>
            <p>Loading vendor data...</p>
          </div>
        ) : vendors.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIllustration}>
              <FiUser className={styles.emptyIcon} />
            </div>
            <h3>No Vendors Found</h3>
            <p>There are currently no vendors registered in the system.</p>
          </div>
        ) : (
          <>
            <div className={styles.statsContainer}>
              <div className={styles.statCard}>
                <span className={styles.statNumber}>{vendors.length}</span>
                <span className={styles.statLabel}>Total Vendors</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statNumber}>{vendors.filter(v => v.isApproved).length}</span>
                <span className={styles.statLabel}>Approved</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statNumber}>{vendors.filter(v => !v.isApproved && !v.isRejected).length}</span>
                <span className={styles.statLabel}>Pending</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statNumber}>{vendors.filter(v => v.isRejected).length}</span>
                <span className={styles.statLabel}>Rejected</span>
              </div>
            </div>

            <div className={styles.vendorGrid}>
              {currentVendors.map((vendor) => (
                <div key={vendor._id} className={styles.vendorCard}>
                  <div className={styles.cardHeader}>
                    <div className={`${styles.avatar} ${vendor.isApproved ? styles.approvedAvatar : vendor.isRejected ? styles.rejectedAvatar : styles.pendingAvatar}`}>
                      {vendor.firstName.charAt(0)}{vendor.lastName.charAt(0)}
                    </div>
                    <div className={styles.vendorInfo}>
                      <h3 className={styles.vendorName}>{vendor.firstName} {vendor.lastName}</h3>
                      <span className={styles.vendorRole}>{vendor.role}</span>
                    </div>
                  </div>

                  <div className={styles.cardBody}>
                    <div className={styles.infoRow}>
                      <FiMail className={styles.infoIcon} />
                      <span className={styles.infoText}>{vendor.email}</span>
                    </div>
                    <div className={styles.infoRow}>
                      <FiPhone className={styles.infoIcon} />
                      <span className={styles.infoText}>{vendor.phone || 'Not provided'}</span>
                    </div>
                    <div className={styles.infoRow}>
                      <FiShoppingBag className={styles.infoIcon} />
                      <span className={styles.infoText}>{vendor.shopName || 'No shop name'}</span>
                    </div>
                    <div className={styles.infoRow}>
                      <FiMapPin className={styles.infoIcon} />
                      <span className={styles.infoText}>{vendor.city || 'Location not specified'}</span>
                    </div>
                  </div>

                  <div className={styles.cardFooter}>
                    <div className={`${styles.statusBadge} ${
                      vendor.isRejected ? styles.rejected : 
                      vendor.isApproved ? styles.approved : 
                      styles.pending
                    }`}>
                      {vendor.isRejected ? 'Rejected' : vendor.isApproved ? 'Approved' : 'Pending'}
                    </div>

                    <div className={styles.actions}>
                      <button className={styles.viewButton}>
                        <FiEye className={styles.buttonIcon} /> View
                      </button>
                      <div className={styles.dropdown}>
                        <button className={styles.dropdownToggle}>
                          <FiMoreVertical className={styles.buttonIcon} />
                        </button>
                        <div className={styles.dropdownMenu}>
                          {!vendor.isApproved && !vendor.isRejected && (
                            <button 
                              className={styles.dropdownItem}
                              onClick={() => handleApprove(vendor._id)}
                            >
                              Approve Vendor
                            </button>
                          )}
                          {!vendor.isRejected && (
                            <button 
                              className={styles.dropdownItem}
                              onClick={() => handleReject(vendor._id)}
                            >
                              Reject Vendor
                            </button>
                          )}
                          {vendor.isRejected && (
                            <button 
                              className={styles.dropdownItem}
                              onClick={() => handleApprove(vendor._id)}
                            >
                              Re-approve
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {vendors.length > vendorsPerPage && (
              <div className={styles.pagination}>
                <button 
                  className={styles.paginationButton}
                  disabled={currentPage === 1}
                  onClick={() => paginate(currentPage - 1)}
                >
                  <FiChevronLeft />
                </button>
                
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (
                  <button
                    key={number}
                    className={`${styles.pageNumber} ${currentPage === number ? styles.activePage : ''}`}
                    onClick={() => paginate(number)}
                  >
                    {number}
                  </button>
                ))}
                
                <button 
                  className={styles.paginationButton}
                  disabled={currentPage === totalPages}
                  onClick={() => paginate(currentPage + 1)}
                >
                  <FiChevronRight />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AllVendors;