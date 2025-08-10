import React, { useEffect, useState } from 'react';
import styles from './AllVendors.module.css';
import axios from 'axios';

const AllVendor = () => {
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

  return (
    <div className={styles.container}>
      <h2 className={styles.heading}>All Registered Vendors</h2>
      {vendors.length === 0 ? (
        <p className={styles.message}>No vendors found.</p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Status</th>
              <th>City</th>
              <th>Shop Name</th>
            </tr>
          </thead>
          <tbody>
            {vendors.map((vendor) => (
              <tr key={vendor._id}>
                <td>{vendor.firstName} {vendor.lastName}</td>
                <td>{vendor.email}</td>
                <td>{vendor.phone}</td>
                <td>{vendor.role}</td>
                <td className={vendor.isApproved ? styles.approved : styles.pending}>
                  {vendor.isApproved ? 'Approved' : 'Pending'}
                </td>
                <td>{vendor.city || 'N/A'}</td>
                <td>{vendor.shopName || 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AllVendor;
