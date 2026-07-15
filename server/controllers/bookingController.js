/*
 * controllers/bookingController.js
 * Handles the full booking lifecycle: OTP generation, booking requests,
 * admin confirmation, listing bookings, and cancellation. Manages seat availability
 * on the associated Event model and sends email notifications when appropriate.
 */

const Booking = require('../models/Booking');
const Event = require('../models/Event');
const OTP = require('../models/OTP');
const { sendBookingEmail, sendOTPEmail } = require('../utils/email');

// Generates a random 6-digit OTP as a string (e.g., "123456")
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

/**
 * exports.sendBookingOTP
 * Sends an OTP to the logged-in user's email for the event_booking action.
 * Any previous booking OTP for this email is removed first.
 *
 * @param {Object} req  - Express request (req.user.email is used)
 * @param {Object} res  - Express response
 */
exports.sendBookingOTP = async (req, res) => {
    try {
        const otp = generateOTP();
        console.log(`[BOOKING OTP] ${req.user.email} -> ${otp}`);
        // Remove any existing booking OTP for this email before creating a new one
        await OTP.findOneAndDelete({ email: req.user.email, action: 'event_booking' });
        await OTP.create({ email: req.user.email, otp, action: 'event_booking' });
        await sendOTPEmail(req.user.email, otp, 'event_booking');
        res.json({ message: 'OTP sent successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error sending OTP', error: error.message });
    }
};

/**
 * exports.bookEvent
 * Creates a pending booking for an event. First validates the booking OTP,
 * checks that seats are available, and prevents duplicate active bookings.
 *
 * @param {Object} req  - Express request with body { eventId, otp }
 * @param {Object} res  - Express response
 */
exports.bookEvent = async (req, res) => {
    try {
        const { eventId, otp } = req.body;

        // Verify OTP explicitly before proceeding
        const validOTP = await OTP.findOne({ email: req.user.email, otp, action: 'event_booking' });
        if (!validOTP) {
            return res.status(400).json({ message: 'Invalid or expired OTP for booking' });
        }

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ message: 'Event not found' });
        if (event.availableSeats <= 0) return res.status(400).json({ message: 'No seats available' });

        // Prevent duplicate bookings unless the previous one was cancelled
        const existingBooking = await Booking.findOne({ userId: req.user.id, eventId });
        if (existingBooking && existingBooking.status !== 'cancelled') {
            return res.status(400).json({ message: 'Already booked or pending' });
        }

        const booking = await Booking.create({
            userId: req.user.id,
            eventId,
            status: 'pending',
            paymentStatus: 'not_paid',
            amount: event.ticketPrice
        });

        await OTP.deleteOne({ _id: validOTP._id }); // cleanup

        res.status(201).json({ message: 'Booking request submitted', booking });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

/**
 * exports.confirmBooking
 * Admin-only endpoint. Confirms a pending booking, optionally updates payment status,
 * deducts one available seat from the event, and sends a confirmation email.
 *
 * @param {Object} req  - Express request with params.id and body { paymentStatus }
 * @param {Object} res  - Express response
 */
exports.confirmBooking = async (req, res) => {
    try {
        const { paymentStatus } = req.body; // 'paid' or 'not_paid'
        // Load the booking and populate associated user and event details
        const booking = await Booking.findById(req.params.id).populate('userId').populate('eventId');
        if (!booking) return res.status(404).json({ message: 'Booking not found' });

        if (booking.status === 'confirmed') return res.status(400).json({ message: 'Booking is already confirmed' });

        // Re-check seat availability before confirming
        const event = await Event.findById(booking.eventId._id);
        if (event.availableSeats <= 0) {
            return res.status(400).json({ message: 'No seats available to confirm this booking' });
        }

        booking.status = 'confirmed';
        if (paymentStatus) {
            booking.paymentStatus = paymentStatus;
        }
        await booking.save();

        // Deduct one available seat now that the booking is confirmed
        event.availableSeats -= 1;
        await event.save();

        // Send email on admin confirmation
        await sendBookingEmail(booking.userId.email, booking.userId.name, booking.eventId.title);

        res.json({ message: 'Booking confirmed successfully', booking });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

/**
 * exports.getMyBookings
 * Returns bookings for the logged-in user. Admins receive all bookings
 * with user details; regular users receive only their own bookings.
 *
 * @param {Object} req  - Express request (req.user.id and req.user.role are used)
 * @param {Object} res  - Express response
 */
exports.getMyBookings = async (req, res) => {
    try {
        // Admins see all bookings; regular users see only their own
        const bookings = req.user.role === 'admin'
            ? await Booking.find().populate('eventId').populate('userId', 'name email').sort({ createdAt: -1 })
            : await Booking.find({ userId: req.user.id }).populate('eventId').sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

/**
 * exports.cancelBooking
 * Cancels a booking. Users can only cancel their own bookings; admins can cancel any.
 * If the booking was already confirmed, the event's availableSeats is restored.
 *
 * @param {Object} req  - Express request with params.id
 * @param {Object} res  - Express response
 */
exports.cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);
        if (!booking) return res.status(404).json({ message: 'Booking not found' });
        // Only allow cancellation by the booking owner or an admin
        if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized' });
        }
        if (booking.status === 'cancelled') return res.status(400).json({ message: 'Already cancelled' });

        const wasConfirmed = booking.status === 'confirmed';

        booking.status = 'cancelled';
        await booking.save();

        // Only restore the seat if it was actually confirmed and deducted
        if (wasConfirmed) {
            const event = await Event.findById(booking.eventId);
            if (event) {
                event.availableSeats += 1;
                await event.save();
            }
        }

        res.json({ message: 'Booking cancelled successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
