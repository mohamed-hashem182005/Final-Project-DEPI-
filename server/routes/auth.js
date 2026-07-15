/*
 * routes/auth.js
 * Defines all HTTP routes related to user authentication.
 * Maps incoming POST requests to the corresponding controller functions
 * in controllers/authController.js.
 */

const express = require('express');
const router = express.Router();
const { register, login, verifyOTP } = require('../controllers/authController');

// POST /api/auth/register - Register a new user and send an OTP
router.post('/register', register);

// POST /api/auth/login - Log in an existing user
router.post('/login', login);

// POST /api/auth/verify-otp - Verify the OTP for account activation
router.post('/verify-otp', verifyOTP);

module.exports = router;
