import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import ProductOrderStyle from '../dashboard/orders/ProductOrders/ProductOrders.module.css'; // Reusing styles
import Sidebar from '../sidebar/Sidebar';
import TopLayout from '../sidebar/TopLayout';
import RentalSales from './RentalSales';
import ProductSales from './ProductSales';
import CustomizeSales from './CustomizeSales';

const ManageSales = () => {
  const location = useLocation();
  const [page, setPage] = useState(location.state?.page === 'landing' ? null : (location.state?.page ?? null));
  
  // Dark theme state management
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return localStorage.getItem('vendorDarkMode') === 'true';
    } catch (e) {
      return false;
    }
  });

  useEffect(() => {
    if (location.state?.page) {
      setPage(location.state.page === 'landing' ? null : location.state.page);
    }
  }, [location.state]);

  // Effect to sync body class and localStorage with theme state
  useEffect(() => {
    try {
      if (isDarkMode) {
        document.body.classList.add('vendorDarkMode');
        localStorage.setItem('vendorDarkMode', 'true');
      } else {
        document.body.classList.remove('vendorDarkMode');
        localStorage.setItem('vendorDarkMode', 'false');
      }
    } catch (error) {
      console.error("Failed to update dark mode:", error);
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(prevMode => !prevMode);

  const topTitle = page === 'product' ? 'Product Sales' : page === 'rental' ? 'Rental Sales' : page === 'customize' ? 'Customization Sales' : 'Manage Sales';

  return (
    <div className={`${ProductOrderStyle.productDashboardContainer} ${isDarkMode ? ProductOrderStyle.darkTheme : ''}`}>
      <div className={ProductOrderStyle.productSidebarSection}><Sidebar /></div>
      
      <main className={ProductOrderStyle.productMainSection}>
        <TopLayout 
          title={topTitle} 
          subtitle="Boost your revenue with strategic discounts and promotions" 
          onThemeToggle={toggleDarkMode} 
          isDarkMode={isDarkMode} 
        />

        {!page ? (
          <div className={ProductOrderStyle.productFilterSection}>
            <button className={ProductOrderStyle.productViewBtn} onClick={() => setPage('product')}>
              <span style={{ marginRight: '8px' }}>📦</span>
              Product Sales
            </button>
            <button className={ProductOrderStyle.productViewBtn} onClick={() => setPage('rental')}>
              <span style={{ marginRight: '8px' }}>🏠</span>
              Rental Sales
            </button>
            <button className={ProductOrderStyle.productViewBtn} onClick={() => setPage('customize')}>
              <span style={{ marginRight: '8px' }}>🎨</span>
              Customization Sales
            </button>
          </div>
        ) : (
          <>
            {page === 'rental' && <RentalSales onBack={() => setPage(null)} showTopLayout={false} />}
            {page === 'product' && <ProductSales onBack={() => setPage(null)} showTopLayout={false} />}
            {page === 'customize' && <CustomizeSales onBack={() => setPage(null)} showTopLayout={false} />}
          </>
        )}
      </main>
    </div>
  );
};

export default ManageSales;