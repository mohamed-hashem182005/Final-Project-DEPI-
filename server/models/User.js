/*
 * models/User.js
 * Mongoose model for user accounts. Stores name, email, password, role,
 * and verification status. Timestamps are enabled to track createdAt and updatedAt.
 */

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true }, // unique index for login lookups
    password: { type: String, required: true }, // stored as a bcrypt hash
    role: { type: String, enum: ['user', 'admin'], default: 'user' }, // restricts role values
    isVerified: { type: Boolean, default: false } // tracks whether the user has verified via OTP
}, { timestamps: true }); // adds createdAt and updatedAt automatically

module.exports = mongoose.model('User', userSchema);
