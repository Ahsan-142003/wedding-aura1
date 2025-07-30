import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import 'bootstrap/dist/css/bootstrap.min.css';



import './App.css';
import { ParlorHome } from './CustomerPage/ParlorSide/home/ParlorHome';
import ServiceDetailsPage from './CustomerPage/ParlorSide/servicesPages/ServiceDetailsPage';
import Appointment from './CustomerPage/ParlorSide/appointment/Appointment';
import Confirmation from './CustomerPage/ParlorSide/appointment/Confirmation';

// import CheckoutPage from './CustomerPage/ParlorSide/checkout/CheckoutPage';


import Login from './CustomerPage/authentication/Login';
import Signup from './CustomerPage/authentication/Signup';


import  Profile  from './CustomerPage/ParlorSide/profile/Profile';
import {UpdateProfile} from './CustomerPage/ParlorSide/profile/UpdateProfile';



import ParlorDashboard from './Vendor/ParlorVendor/dashboard/ParlorDasboard';
import MyService from './Vendor/ParlorVendor/dashboard/MyService';
import AddServices from './Vendor/ParlorVendor/serviceManagement/AddServices';
import EditService from './Vendor/ParlorVendor/serviceManagement/EditService';
import ViewService from './Vendor/ParlorVendor/serviceManagement/ViewService';




function App() {
  return (
    <>
    <Router>
    <div className="App"> 
 
    <Routes>
          {/* Home Route */}
          <Route path="/"element={<ParlorHome />} />
          
          <Route path="/services/:category" element={<ServiceDetailsPage />} />
   



          <Route path='/login' element={<Login />}/>
          <Route path='/signup' element={<Signup />}/>
          <Route path='/profile' element={<Profile />}/>
          <Route path='/update-profile' element={<UpdateProfile />}/>
          <Route path="/appointment/:id" element={<Appointment />} />
          <Route path="/confirmation" element={<Confirmation />} />




          <Route path="/dashboard" element={<ParlorDashboard />} />
          <Route path="/services" element={<MyService />} /> 
          <Route path="/add-service" element={<AddServices />} /> 
          <Route path="/edit-service/:serviceId" element={<EditService />} />
          <Route path="/view-service/:id" element={<ViewService />} />

        </Routes>
    </div>
    </Router>



</>
  );
}

export default App;
