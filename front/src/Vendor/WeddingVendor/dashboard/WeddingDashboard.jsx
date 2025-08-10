import React, { useState } from "react";
import Sidebar from '../sidebar/Sidebar';
import style from './WeddingDashboard.module.css';
const WeddingDashboard = () => {
  
 

  return (
    <div className={style.dashboardContainer}>
      <Sidebar />
      <main className={style.mainContent}>
        <div className={style.header}>
          <h2>Wedding Dashboard</h2>
          <div className={style.userInfo}>
            <img src="https://i.pravatar.cc/40" alt="User" />
            <span> Wedding Vendor</span>
          </div>
        </div>

        <div className={style.cards}>
          <div className={style.card}><h3>Orders</h3><p>2</p></div>
          <div className={style.card}><h3>Products Listed</h3><p>4</p></div>
          <div className={style.card}><h3>Clients</h3><p>4</p></div>
          <div className={style.card}><h3>Est. Revenue</h3><p>Rs. 3</p></div>
        </div>

        
      </main>
    </div>
  );
};
export default WeddingDashboard;
