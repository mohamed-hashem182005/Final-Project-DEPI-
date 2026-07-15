/*
 * models/Booking.js
 * Mongoose model for event bookings. Links a user to an event and tracks
 * the booking status, payment status, and total amount. Timestamps are enabled.
 */

const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    status: { type: String, enum: ['confirmed', 'cancelled', 'pending'], default: 'pending' },
    paymentStatus: { type: String, enum: ['paid', 'not_paid'], default: 'not_paid' },
    amount: { type: Number, required: true }, // ticket price for this booking
    bookedAt: { type: Date, default: Date.now } // custom timestamp for when the booking was made
}, { timestamps: true }); // adds createdAt and updatedAt automatically

module.exports = mongoose.model('Booking', bookingSchema);
