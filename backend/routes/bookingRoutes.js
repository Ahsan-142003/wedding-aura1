const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Service = require('../models/Service'); // Make sure this path is correct
const User = require('../models/User');


// Create a new booking
router.post('/', async (req, res) => {
  try {
    const { userId, serviceId, date, timeSlot } = req.body;

    if (!userId || !serviceId || !date || !timeSlot) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    // Find the time slot and check availability
    const slot = service.slots.find(s => s.time === timeSlot);
    if (!slot) {
      return res.status(400).json({ message: 'Selected time slot not found' });
    }

    if (slot.maxBookings <= 0) {
      return res.status(400).json({ message: 'This time slot is fully booked' });
    }

    // Create the booking
    const newBooking = new Booking({
      userId,
      serviceId,
      date,
      timeSlot,
    });
    await newBooking.save();

    // Decrement the maxBookings count
    slot.maxBookings -= 1;
    await service.save();

    res.json({ message: 'Booking created and slot updated successfully' });
  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({ message: 'Server error while creating booking' });
  }
});


// GET all bookings (you can customize this per vendor if needed)
router.get('/', async (req, res) => {
  try {
    const bookings = await Booking.find({})
      .populate('userId', 'name')       // Populate user name
      .populate('serviceId', 'name');   // Populate service name

    res.json(bookings);
  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT /api/bookings/:id/status
router.put('/:id/status', async (req, res) => {
  try {
    const { status } = req.body; // 'Cancelled' or 'Done'
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    // Only allow changing to Cancelled or Done
    if (!['Cancelled', 'Done'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status update' });
    }

    // If cancelling, update service slot availability
    if (status === 'Cancelled') {
      const service = await Service.findById(booking.serviceId);
      const slot = service.slots.find(s => s.time === booking.timeSlot);
      if (slot) {
        slot.maxBookings += 1;
        await service.save();
      }
    }

    booking.status = status;
    await booking.save();

    res.json({ message: `Booking marked as ${status}` });
  } catch (error) {
    console.error('Error updating booking status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/bookings/clients-served
router.get('/clients-served', async (req, res) => {
  try {
    // Aggregate to find unique userIds with status 'Done'
    const result = await Booking.aggregate([
      { $match: { status: 'Done' } },          // filter only Done bookings
      { $group: { _id: "$userId" } },          // group by userId (unique users)
      { $count: "count" }                       // count unique users
    ]);

    // result is something like [{ count: 5 }] or [] if none
    const count = result.length > 0 ? result[0].count : 0;

    res.json({ count });
  } catch (error) {
    console.error("Error fetching clients served count:", error);
    res.status(500).json({ message: "Server error" });
  }
});








// i think not correct code!


// Get bookings for a user (by userId)
router.get('/user/:userId', async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.params.userId })
      .populate('serviceId')
      .populate('userId', '-password');
    res.json(bookings);
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ message: 'Server error while fetching bookings' });
  }
});

// Optional: Get booking by ID
router.get('/:id', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('serviceId')
      .populate('userId', '-password');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Optional: Delete booking
router.delete('/:id', async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    res.json({ message: 'Booking deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
