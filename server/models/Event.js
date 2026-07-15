/*
 * models/Event.js
 * Mongoose model for events. Stores event details, seating capacity, pricing,
 * and a reference to the admin user who created the event. Timestamps are enabled.
 */

const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    date: { type: Date, required: true },
    location: { type: String, required: true },
    category: { type: String, required: true },
    totalSeats: { type: Number, required: true },
    availableSeats: { type: Number, required: true }, // decrements when bookings are confirmed
    image: { type: String }, // URL to an event image
    ticketPrice: { type: Number, required: true, default: 0 }, // 0 means the event is free
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } // reference to the admin creator
}, { timestamps: true }); // adds createdAt and updatedAt automatically

module.exports = mongoose.model('Event', eventSchema);
