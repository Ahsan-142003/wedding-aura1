import React, { useEffect, useState } from 'react';
import styles from './VendorRequests.module.css';
import axios from 'axios';

const VendorRequests = () => {
  const [vendors, setVendors] = useState([]);
  const [vendorDetailsMap, setVendorDetailsMap] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [selectedVendorId, setSelectedVendorId] = useState(null);
  const [zoomImg, setZoomImg] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      setIsLoading(true);
      const adminToken = localStorage.getItem('adminToken');
      const response = await axios.get('http://localhost:5000/api/admin/vendors', {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      setVendors(response.data);
      // Fetch full VendorDetails for each vendor so we can check isSubmitted and show images
      const detailsMap = {};
      await Promise.all(response.data.map(async (vendor) => {
        try {
          const detailsRes = await axios.get(`http://localhost:5000/api/vendor/details/${vendor.email}`);
          if (detailsRes.data) {
            detailsMap[vendor.email] = detailsRes.data; // store full details object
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

  const handleApprove = async (vendorId, vendorEmail) => {
    const details = vendorDetailsMap[vendorEmail];
    if (!details || !details.isSubmitted) {
      alert('Vendor has not submitted all details for approval. Approve/Reject is not allowed.');
      return;
    }
    try {
      const adminToken = localStorage.getItem('adminToken');
      await axios.put(`http://localhost:5000/api/admin/approve/${vendorId}`, {}, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      fetchVendors();
    } catch (error) {
      const msg = error?.response?.data?.message || 'Error approving vendor';
      alert(msg);
      console.error('Error approving vendor:', error);
    }
  };

  const handleReject = async (vendorId, vendorEmail) => {
    const details = vendorDetailsMap[vendorEmail];
    if (!details || !details.isSubmitted) {
      alert('Vendor has not submitted all details for approval. Approve/Reject is not allowed.');
      return;
    }
    try {
      const adminToken = localStorage.getItem('adminToken');
      await axios.put(`http://localhost:5000/api/admin/reject/${vendorId}`, {}, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      fetchVendors();
    } catch (error) {
      const msg = error?.response?.data?.message || 'Error rejecting vendor';
      alert(msg);
      console.error('Error rejecting vendor:', error);
    }
  };

  // Fetch full vendor details (with images) when viewing
  const viewVendorDetails = async (vendor) => {
    try {
      const res = await axios.get(`http://localhost:5000/api/vendor/details/${vendor.email}`);
      if (res.data.isSubmitted) {
        setSelectedVendor(res.data);
        setSelectedVendorId(vendor._id);
        setShowModal(true);
      } else {
        alert('Vendor has not submitted all details for approval yet.');
      }
    } catch (err) {
      alert('Failed to fetch full vendor details.');
    }
  };

  const pendingVendors = vendors.filter(v => !v.isApproved && !v.isRejected);

  return (
    <div className={styles.dashboard}>
      <div className={styles.header}>
        <h1 className={styles.title}>Vendor Approval Requests</h1>
        <p className={styles.subtitle}>
          {pendingVendors.length} pending request{pendingVendors.length !== 1 ? 's' : ''}
        </p>
      </div>

      {isLoading ? (
        <div className={styles.loaderContainer}>
          <div className={styles.loader}></div>
          <p>Loading vendor requests...</p>
        </div>
      ) : pendingVendors.length === 0 ? (
        <div className={styles.emptyState}>
          {/* <img src="/images/no-requests.svg" alt="No requests" className={styles.emptyImage} /> */}
          <h3>No Pending Requests</h3>
          <p>All vendor requests have been processed.</p>
        </div>
      ) : (
        <div className={styles.tableContainer}>
          <table className={styles.requestsTable}>
            <thead>
              <tr>
                <th className={styles.nameHeader}>Vendor</th>
                <th>Contact Information</th>
                <th>Business Details</th>
                <th className={styles.actionsHeader}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingVendors.map((vendor) => (
                <tr key={vendor._id} className={styles.tableRow}>
                  <td className={styles.vendorCell}>
                    <div className={styles.vendorInfo}>
                      <div className={styles.avatar}>
                        {vendorDetailsMap[vendor.email] ? (
                          <img
                            src={vendorDetailsMap[vendor.email]}
                            alt={vendor.firstName + ' ' + vendor.lastName}
                            className={styles.profileAvatarImg}
                          />
                        ) : (
                          <span>{vendor.firstName.charAt(0)}{vendor.lastName.charAt(0)}</span>
                        )}
                      </div>
                      <div>
                        <div className={styles.vendorName}>
                          {vendor.firstName} {vendor.lastName}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className={styles.contactCell}>
                    <div className={styles.contactItem}>
                      <span className={styles.contactIcon}>✉️</span>
                      <span>{vendor.email}</span>
                    </div>
                    <div className={styles.contactItem}>
                      <span className={styles.contactIcon}>📱</span>
                      <span>{vendor.phone || 'Not provided'}</span>
                    </div>
                  </td>
                  <td className={styles.businessCell}>
                    {vendor.shopName && (
                      <div className={styles.businessItem}>
                        <strong>Shop:</strong> {vendor.shopName}
                      </div>
                    )}
                    {vendor.city && (
                      <div className={styles.businessItem}>
                        <strong>Location:</strong> {vendor.city}
                      </div>
                    )}
                      {vendor.role && (
                        <div className={styles.businessItem}>
                          {vendor.role.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                        </div>
                      )}
                  </td>
                  <td className={styles.actionsCell}>
                    <div className={styles.actionButtons}>
                      <button 
                        className={`${styles.button} ${styles.viewButton}`}
                        onClick={() => viewVendorDetails(vendor)}
                      >
                        View Details
                      </button>
                      <div className={styles.decisionButtons}>
                        <button 
                          className={`${styles.button} ${styles.approveButton}`}
                          onClick={async () => {
                            const details = vendorDetailsMap[vendor.email];
                            if (!details || !details.isSubmitted) {
                              alert('Vendor has not submitted all details for approval. Approve/Reject is not allowed.');
                              return;
                            }
                            await handleApprove(vendor._id, vendor.email);
                          }}
                        >
                          Approve
                        </button>
                        <button 
                          className={`${styles.button} ${styles.rejectButton}`}
                          onClick={async () => {
                            const details = vendorDetailsMap[vendor.email];
                            if (!details || !details.isSubmitted) {
                              alert('Vendor has not submitted all details for approval. Approve/Reject is not allowed.');
                              return;
                            }
                            await handleReject(vendor._id, vendor.email);
                          }}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Vendor Details Modal */}
      {showModal && selectedVendor && (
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
                <div className={styles.detailRow}><span className={styles.detailLabel}>Location:</span><span>{selectedVendor.city || 'Not provided'}</span></div>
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
            <div className={styles.modalFooter}>
              <button 
                className={`${styles.button} ${styles.rejectButton}`}
                onClick={async () => {
                  await handleReject(selectedVendorId, selectedVendor && selectedVendor.isSubmitted);
                  setShowModal(false);
                }}
                disabled={!(selectedVendor && selectedVendor.isSubmitted)}
                title={!(selectedVendor && selectedVendor.isSubmitted) ? 'Vendor has not submitted for approval' : ''}
              >
                Reject Application
              </button>
              <button 
                className={`${styles.button} ${styles.approveButton}`}
                onClick={async () => {
                  await handleApprove(selectedVendorId, selectedVendor && selectedVendor.isSubmitted);
                  setShowModal(false);
                }}
                disabled={!(selectedVendor && selectedVendor.isSubmitted)}
                title={!(selectedVendor && selectedVendor.isSubmitted) ? 'Vendor has not submitted for approval' : ''}
              >
                Approve Vendor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorRequests;