import React from 'react';
import ProductOrderStyle from '../dashboard/orders/ProductOrders/ProductOrders.module.css';

const SalesNav = ({ onSwitch }) => {
  return (
    <div className={ProductOrderStyle.productFilterSection}>
      <button className={ProductOrderStyle.productViewBtn} onClick={() => onSwitch && onSwitch('product')}>
        <span style={{ marginRight: '8px' }}>📦</span>
        Product Sales
      </button>
      <button className={ProductOrderStyle.productViewBtn} onClick={() => onSwitch && onSwitch('rental')}>
        <span style={{ marginRight: '8px' }}>🏠</span>
        Rental Sales
      </button>
      <button className={ProductOrderStyle.productViewBtn} onClick={() => onSwitch && onSwitch('customize')}>
        <span style={{ marginRight: '8px' }}>🎨</span>
        Customization Sales
      </button>
    </div>
  );
};

export default SalesNav;
