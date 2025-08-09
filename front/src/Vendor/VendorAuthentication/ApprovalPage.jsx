import React from 'react';
import styles from './ApprovalPage.module.css';

const ApprovalPage = ({ vendor, savedImages }) => {
  // Status logic (default: Pending)
  let status = 'Pending';
  let statusClass = styles.statusPending;
  // In future, you can set status = 'Approved' or 'Rejected' and update statusClass accordingly

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Vendor Approval Details</h1>
        <p className={styles.subtitle}>Review the submitted information for verification</p>
        <div className={styles.statusRow}>
          <span className={statusClass}>{status}</span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <i className="fas fa-user"></i>
          <h2>Personal Information</h2>
        </div>
        <div className={styles.cardBody}>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>First Name:</span>
            <span className={styles.detailValue}>{vendor.firstName}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Last Name:</span>
            <span className={styles.detailValue}>{vendor.lastName}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Gender:</span>
            <span className={styles.detailValue}>{vendor.gender}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Date of Birth:</span>
            <span className={styles.detailValue}>{vendor.dob}</span>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <i className="fas fa-id-card"></i>
          <h2>CNIC Information</h2>
        </div>
        <div className={styles.cardBody}>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>CNIC Number:</span>
            <span className={styles.detailValue}>{vendor.cnicNumber}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Issue Date:</span>
            <span className={styles.detailValue}>{vendor.cnicIssueDate}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Expiry Date:</span>
            <span className={styles.detailValue}>{vendor.cnicExpiryDate}</span>
          </div>
          <div className={styles.imageRow}>
            <div className={styles.imageContainer}>
              <span className={styles.detailLabel}>CNIC Front:</span>
              {savedImages.cnicFront && (
                <img 
                  src={`http://localhost:5000/uploads/vendorProfiles/${savedImages.cnicFront}`} 
                  alt="CNIC Front" 
                  className={styles.documentImage}
                />
              )}
            </div>
            <div className={styles.imageContainer}>
              <span className={styles.detailLabel}>CNIC Back:</span>
              {savedImages.cnicBack && (
                <img 
                  src={`http://localhost:5000/uploads/vendorProfiles/${savedImages.cnicBack}`} 
                  alt="CNIC Back" 
                  className={styles.documentImage}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <i className="fas fa-money-check-alt"></i>
          <h2>Payment Information</h2>
        </div>
        <div className={styles.cardBody}>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Transaction ID:</span>
            <span className={styles.detailValue}>{vendor.transactionId}</span>
          </div>
          <div className={styles.imageContainer}>
            <span className={styles.detailLabel}>Payment Proof:</span>
            {savedImages.paymentProof && (
              <img 
                src={`http://localhost:5000/uploads/vendorPayments/${savedImages.paymentProof}`} 
                alt="Payment Proof" 
                className={styles.documentImage}
              />
            )}
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <i className="fas fa-store"></i>
          <h2>Shop Information</h2>
        </div>
        <div className={styles.cardBody}>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Shop Name:</span>
            <span className={styles.detailValue}>{vendor.shopName}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Business Type:</span>
            <span className={styles.detailValue}>{vendor.role}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Address:</span>
            <span className={styles.detailValue}>{vendor.address}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>City:</span>
            <span className={styles.detailValue}>{vendor.city}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Description:</span>
            <span className={styles.detailValue}>{vendor.description}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApprovalPage;