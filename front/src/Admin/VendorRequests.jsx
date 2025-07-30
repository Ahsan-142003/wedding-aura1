import React, { useEffect, useState } from 'react';
import styles from './VendorRequests.module.css';
import axios from 'axios';

const VendorRequests = () => {
  const [vendors, setVendors] = useState([]);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/admin/vendors');
      setVendors(response.data);
    } catch (error) {
      console.error('Error fetching vendors:', error);
    }
  };

  const handleApprove = async (vendorId) => {
    try {
      await axios.put(`http://localhost:5000/api/admin/approve/${vendorId}`);
      fetchVendors(); // refresh list
    } catch (error) {
      console.error('Error approving vendor:', error);
    }
  };

  return (
    <div className={styles.container}>
      <h2>Pending Vendor Requests</h2>
      {vendors.filter(v => !v.isApproved).length === 0 ? (
        <p>No pending requests</p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {vendors.filter(v => !v.isApproved).map((vendor) => (
              <tr key={vendor._id}>
                <td>{vendor.firstName} {vendor.lastName}</td>
                <td>{vendor.email}</td>
                <td>{vendor.role}</td>
                <td>
                  <button onClick={() => handleApprove(vendor._id)}>Approve</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default VendorRequests;
