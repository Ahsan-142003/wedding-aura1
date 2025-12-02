import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';

import 'bootstrap/dist/css/bootstrap.min.css';



import './App.css';
import Home from './CustomerPage/MainPage/Home';
import Wishlist from './CustomerPage/MainPage/Wishlist';
import OrderHistory from './CustomerPage/MainPage/profile/OrderHistory';
import SearchResults from './CustomerPage/MainPage/SearchResults';
import FollowingShops from './CustomerPage/MainPage/FollowingShops/FollowingShops';
import { ParlorHome } from './CustomerPage/ParlorSide/home/ParlorHome';
import ServiceDetailsPage from './CustomerPage/ParlorSide/servicesPages/ServiceDetailsPage';
import Appointment from './CustomerPage/ParlorSide/appointment/Appointment';
import Confirmation from './CustomerPage/ParlorSide/appointment/Confirmation';
import AppointmentsSidebar from './CustomerPage/ParlorSide/appointment/AppointmentsSidebar';



import { WeddingHome } from './CustomerPage/WeddingSide/home/WeddingHome';
import RentalHome from './CustomerPage/RentalSide/home/RentalHome';
import CustomizationHome from './CustomerPage/Customization Side/home/CustomizationHome';

import RentalProductPage from './CustomerPage/RentalSide/rental product pages/RentalProductPage';
import CustomizeProductPage from './CustomerPage/Customization Side/customize product pages/CustomizeProductPage';
import ProductDetailsPage from './CustomerPage/WeddingSide/productsPages/ProductDetailsPage';
import ViewProductDetails from './CustomerPage/WeddingSide/view product details/ViewProductDetails';
import ViewRentalProduct from './CustomerPage/RentalSide/view rental product details/ViewRentalProduct';
import ViewCustomizeDetails from './CustomerPage/Customization Side/view customize product details/ViewCustomizeDetails';
import CustomizeSidebar from './CustomerPage/Customization Side/customize sidebar/CustomizeSidebar';
import Weddingstore from './CustomerPage/store or parlor/Weddingstore';
import Parlorstore from './CustomerPage/store or parlor/Parlorstore';
import RentalBookingDetails from './CustomerPage/RentalSide/Confirmation/RentalBookingDetails';
import CheckOutPage from './CustomerPage/WeddingSide/checkout/CheckOutPage';
import CheckoutCustomize from './CustomerPage/Customization Side/checkout/CheckoutCustomize';
import SalesPage from './CustomerPage/Sale/SalesPage';



import Login from './CustomerPage/authentication/Login';
import Signup from './CustomerPage/authentication/Signup';


import Profile from './CustomerPage/MainPage/profile/Profile';
import UpdateProfile from './CustomerPage/MainPage/profile/UpdateProfile';



import ParlorDashboard from './Vendor/ParlorVendor/dashboard/ParlorDasboard';
import MyService  from './Vendor/ParlorVendor/dashboard/services/MyService';
import AppointmentPage from './Vendor/ParlorVendor/dashboard/appointments/AppointmentPage';
import AddServices from './Vendor/ParlorVendor/serviceManagement/AddServices';
import EditService from './Vendor/ParlorVendor/serviceManagement/EditService';
import ViewService from './Vendor/ParlorVendor/serviceManagement/ViewService';
import ParlorVendorProfile from './Vendor/ParlorVendor/dashboard/profile/ParlorVendorProfile';
import ParlorVendorUpdateProfile from './Vendor/ParlorVendor/dashboard/profile/ParlorVendorUpdateProfile';
import RevenuePage from './Vendor/ParlorVendor/dashboard/Revenue/RevenuePage';



import WeddingDashboard from './Vendor/WeddingVendor/dashboard/WeddingDashboard';
import Revenue from './Vendor/WeddingVendor/dashboard/Revenue/Revenue';
import MyProducts from './Vendor/WeddingVendor/dashboard/products/MyProducts';
import Orders from './Vendor/WeddingVendor/dashboard/orders/Orders';
import AddProducts from './Vendor/WeddingVendor/productManagement/AddProducts';
import EditProducts from './Vendor/WeddingVendor/productManagement/EditProducts';
import ViewProducts from './Vendor/WeddingVendor/productManagement/ViewProducts';
import RentalPage from './Vendor/WeddingVendor/dashboard/rental/RentalPage';
import CustomizePage from './Vendor/WeddingVendor/dashboard/customize/CustomizePage';
import AddCustomize from './Vendor/WeddingVendor/customizeProducts/AddCustomize';
import EditCustomize from './Vendor/WeddingVendor/customizeProducts/EditCustomize';
import ViewCustomize from './Vendor/WeddingVendor/customizeProducts/ViewCustomize';
import AddRental from './Vendor/WeddingVendor/rentalProductManagement/AddRental';
import EditRental from './Vendor/WeddingVendor/rentalProductManagement/EditRental';
import ViewRental from './Vendor/WeddingVendor/rentalProductManagement/ViewRental';
import RentalOrders from './Vendor/WeddingVendor/dashboard/orders/RentalOrders/RentalOrders';
import ProductOrders from './Vendor/WeddingVendor/dashboard/orders/ProductOrders/ProductOrders';
import VendorProfile from './Vendor/WeddingVendor/dashboard/profile/VendorProfile';
import VendorUpdateProfile from './Vendor/WeddingVendor/dashboard/profile/VendorUpdateProfile';
import ManageSales from './Vendor/WeddingVendor/saleManagement/ManageSales';
import ParlorManageSales from './Vendor/ParlorVendor/saleManagement/ParlorManageSales';





import VendorLogin from './Vendor/VendorAuthentication/VendorLogin';
import VendorSignup from './Vendor/VendorAuthentication/VendorSignup';
import Otp from './Vendor/VendorAuthentication/Otp';
import VendorDetailPage from './Vendor/VendorAuthentication/VendorDetailPage';
import TermsAndPolicy from './Vendor/VendorAuthentication/TermsAndPolicy';


// Admin Components
import AdminLayout from './Admin/dashboard/layout/AdminLayout';
import { AdminDashboard } from './Admin/dashboard/AdminDashboard';
import VendorRequests from './Admin/dashboard/vendor requests/VendorRequests';
import AllVendors from './Admin/dashboard/all vendors/AllVendors';
import VendorRevenue from './Admin/dashboard/vendor revenue/VendorRevenue';

import AdminRevenue from './Admin/dashboard/revenue/AdminRevenue';
import AddCategory from './Admin/dashboard/add category/AddCategory';

import AdminLogin from './Admin/adminAuthentication/AdminLogin';
import AdminPrivateRoute from './Admin/adminAuthentication/AdminPrivateRoute';

import CustomizationOrders from './Vendor/WeddingVendor/dashboard/orders/CustomizationOrders/CustomizationOrders';

// import RevenueReport from './Admin/RevenueReport';
// abc



// Scroll to top on every route change
const ScrollToTop = () => {
  const { pathname } = useLocation();
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname]);
  return null;
};

const AppContent = () => {
  const location = useLocation();
  
  // Global auth expiry handling: logout when token expires (2 hours) and respond to storage events from other tabs
  React.useEffect(() => {
    const currentPath = location.pathname;
    const isVendorOrAdminPage = currentPath.startsWith('/vendor') || currentPath.startsWith('/admin') || 
                                 currentPath.startsWith('/wedding/dashboard') || currentPath.startsWith('/parlor/dashboard') ||
                                 currentPath.startsWith('/wedding/products') || currentPath.startsWith('/parlor/services') ||
                                 currentPath.startsWith('/wedding/orders') || currentPath.startsWith('/parlor/appointments') ||
                                 currentPath.startsWith('/rental-orders') || currentPath.startsWith('/wedding/customize') ||
                                 currentPath.startsWith('/wedding/add-rental') || currentPath.startsWith('/add-product') ||
                                 currentPath.startsWith('/add-service') || currentPath.startsWith('/edit-service') ||
                                 currentPath.startsWith('/add-customize') || currentPath.startsWith('/add-rental') ||
                                 currentPath.startsWith('/edit-product') || currentPath.startsWith('/edit-rental') ||
                                 currentPath.startsWith('/edit-customize') || currentPath.startsWith('/view-rental') ||
                                 currentPath.startsWith('/view-product') || currentPath.startsWith('/view-service') ||
                                 currentPath.startsWith('/view-customize');
    
    // If admin path, validate admin token expiry and redirect to login if invalid
    if (currentPath.startsWith('/admin')) {
      const adminToken = localStorage.getItem('adminToken');
      if (!adminToken) {
        if (!currentPath.startsWith('/admin/login')) {
          window.location.replace('/admin/login');
        }
        return;
      }
      try {
        const parts = adminToken.split('.');
        if (parts.length >= 2) {
          const payload = JSON.parse(atob(parts[1]));
          if (payload && payload.exp && Date.now() > payload.exp * 1000) {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminTokenExpiry');
            window.location.replace('/admin/login');
            return;
          }
        }
      } catch (_) {}
    }

    // Skip all customer auth logic if we're on vendor/admin pages (non-customer)
    if (isVendorOrAdminPage) return;

    const performLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('tokenExpiry');
      
      // Dispatch event to clear all counts/sidebars in same tab
      window.dispatchEvent(new CustomEvent('auth:logout'));
      
        // Redirect to home page instead of login
        setTimeout(() => {
          try { window.location.href = '/'; } catch (e) { /* ignore */ }
        }, 50);
    };

    const checkExpiry = () => {
      let expiry = Number(localStorage.getItem('tokenExpiry') || 0);
      const token = localStorage.getItem('token');
      if (!token) return;
      // If no stored expiry, try reading from JWT 'exp' claim (seconds since epoch)
      if (!expiry) {
        try {
          const parts = token.split('.');
          if (parts.length >= 2) {
            const payload = JSON.parse(atob(parts[1]));
            if (payload && payload.exp) {
              expiry = payload.exp * 1000; // convert to ms
              localStorage.setItem('tokenExpiry', String(expiry));
            }
          }
        } catch (_) {
          // ignore malformed tokens
        }
      }
      if (expiry && Date.now() > expiry) {
        performLogout();
        return;
      }
      if (expiry) {
        // schedule logout for current tab
        const timeout = expiry - Date.now();
        if (timeout > 0) {
          const id = setTimeout(performLogout, timeout);
          return () => clearTimeout(id);
        }
      }
    };

    checkExpiry();

    const onStorage = (e) => {
      // if token removed in another tab -> clear local storage but stay on current page
      if (e.key === 'token' && !e.newValue) {
        // Just remove the keys, don't redirect
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('tokenExpiry');
        
        // Dispatch custom events to clear all sidebars/counts in same tab
        window.dispatchEvent(new CustomEvent('auth:logout'));
        
        // Let the page's own auth check handle the UI update, don't force redirect
      }
      // if tokenExpiry changed and now past -> logout
      if (e.key === 'tokenExpiry') {
        const expiry = Number(e.newValue || 0);
        if (expiry && Date.now() > expiry) performLogout();
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [location.pathname]);
  return (
    <div className="App">
      <ScrollToTop />

      <Routes>
          {/* Home Route */}
          <Route path='/' element={<Home />} />

          {/* Authentication Routes */}
          <Route path='/login' element={<Login />}/>
          <Route path='/signup' element={<Signup />}/>
          <Route path='/wishlist' element={<Wishlist />}/>
          <Route path='/orders' element={<OrderHistory />}/>
          <Route path='/search' element={<SearchResults />}/>


          {/* Profile Routes */} 
          <Route path='/profile' element={<Profile />}/>
          <Route path='/update-profile' element={<UpdateProfile />}/>



          {/* Parlor Routes */}
          <Route path="/parlor/home" element={<ParlorHome />} />  
          <Route path="/services/:category" element={<ServiceDetailsPage />} />
          <Route path="/service/:id" element={<ViewService />} />
          <Route path="/appointment/:id" element={<Appointment />} />
          <Route path="/confirmation" element={<Confirmation />} />
          <Route path="/appointments/sidebar" element={<AppointmentsSidebar />} />

          {/* Wedding Routes */}
          
          <Route path="/wedding/home" element={<WeddingHome />} />      
          <Route path="/products/:category" element={<ProductDetailsPage />} />
          <Route path='/wedding/view-product/:id' element={<ViewProductDetails />} />
          <Route path='/wedding/checkout' element={<CheckOutPage />} />
          
          {/* Customer-facing Customization page */}
          <Route path='/customization/home' element={<CustomizationHome />} />
          {/* Customization product details page */}
          <Route path='/customize-details/:id' element={<ViewCustomizeDetails />} />
          {/* Customization sidebar direct route */}
          <Route path='/customize/sidebar' element={<CustomizeSidebar openDefault={true} />} />
          <Route path="/customize-products/:category" element={<CustomizeProductPage />} />
          <Route path='/customize/checkout' element={<CheckoutCustomize />} />

          {/* Sales Page */}
          <Route path='/sale' element={<SalesPage />} />


          {/* Rental Routes */}

          <Route path="/rental/home" element={<RentalHome />} />
          <Route path="/rental/products/:category" element={<RentalProductPage />} /> 
          <Route path='/rental/view-product/:id' element={<ViewRentalProduct />} />
          <Route path='/rental/booking/:bookingId' element={<RentalBookingDetails />} />

          
          
          {/* Presentational vendor store (UI-only) */}
          <Route path='wedding/store/:vendorId' element={<Weddingstore />} />
          {/* Parlor-specific presentational store */}
          <Route path='/parlor/store/:vendorId' element={<Parlorstore />} />

          {/* Following shops page */}
          <Route path='/following-shops' element={<FollowingShops />} />




          {/* parlor Dashboard Routes */}
          <Route path="/parlor/dashboard" element={<ParlorDashboard />} />
          <Route path="/parlor/profile" element={<ParlorVendorProfile />} />
          <Route path="/parlor/update-profile" element={<ParlorVendorUpdateProfile />} />
          <Route path="/parlor/appointments" element={<AppointmentPage />} />
          <Route path="/parlor/services" element={<MyService />} /> 
          <Route path="/parlor/revenue" element={<RevenuePage />} />
          <Route path="/add-service" element={<AddServices />} /> 
          <Route path="/edit-service/:serviceId" element={<EditService />} />
          <Route path="/view-service/:id" element={<ViewService />} />
            <Route path="/parlor/revenue" element={<RevenuePage />} />
            <Route path="/wedding/revenue" element={<Revenue />} />
          <Route path='/parlor/manage-sales' element={<ParlorManageSales />} />

          {/* Wedding Dashboard Routes */} 
          <Route path="/wedding/dashboard" element={<WeddingDashboard />} />
          <Route path="/wedding/revenue" element={<Revenue />} />
          <Route path='/wedding/orders' element={<Orders />} />
          <Route path='/rental-orders' element={<RentalOrders />} />
            <Route path='/product-orders' element={<ProductOrders />} />
          <Route path='/wedding/products' element={<MyProducts />} />
          <Route path='/wedding/customize' element={<CustomizePage />} />
          <Route path='/wedding/add-customize' element={<AddCustomize />} />
          <Route path='/edit-customize/:id' element={<EditCustomize />} />
          <Route path='/view-customize/:id' element={<ViewCustomize />} />
          <Route path='/wedding/add-rental' element={<RentalPage />} />
          <Route path='/wedding/manage-sales' element={<ManageSales />} />
          <Route path='/add-product' element={<AddProducts />} />
          <Route path='/add-customize' element={<AddCustomize />} />
          <Route path='/add-rental' element={<AddRental />} />
          <Route path='/edit-product/:productId' element={<EditProducts />} />
          <Route path='/edit-rental/:rentalId' element={<EditRental />} />
          <Route path='/view-rental/:id' element={<ViewRental />} />
          <Route path='/view-product/:id' element={<ViewProducts />} />







          {/* vendor Authentication */}
          <Route path="/vendor/login" element={<VendorLogin/>} />
          <Route path="/vendor/signup" element={<VendorSignup/>} />

          {/* otp */}
          <Route path="/vendor/VendorAuthentication/Otp" element={<Otp />} />

         

          {/* Vendor Detail Form */}
          <Route path="/vendor/details" element={<VendorDetailPage />} />

          {/* Vendor Terms and Policy */}
          <Route path="/vendor/terms-and-policy" element={<TermsAndPolicy />} />

          {/* Public Terms page (used by signup link) */}
          <Route path="/terms" element={<TermsAndPolicy />} />

          {/* Vendor Profile Routes */}
          <Route path="/vendor/profile" element={<VendorProfile />} />
          <Route path="/vendor/update-profile" element={<VendorUpdateProfile />} />


          { /* Admin Routes */}
      {/* Admin Dashboard with Nested Routes */}
      <Route path="/admin/" element={<AdminPrivateRoute><AdminLayout /></AdminPrivateRoute>}>
        <Route index element={<AdminDashboard />} />
        {/* index ka mtlb k jab hum admin/layout bhi likhen toh woh dashboard kole gaa direct */}
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="vendors" element={<VendorRequests />} />
        <Route path="all-vendors" element={<AllVendors />} />
        <Route path="revenue" element={<AdminRevenue/>} />
        <Route path="vendor-revenue" element={<VendorRevenue/>} />
  <Route path="add-category" element={<AddCategory/>} />
      </Route>

        {/* Admin auth routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path='/customization-orders' element={<CustomizationOrders />} />
      </Routes>
    </div>
  );
};

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
