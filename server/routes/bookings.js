/*
 * routes/bookings.js
 * Defines all HTTP routes for event bookings.
 * Routes handle OTP requests, booking creation, admin confirmation,
 * listing user bookings, and cancellation. All routes require authentication.
 */

const express = require('express');
const router = express.Router();
const { bookEvent, confirmBooking, getMyBookings, cancelBooking, sendBookingOTP } = require('../controllers/bookingController');
const { protect, admin } = require('../middleware/auth');

// POST /api/bookings/send-otp - Send an OTP before booking an event
router.post('/send-otp', protect, sendBookingOTP);

// POST /api/bookings - Create a new booking request for an event
router.post('/', protect, bookEvent);

// PUT /api/bookings/:id/confirm - Admin confirms a booking and deducts a seat
router.put('/:id/confirm', protect, admin, confirmBooking);

// GET /api/bookings/my - Get all bookings for the logged-in user (or all bookings for admins)
router.get('/my', protect, getMyBookings);

// DELETE /api/bookings/:id - Cancel a booking (user can cancel their own; admin can cancel any)
router.delete('/:id', protect, cancelBooking);

module.exports = router;
