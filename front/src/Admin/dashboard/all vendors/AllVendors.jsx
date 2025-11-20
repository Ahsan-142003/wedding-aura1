import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import styles from './AllVendors.module.css';
import axios from 'axios';

const AllVendors = () => {
  const [zoomImg, setZoomImg] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [filter, setFilter] = useState('all');
  const [vendors, setVendors] = useState([]);
  const [vendorDetailsMap, setVendorDetailsMap] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    fetchVendors();
  }, []);

  useEffect(() => {
    // Check for query param on mount
    const params = new URLSearchParams(location.search);
    const status = params.get('status');
    if (status === 'approved' || status === 'pending' || status === 'rejected') {
      setFilter(status);
    } else {
      setFilter('all');
    }
  }, [location.search]);

  const fetchVendors = async () => {
    try {
      setIsLoading(true);
      const adminToken = localStorage.getItem('adminToken');
      const response = await axios.get('http://localhost:5000/api/admin/vendors', {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      setVendors(response.data);
      // Fetch full details for each vendor
      const detailsMap = {};
      await Promise.all(response.data.map(async (vendor) => {
        try {
          const detailsRes = await axios.get(`http://localhost:5000/api/vendor/details/${vendor.email}`);
          if (detailsRes.data) {
            detailsMap[vendor._id] = detailsRes.data;
          }
        } catch (err) {
          // No details for this vendor
        }
      }));
      setVendorDetailsMap(detailsMap);
    } catch (error) {
      console.error('Error fetching vendors:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (vendorId) => {
    const details = vendorDetailsMap[vendorId];
    if (!details || !details.isSubmitted) {
      alert('Vendor has not submitted for approval.');
      return;
    }
    try {
      const adminToken = localStorage.getItem('adminToken');
      await axios.put(`http://localhost:5000/api/admin/approve/${vendorId}`, {}, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      fetchVendors();
    } catch (error) {
      console.error('Error approving vendor:', error);
    }
  };

  const handleReject = async (vendorId) => {
    const details = vendorDetailsMap[vendorId];
    if (!details || !details.isSubmitted) {
      alert('Vendor has not submitted for approval.');
      return;
    }
    try {
      const adminToken = localStorage.getItem('adminToken');
      await axios.put(`http://localhost:5000/api/admin/reject/${vendorId}`, {}, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      fetchVendors();
    } catch (error) {
      console.error('Error rejecting vendor:', error);
    }
  };

  // UI for filter buttons
  const renderFilters = () => (
    <div className={styles.filterBar}>
      <button
        className={filter === 'all' ? styles.activeFilter : styles.filterBtn}
        onClick={() => setFilter('all')}
      >
        All
      </button>
      <button
        className={filter === 'approved' ? styles.activeFilter : styles.filterBtn}
        onClick={() => setFilter('approved')}
      >
        Approved
      </button>
      <button
        className={filter === 'pending' ? styles.activeFilter : styles.filterBtn}
        onClick={() => setFilter('pending')}
      >
        Pending
      </button>
      <button
        className={filter === 'rejected' ? styles.activeFilter : styles.filterBtn}
        onClick={() => setFilter('rejected')}
      >
        Rejected
      </button>
    </div>
  );

  // Filter vendors based on filter state
  const getFilteredVendors = () => {
    if (filter === 'approved') return vendors.filter(v => v.isApproved);
    if (filter === 'pending') return vendors.filter(v => !v.isApproved && !v.isRejected);
    if (filter === 'rejected') return vendors.filter(v => v.isRejected);
    return vendors;
  };

  return (
    <div className={styles.dashboard}>
      <div className={styles.header}>
        <h1 className={styles.title}>Vendor Management</h1>
        <p className={styles.subtitle}>View and manage all registered vendors</p>
        {renderFilters()}
      </div>
      <div className={styles.content}>
        {isLoading ? (
          <div className={styles.loaderContainer}>
            <div className={styles.loader}></div>
            <p>Loading vendors...</p>
          </div>
        ) : getFilteredVendors().length === 0 ? (
          <div className={styles.emptyState}>
            <img src="/images/no-vendors.svg" alt="No vendors" className={styles.emptyImage} />
            <h3>No Vendors Found</h3>
            <p>There are currently no vendors registered in the system.</p>
          </div>
        ) : (
          <div className={styles.cardList}>
            {getFilteredVendors().map((vendor) => (
              <div key={vendor._id} className={styles.vendorCard}>
                <div className={styles.cardHeader}>
                  <div className={styles.avatar}>
                    {vendorDetailsMap[vendor._id]?.imageUrls?.profilePicture ? (
                      <img
                        src={vendorDetailsMap[vendor._id].imageUrls.profilePicture}
                        alt="Profile"
                        className={styles.avatarImg}
                      />
                    ) : (
                      <span>
                        {vendor.firstName.charAt(0)}{vendor.lastName.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div className={styles.nameWrapper}>
                    <span className={styles.name}>{vendor.firstName} {vendor.lastName}</span>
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
                        <strong>Shop:</strong> {vendor.shopName ? vendor.shopName : ''}
                        {vendor.role && (
                          <span className={styles.roleBadge}>{vendor.role}</span>
                        )}
                      </div>
                        <div className={styles.businessItem}>
                          <strong>Location:</strong> {vendorDetailsMap[vendor._id]?.city ? vendorDetailsMap[vendor._id].city : (vendor.city || '')}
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
                      <button
                        className={styles.actionButton}
                        onClick={() => {
                          // Only show modal if details are submitted
                          const details = vendorDetailsMap[vendor._id];
                          if (details && details.isSubmitted) {
                            setSelectedVendor(details);
                            setShowModal(true);
                          } else {
                            alert('Details not submitted yet.');
                          }
                        }}
                      >
                        <span className={styles.buttonIcon}>👁️</span> View
                      </button>
      {/* Vendor Details Modal */}
      {showModal && selectedVendor && selectedVendor.isSubmitted && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h2>Vendor Details</h2>
              <button 
                className={styles.closeButton}
                onClick={() => setShowModal(false)}
              >
                &times;
              </button>
            </div>
            <div className={styles.modalContent}>
              <div className={styles.detailSection}>
                <h3>Personal Information</h3>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Name:</span><span>{selectedVendor.firstName} {selectedVendor.lastName}</span></div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Email:</span><span>{selectedVendor.email}</span></div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Phone:</span><span>{selectedVendor.phone || 'Not provided'}</span></div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Role:</span><span>{selectedVendor.role}</span></div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>CNIC:</span><span>{selectedVendor.cnicNumber}</span></div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>DOB:</span><span>{selectedVendor.dob ? new Date(selectedVendor.dob).toLocaleDateString() : ''}</span></div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Gender:</span><span>{selectedVendor.gender}</span></div>
              </div>
              <div className={styles.detailSection}>
                <h3>Business Information</h3>
                  <div className={styles.detailRow}><span className={styles.detailLabel}>Shop Name:</span><span>{selectedVendor.shopName || 'Not provided'}</span></div>
                  <div className={styles.detailRow}><span className={styles.detailLabel}>Location:</span><span>{selectedVendor.city || (selectedVendor?.city ? selectedVendor.city : 'Not provided')}</span></div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Address:</span><span>{selectedVendor.address}</span></div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Registration Date:</span><span>{selectedVendor.createdAt ? new Date(selectedVendor.createdAt).toLocaleDateString() : ''}</span></div>
              </div>
              <div className={styles.detailSection}>
                <h3>Bank & Payment</h3>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Transaction ID:</span><span>{selectedVendor.transactionId}</span></div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Bank Name:</span><span>{selectedVendor.bankName}</span></div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Account Owner:</span><span>{selectedVendor.accountOwner}</span></div>
              </div>
              <div className={styles.documentSection}>
                <h3>Documents</h3>
                <div className={styles.detailRow}><span className={styles.detailLabel}>CNIC Front:</span>{selectedVendor.imageUrls?.cnicFront && (<img src={selectedVendor.imageUrls.cnicFront} alt="CNIC Front" className={styles.docImage} onClick={() => setZoomImg(selectedVendor.imageUrls.cnicFront)} />)}</div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>CNIC Back:</span>{selectedVendor.imageUrls?.cnicBack && (<img src={selectedVendor.imageUrls.cnicBack} alt="CNIC Back" className={styles.docImage} onClick={() => setZoomImg(selectedVendor.imageUrls.cnicBack)} />)}</div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Profile Picture:</span>{selectedVendor.imageUrls?.profilePicture && (<img src={selectedVendor.imageUrls.profilePicture} alt="Profile" className={styles.docImage} onClick={() => setZoomImg(selectedVendor.imageUrls.profilePicture)} />)}</div>
                <div className={styles.detailRow}><span className={styles.detailLabel}>Payment Proof:</span>{selectedVendor.imageUrls?.paymentProof && (<img src={selectedVendor.imageUrls.paymentProof} alt="Payment Proof" className={styles.docImage} onClick={() => setZoomImg(selectedVendor.imageUrls.paymentProof)} />)}</div>
      {/* Image Zoom Modal */}
      {zoomImg && (
        <div className={styles.zoomModalOverlay} onClick={() => setZoomImg(null)}>
          <img src={zoomImg} alt="Zoomed Document" className={styles.zoomModalImg} />
        </div>
      )}
              </div>
            </div>
          </div>
        </div>
      )}
                      <div className={styles.dropdownWrapper}>
                        <button
                          className={styles.dropdownButton}
                          disabled={!vendorDetailsMap[vendor._id]?.isSubmitted}
                          title={!vendorDetailsMap[vendor._id]?.isSubmitted ? 'Vendor has not submitted for approval' : ''}
                        >
                          <span className={styles.buttonIcon}>⋮</span> Actions
                        </button>
                        <div className={styles.dropdownMenu}>
                          <button
                            className={styles.dropdownItem}
                            onClick={() => {
                              if (!vendorDetailsMap[vendor._id]?.isSubmitted) {
                                alert('Vendor has not submitted all details for approval. Approve/Reject is not allowed.');
                                return;
                              }
                              handleApprove(vendor._id);
                            }}
                          >Approve</button>
                          <button
                            className={styles.dropdownItem}
                            onClick={() => {
                              if (!vendorDetailsMap[vendor._id]?.isSubmitted) {
                                alert('Vendor has not submitted all details for approval. Approve/Reject is not allowed.');
                                return;
                              }
                              handleReject(vendor._id);
                            }}
                          >Reject</button>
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
