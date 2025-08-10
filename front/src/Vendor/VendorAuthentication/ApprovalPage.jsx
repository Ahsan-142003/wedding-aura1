import React, { useState, useEffect, useCallback } from 'react';
import styles from './ApprovalPage.module.css';

const ApprovalPage = ({ vendor, savedImages }) => {
  const status = vendor?.status || 'Pending';
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomSrc, setZoomSrc] = useState('');
  const [zoomAlt, setZoomAlt] = useState('');

  const openZoom = (src, alt) => {
    setZoomSrc(src);
    setZoomAlt(alt);
    setZoomOpen(true);
  };

  const closeZoom = useCallback(() => 
    {
    setZoomOpen(false);
    setZoomSrc('');
    setZoomAlt('');
  }, []);

  useEffect(() => {
    if (!zoomOpen) return;
    const handleKey = (e) => { if (e.key === 'Escape') closeZoom(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [zoomOpen, closeZoom]);
  
  const statusClasses = {
    Pending: styles.statusPending,
    Approved: styles.statusApproved,
    Rejected: styles.statusRejected
  };

  return (
    <div className={styles.approvalContainer}>
      {/* Header Section */}
      <header className={styles.approvalHeader}>
        <div className={styles.headerContent}>
          <h1 className={styles.headerTitle}>Vendor Approval Dashboard</h1>
          <p className={styles.headerSubtitle}>Review and verify vendor registration details</p>
        </div>
        <div className={`${styles.statusBadge} ${statusClasses[status]}`}>
          <span className={styles.statusText}>{status}</span>
        </div>
      </header>

      <main className={styles.approvalContent}>
        {/* Personal Information Card */}
        <section className={styles.detailCard}>
          <div className={styles.cardHeader}>
            <div className={styles.cardIcon}>
              <i className="fas fa-user-tie"></i>
            </div>
            <h2 className={styles.cardTitle}>Personal Information</h2>
          </div>
          <div className={styles.cardBody}>
            <div className={styles.detailGrid}>
              <div className={styles.detailItem}>
                <label className={styles.detailLabel}>Full Name</label>
                <p className={styles.detailValue}>{vendor?.firstName} {vendor?.lastName}</p>
              </div>
              <div className={styles.detailItem}>
                <label className={styles.detailLabel}>Gender</label>
                <p className={styles.detailValue}>{vendor?.gender}</p>
              </div>
              <div className={styles.detailItem}>
                <label className={styles.detailLabel}>Date of Birth</label>
                <p className={styles.detailValue}>{vendor?.dob}</p>
              </div>
              <div className={styles.detailItem}>
                <label className={styles.detailLabel}>Contact Number</label>
                <p className={styles.detailValue}>{vendor?.phone}</p>
              </div>
            </div>
          </div>
        </section>

        {/* CNIC Verification Card */}
        <section className={styles.detailCard}>
          <div className={styles.cardHeader}>
            <div className={styles.cardIcon}>
              <i className="fas fa-id-card"></i>
            </div>
            <h2 className={styles.cardTitle}>Identity Verification</h2>
          </div>
          <div className={styles.cardBody}>
            <div className={styles.detailGrid}>
              <div className={styles.detailItem}>
                <label className={styles.detailLabel}>CNIC Number</label>
                <p className={styles.detailValue}>{vendor?.cnicNumber}</p>
              </div>
              <div className={styles.detailItem}>
                <label className={styles.detailLabel}>Issue Date</label>
                <p className={styles.detailValue}>{vendor?.cnicIssueDate}</p>
              </div>
              <div className={styles.detailItem}>
                <label className={styles.detailLabel}>Expiry Date</label>
                <p className={styles.detailValue}>{vendor?.cnicExpiryDate}</p>
              </div>
            </div>
            
            <div className={styles.documentGrid}>
        <div className={styles.documentItem}>
                <label className={styles.documentLabel}>CNIC Front</label>
                {savedImages?.cnicFront && (
                  <div className={styles.documentImageWrapper + ' ' + styles.paymentReceiptWrapper}>
                    <img 
                      src={`http://localhost:5000/uploads/vendorProfiles/${savedImages.cnicFront}`}
                      alt="CNIC Front"
                      className={styles.documentImage}
                    />
                    <button
                      type="button"
                      className={styles.zoomButton}
                      onClick={() => openZoom(`http://localhost:5000/uploads/vendorProfiles/${savedImages.cnicFront}`, 'CNIC Front')}
                      aria-label="Zoom CNIC Front"
                    >
                      <i className="fas fa-search-plus"></i>
                    </button>
                  </div>
                )}
              </div>
        <div className={styles.documentItem}>
                <label className={styles.documentLabel}>CNIC Back</label>
                {savedImages?.cnicBack && (
                  <div className={styles.documentImageWrapper + ' ' + styles.paymentReceiptWrapper}>
                    <img 
                      src={`http://localhost:5000/uploads/vendorProfiles/${savedImages.cnicBack}`}
                      alt="CNIC Back"
                      className={styles.documentImage}
                    />
                    <button
                      type="button"
                      className={styles.zoomButton}
                      onClick={() => openZoom(`http://localhost:5000/uploads/vendorProfiles/${savedImages.cnicBack}`, 'CNIC Back')}
                      aria-label="Zoom CNIC Back"
                    >
                      <i className="fas fa-search-plus"></i>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Business Information Card */}
        <section className={styles.detailCard}>
          <div className={styles.cardHeader}>
            <div className={styles.cardIcon}>
              <i className="fas fa-store"></i>
            </div>
            <h2 className={styles.cardTitle}>Business Information</h2>
          </div>
          <div className={styles.cardBody}>
            <div className={styles.detailGrid}>
              <div className={styles.detailItem}>
                <label className={styles.detailLabel}>Shop/Business Name</label>
                <p className={styles.detailValue}>{vendor?.shopName}</p>
              </div>
              <div className={styles.detailItem}>
                <label className={styles.detailLabel}>Business Type</label>
                <p className={styles.detailValue}>{vendor?.role}</p>
              </div>
              <div className={styles.detailItem}>
                <label className={styles.detailLabel}>Business Address</label>
                <p className={styles.detailValue}>{vendor?.address}</p>
              </div>
              <div className={styles.detailItem}>
                <label className={styles.detailLabel}>City</label>
                <p className={styles.detailValue}>{vendor?.city}</p>
              </div>
            </div>
            
            <div className={styles.detailItem}>
              <label className={styles.detailLabel}>Business Description</label>
              <p className={styles.detailDescription}>{vendor?.description}</p>
            </div>
          </div>
        </section>

        {/* Payment Verification Card moved below Business Information */}
        <section className={styles.detailCard}>
          <div className={styles.cardHeader}>
            <div className={styles.cardIcon}>
              <i className="fas fa-receipt"></i>
            </div>
            <h2 className={styles.cardTitle}>Payment Verification</h2>
          </div>
          <div className={styles.cardBody}>
            <div className={styles.detailItem}>
              <label className={styles.detailLabel}>Transaction ID</label>
              <p className={styles.detailValue}>{vendor?.transactionId}</p>
            </div>
            <div className={styles.detailItem}>
              <label className={styles.detailLabel}>Bank Name</label>
              <p className={styles.detailValue}>{vendor?.bankName}</p>
            </div>
            <div className={styles.detailItem}>
              <label className={styles.detailLabel}>Account Owner Name</label>
              <p className={styles.detailValue}>{vendor?.accountOwner}</p>
            </div>
            <div className={styles.documentItem}>
              <label className={styles.documentLabel}>Payment Receipt</label>
              {savedImages?.paymentProof && (
                <div className={styles.documentImageWrapper + ' ' + styles.paymentReceiptWrapper}>
                  <img
                    src={`http://localhost:5000/uploads/vendorPayments/${savedImages.paymentProof}`}
                    alt="Payment Proof"
                    className={styles.documentImage}
                  />
                  <button
                    type="button"
                    className={styles.zoomButton}
                    onClick={() => openZoom(`http://localhost:5000/uploads/vendorPayments/${savedImages.paymentProof}`, 'Payment Receipt')}
                    aria-label="Zoom Payment Receipt"
                  >
                    <i className="fas fa-search-plus"></i>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

  {/* Action buttons removed per request */}
    {zoomOpen && (
      <div className={styles.imageModalOverlay} onClick={closeZoom} role="dialog" aria-modal="true">
        <div className={styles.imageModalContent} onClick={(e) => e.stopPropagation()}>
          <button type="button" className={styles.modalCloseBtn} onClick={closeZoom} aria-label="Close zoomed image">×</button>
          <img src={zoomSrc} alt={zoomAlt} className={styles.imageModalImage} />
          <div className={styles.imageModalCaption}>{zoomAlt}</div>
        </div>
      </div>
    )}
    </div>
  );
};

export default ApprovalPage;