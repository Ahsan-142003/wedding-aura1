import React from 'react';
import Sidebar from '../../sidebar/Sidebar';
import styles from './Orders.module.css';

const Orders = () => (
  <div className={styles.containerGrid}>
    <div className={styles.sidebarWrapper}>
      <Sidebar />
    </div>
    <main className={styles.mainContent}>
      <div style={{padding:'40px 20px'}}>
        <h2 style={{marginBottom:'12px'}}>Orders (Coming Soon)</h2>
        <p style={{color:'#666'}}>Currently empty. Design placeholder only.</p>
      </div>
    </main>
  </div>
);

export default Orders;