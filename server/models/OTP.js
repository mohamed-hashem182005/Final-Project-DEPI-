/*
 * models/OTP.js
 * Mongoose model for one-time passwords. OTPs are tied to an email address and an action
 * (account_verification or event_booking). Documents expire automatically after 5 minutes
 * so old OTPs cannot be reused.
 */

const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
    email: { type: String, required: true },
    otp: { type: String, required: true },
    action: { type: String, enum: ['account_verification', 'event_booking'], required: true },
    createdAt: { type: Date, default: Date.now, expires: 300 } // OTP expires in 5 minutes
});

module.exports = mongoose.model('OTP', otpSchema);
