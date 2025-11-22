const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const User = require('../models/User');

// Create a new booking
router.post('/', async (req, res) => {
  try {
    console.log('Incoming booking request:', req.body); // Add this for debugging
    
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
      serviceId,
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


// Status update endpoint (for Confirm/Cancel buttons)
router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    // Only allow these status changes from the frontend buttons
    const allowedStatuses = ['Confirmed', 'Cancelled'];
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

    // Only allow status change from Pending
    if (booking.status !== 'Pending') {
      return res.status(400).json({ 
        success: false,
        message: `Booking is already ${booking.status}`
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
    }

    // Update booking status
    booking.status = status;
    await booking.save();

    res.json({ 
      success: true,
      message: `Booking ${status === 'Confirmed' ? 'confirmed' : 'cancelled'} successfully`,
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


module.exports = router;