import React from 'react';
import styles from './ApprovalPage.module.css';

const ApprovalPage = ({ vendor, savedImages }) => {
  return (
    <div className={styles.detailsSummary}>
      <h2 className={styles.sectionTitle}><i className="fas fa-user me-2"></i>Personal Information</h2>
      <div className={styles.sectionContent}>
        <div><b>First Name:</b> {vendor.firstName}</div>
        <div><b>Last Name:</b> {vendor.lastName}</div>
        <div><b>Gender:</b> {vendor.gender}</div>
        <div><b>Date of Birth:</b> {vendor.dob}</div>
      </div>
      <h2 className={styles.sectionTitle}><i className="fas fa-id-card me-2"></i>CNIC Information</h2>
      <div className={styles.sectionContent}>
        <div><b>CNIC Number:</b> {vendor.cnicNumber}</div>
        <div><b>Issue Date:</b> {vendor.cnicIssueDate}</div>
        <div><b>Expiry Date:</b> {vendor.cnicExpiryDate}</div>
        <div><b>CNIC Front:</b> {savedImages.cnicFront && (<img src={`http://localhost:5000/uploads/vendorProfiles/${savedImages.cnicFront}`} alt="CNIC Front" style={{maxWidth:'100px'}} />)}</div>
        <div><b>CNIC Back:</b> {savedImages.cnicBack && (<img src={`http://localhost:5000/uploads/vendorProfiles/${savedImages.cnicBack}`} alt="CNIC Back" style={{maxWidth:'100px'}} />)}</div>
      </div>
      <h2 className={styles.sectionTitle}><i className="fas fa-money-check-alt me-2"></i>Payment</h2>
      <div className={styles.sectionContent}>
        <div><b>Payment Proof:</b> {savedImages.paymentProof && (<img src={`http://localhost:5000/uploads/vendorPayments/${savedImages.paymentProof}`} alt="Payment Proof" style={{maxWidth:'100px'}} />)}</div>
        <div><b>Transaction ID:</b> {vendor.transactionId}</div>
      </div>
      <h2 className={styles.sectionTitle}><i className="fas fa-store me-2"></i>Shop Information</h2>
      <div className={styles.sectionContent}>
        <div><b>Shop Name:</b> {vendor.shopName}</div>
        <div><b>Business Type:</b> {vendor.role}</div>
        <div><b>Address:</b> {vendor.address}</div>
        <div><b>City:</b> {vendor.city}</div>
        <div><b>Description:</b> {vendor.description}</div>
      </div>
    </div>
  );
};

export default ApprovalPage;
