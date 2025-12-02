const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// inline token verifier (reuse pattern from rental routes)
const SECRET_KEY = process.env.JWT_SECRET || 'weddingAura';
function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Authorization token missing' });
    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, SECRET_KEY);
    req.userId = payload.id;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Create a new booking
router.post('/', verifyToken, async (req, res) => {
  try {
    const { 
      serviceId, 
      customerName, 
      customerEmail = '', // Make email optional
      customerPhone, 
      date, 
      timeSlot 
    } = req.body;

    // Validate required fields
    const missingFields = [];
    if (!serviceId) missingFields.push('serviceId');
    if (!customerName) missingFields.push('customerName');
    if (!customerPhone) missingFields.push('customerPhone');
    if (!date) missingFields.push('date');
    if (!timeSlot) missingFields.push('timeSlot');

    if (missingFields.length > 0) {
      return res.status(400).json({ 
        message: 'Missing required fields',
        missingFields 
      });
    }

    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    // Determine effective price (respect sale if active) and snapshot sale fields
    let effectivePrice = service.price;
    if (service.isOnSale && Number(service.salePercentage) > 0) {
      effectivePrice = Math.round(service.price * (1 - Number(service.salePercentage) / 100));
    }

    const newBooking = new Booking({
      userId: req.userId,
      serviceId,
      vendorId: service.vendorId,
      customerName,
      customerEmail,
      customerPhone,
      date,
      timeSlot,
      price: effectivePrice,
      serviceName: service.name,
      serviceCategory: service.category,
      isOnSale: !!service.isOnSale,
      salePercentage: Number(service.salePercentage) || 0
    });

    await newBooking.save();

    res.status(201).json({ 
      message: 'Booking created successfully',
      booking: newBooking 
    });
  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({ 
      message: 'Server error while creating booking',
      error: error.message 
    });
  }
});


// Status update endpoint (for Confirm/Cancel/Complete buttons)
router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, updateRevenue, revenueAction } = req.body;
    
    // Allow these status changes from the frontend buttons
    const allowedStatuses = ['Confirmed', 'Cancelled', 'Completed', 'Pending'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid status for this operation' 
      });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ 
        success: false,
        message: 'Booking not found' 
      });
    }

    // Status transition validation
    const currentStatus = booking.status;
    const validTransitions = {
      'Pending': ['Confirmed', 'Cancelled'],
      'Confirmed': ['Completed', 'Cancelled', 'Pending'], // Allow reverting to pending and cancellation
      'Completed': ['Confirmed', 'Cancelled'], // Allow reverting completion and cancellation
      'Cancelled': ['Pending', 'Confirmed'] // Allow reactivating cancelled bookings
    };

    if (!validTransitions[currentStatus]?.includes(status)) {
      return res.status(400).json({ 
        success: false,
        message: `Cannot change status from ${currentStatus} to ${status}`
      });
    }

    // Special handling for confirmation
    if (status === 'Confirmed') {
      const service = await Service.findById(booking.serviceId);
      if (!service) {
        return res.status(404).json({ 
          success: false,
          message: 'Service not found' 
        });
      }

      const dayName = getDayName(booking.date);
      let slots = [];
      
      if (service.customDaySlots?.[dayName]?.length > 0) {
        slots = service.customDaySlots[dayName];
      } else if (service.commonDays?.[dayName]) {
        slots = service.commonSlots;
      }

      const slot = slots.find(s => s.time === booking.timeSlot);
      if (!slot || slot.maxBookings <= 0) {
        return res.status(400).json({ 
          success: false,
          message: 'Time slot no longer available' 
        });
      }

      // Update slot availability
      slot.maxBookings -= 1;
      await service.save();

      // Send confirmation email to customer
      try {
        const { sendEmail } = require('../utils/emailService');
        await sendEmail({
          to: booking.customerEmail,
          subject: 'Your Appointment is Confirmed - Wedding Aura',
          html: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #4A90E2;">Appointment Confirmed</h2>
            <p>Hello ${booking.customerName},</p>
            <p>Your appointment for <strong>${service.name}</strong> (${service.category}) on <strong>${booking.date}</strong> at <strong>${booking.timeSlot}</strong> has been <span style='color:green;font-weight:bold;'>confirmed</span>.</p>
            <p>Price: <strong>Rs. ${booking.price}</strong></p>
            <hr style="border: 1px solid #eee; margin: 20px 0;">
            <p style="color: #999; font-size: 12px;">This is an automated message from Wedding Aura. Please do not reply to this email.</p>
          </div>`
        });
      } catch (err) {
        console.error('Error sending confirmation email:', err);
      }
    }

    // Handle revenue tracking for completion/cancellation of completed bookings
    if (updateRevenue && revenueAction) {
      try {
        const service = await Service.findById(booking.serviceId);
        if (service && service.vendorId) {
          const Vendor = require('../models/Vendor');
          const vendor = await Vendor.findById(service.vendorId);
          
          if (vendor) {
            const revenueAmount = parseFloat(booking.price) || 0;
            
            if (revenueAction === 'add') {
              vendor.totalRevenue = (vendor.totalRevenue || 0) + revenueAmount;
            } else if (revenueAction === 'subtract') {
              vendor.totalRevenue = Math.max(0, (vendor.totalRevenue || 0) - revenueAmount);
            }
            
            await vendor.save();
          }
        }
      } catch (revenueError) {
        console.error('Error updating revenue:', revenueError);
        // Continue with status update even if revenue update fails
      }
    }

    // Update booking status
    booking.status = status;
    await booking.save();

    // Send cancellation email if status is Cancelled
    if (status === 'Cancelled') {
      try {
        const { sendEmail } = require('../utils/emailService');
        await sendEmail({
          to: booking.customerEmail,
          subject: 'Your Appointment is Cancelled - Wedding Aura',
          html: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc3545;">Appointment Cancelled</h2>
            <p>Hello ${booking.customerName},</p>
            <p>Your appointment for <strong>${booking.serviceName}</strong> (${booking.serviceCategory}) on <strong>${booking.date}</strong> at <strong>${booking.timeSlot}</strong> has been <span style='color:#dc3545;font-weight:bold;'>cancelled</span>.</p>
            <p>If you have any questions or wish to reschedule, please contact us.</p>
            <hr style="border: 1px solid #eee; margin: 20px 0;">
            <p style="color: #999; font-size: 12px;">This is an automated message from Wedding Aura. Please do not reply to this email.</p>
          </div>`
        });
      } catch (err) {
        console.error('Error sending cancellation email:', err);
      }
    }

    let statusMessage = 'updated';
    if (status === 'Confirmed') statusMessage = 'confirmed';
    else if (status === 'Cancelled') statusMessage = 'cancelled';
    else if (status === 'Completed') statusMessage = 'marked as completed';
    
    res.json({ 
      success: true,
      message: `Booking ${statusMessage} successfully`,
      booking 
    });

  } catch (error) {
    console.error('Error updating booking status:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while updating booking status',
      error: error.message 
    });
  }
});


// Helper function to get day name
function getDayName(dateString) {
  const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const date = new Date(dateString);
  return days[date.getDay()];
}

// ... (keep all your other existing routes like GET, status update, etc.)


// Get bookings for logged-in user (JWT protected)
router.get('/mine', verifyToken, async (req, res) => {
  try {
    const userId = req.userId;
    // Populate service to get image and vendor info
    const bookings = await Booking.find({ userId })
      .sort({ createdAt: -1 })
      .populate({ path: 'serviceId', select: 'image price isOnSale salePercentage vendorId' })
      .lean();

    // Attach additional fields for frontend
    const bookingsWithImage = bookings.map(b => {
      let serviceImg = '';
      let serviceOriginalPrice = null;
      let serviceIsOnSale = false;
      let serviceSalePercentage = 0;
      if (b.serviceId) {
        if (b.serviceId.image) serviceImg = b.serviceId.image;
        if (typeof b.serviceId.price !== 'undefined') serviceOriginalPrice = b.serviceId.price;
        serviceIsOnSale = !!b.serviceId.isOnSale;
        serviceSalePercentage = Number(b.serviceId.salePercentage) || 0;
      }
      return { 
        ...b, 
        image: serviceImg, 
        serviceOriginalPrice,
        serviceIsOnSale,
        serviceSalePercentage
      };
    });

    res.json(bookingsWithImage || []);
  } catch (err) {
    console.error('Booking GET /mine error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get bookings for a specific user by email
router.get('/user/:email', async (req, res) => {
  try {
    // Populate service image so frontend can display service picture in order history
    const bookings = await Booking.find({ customerEmail: req.params.email })
      .sort({ createdAt: -1 })
      .populate('serviceId', 'image price isOnSale salePercentage');

    // Attach a top-level `image` field to each booking (with server prefix when needed)
    const enhanced = bookings.map(b => {
      const obj = b.toObject ? b.toObject() : b;
      const svc = b.serviceId;
      let imageUrl = null;
      let serviceOriginalPrice = null;
      let serviceIsOnSale = false;
      let serviceSalePercentage = 0;
      if (svc) {
        if (svc.image) {
          const raw = String(svc.image);
          if (/^https?:\/\//i.test(raw)) imageUrl = raw;
          else {
            imageUrl = raw.startsWith('/') ? `http://localhost:5000${raw}` : `http://localhost:5000/${raw}`;
          }
        }
        if (typeof svc.price !== 'undefined') serviceOriginalPrice = svc.price;
        serviceIsOnSale = !!svc.isOnSale;
        serviceSalePercentage = Number(svc.salePercentage) || 0;
      }
      obj.image = imageUrl;
      obj.serviceOriginalPrice = serviceOriginalPrice;
      obj.serviceIsOnSale = serviceIsOnSale;
      obj.serviceSalePercentage = serviceSalePercentage;
      return obj;
    });

    res.json(enhanced);
  } catch (err) {
    console.error('Error fetching user bookings:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all bookings
router.get('/', async (req, res) => {
  try {
    const bookings = await Booking.find({})
      .sort({ createdAt: -1 }); // Newest first
    res.json(bookings);
  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Test endpoint - Create a completed booking for rating testing
router.post('/test-completed/:serviceId', verifyToken, async (req, res) => {
  try {
    const { serviceId } = req.params;
    
    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    // Get user info
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Create a test completed booking
    const testBooking = new Booking({
      userId: req.userId,
      serviceId,
      vendorId: service.vendorId,
      customerName: user.fullName || 'Test Customer',
      customerEmail: user.email || 'test@example.com',
      customerPhone: user.phone || '03001234567',
      date: new Date().toISOString().split('T')[0], // Today's date
      timeSlot: '10:00 AM - 11:00 AM',
      price: service.price,
      serviceName: service.name,
      serviceCategory: service.category,
      status: 'Completed' // Set as completed for rating testing
    });

    await testBooking.save();

    res.json({ 
      message: 'Test completed booking created successfully',
      booking: testBooking 
    });
  } catch (error) {
    console.error('Test booking creation error:', error);
    res.status(500).json({ message: 'Server error while creating test booking' });
  }
});

// Get vendor information for a service
router.get('/service/:serviceId/vendor', async (req, res) => {
  try {
    const { serviceId } = req.params;
    
    // Find the service and get vendor info
    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }
    
    // Try to get vendor details
    const Vendor = require('../models/Vendor');
    const VendorDetails = require('../models/VendorDetails');
    
    let vendor = null;
    
    // First try to get detailed vendor info
    try {
      const vendorDetails = await VendorDetails.findOne({ vendorId: service.vendorId });
      if (vendorDetails) {
        vendor = vendorDetails;
      }
    } catch (err) {
      console.warn('Could not fetch vendor details:', err.message);
    }
    
    // If no detailed info, get basic vendor info
    if (!vendor) {
      try {
        vendor = await Vendor.findById(service.vendorId);
      } catch (err) {
        console.warn('Could not fetch basic vendor info:', err.message);
      }
    }
    
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    
    res.json({ vendor });
  } catch (err) {
    console.error('Error fetching service vendor:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;