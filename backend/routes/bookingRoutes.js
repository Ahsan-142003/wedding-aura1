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

    const newBooking = new Booking({
      serviceId,
      customerName,
      customerEmail,
      customerPhone,
      date,
      timeSlot,
      price: service.price,
      serviceName: service.name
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


// Confirm a booking (vendor action)
router.put('/:id/confirm', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if the booking is already confirmed or cancelled
    if (booking.status !== 'Pending') {
      return res.status(400).json({ 
        message: `Booking is already ${booking.status.toLowerCase()}`
      });
    }

    // Find the service and check slot availability
    const service = await Service.findById(booking.serviceId);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const dayName = getDayName(booking.date);
    let slots = [];
    
    // Get the correct slots for the day
    if (service.customDaySlots?.[dayName]?.length > 0) {
      slots = service.customDaySlots[dayName];
    } else if (service.commonDays?.[dayName]) {
      slots = service.commonSlots;
    }

    const slot = slots.find(s => s.time === booking.timeSlot);
    if (!slot) {
      return res.status(400).json({ message: 'Time slot no longer available' });
    }

    if (slot.maxBookings <= 0) {
      return res.status(400).json({ message: 'This time slot is fully booked' });
    }

    // Update the slot availability
    slot.maxBookings -= 1;
    await service.save();

    // Update booking status
    booking.status = 'Confirmed';
    await booking.save();

    res.json({ 
      message: 'Booking confirmed successfully',
      booking 
    });
  } catch (error) {
    console.error('Error confirming booking:', error);
    res.status(500).json({ message: 'Server error while confirming booking' });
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
    const bookings = await Booking.find({ customerEmail: req.params.email })
      .sort({ createdAt: -1 });
    res.json(bookings);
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