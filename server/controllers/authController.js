/*
 * controllers/authController.js
 * Handles user authentication logic: registration, login, and OTP verification.
 * Uses bcrypt for password hashing, jsonwebtoken for generating session tokens,
 * and the OTP/email utilities for account verification.
 */

const User = require('../models/User');
const OTP = require('../models/OTP');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sendOTPEmail } = require('../utils/email');

// Generates a random 6-digit OTP as a string (e.g., "123456")
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

/**
 * generateToken
 * Creates a signed JWT containing the user ID and role, valid for 30 days.
 *
 * @param {string} id  - User's MongoDB _id
 * @param {string} role - User's role ('user' or 'admin')
 * @returns {string}     Signed JWT string
 */
const generateToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

/**
 * exports.register
 * Registers a new user. Checks for existing email, hashes the password,
 * creates an unverified user record, generates an OTP, and emails it.
 *
 * @param {Object} req  - Express request with body { name, email, password, role }
 * @param {Object} res  - Express response
 */
exports.register = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        // Check if a user already exists with the given email
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ message: 'User already exists' });

        // Generate a salt and hash the password before storing it
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create the user. Role is forced to 'user' to prevent privilege escalation from the frontend
        user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: 'user', // Hardcoded to prevent frontend passing role
            isVerified: false
        });

        // Create a one-time password for account verification and send it via email
        const otp = generateOTP();
        console.log(`[REGISTER OTP] ${email} -> ${otp}`);
        await OTP.create({ email, otp, action: 'account_verification' });
        await sendOTPEmail(email, otp, 'account_verification');

        res.status(201).json({
            message: 'OTP sent to email. Please verify.',
            email: user.email
        });
    } catch (error) {
        // Log the full error server-side so the developer can see what went wrong
        console.error('Register error:', error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

/**
 * exports.login
 * Authenticates a user by email and password. If the account is not verified,
 * sends a new OTP and returns a 403 with a flag telling the client to verify.
 *
 * @param {Object} req  - Express request with body { email, password }
 * @param {Object} res  - Express response
 */
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: 'Invalid credentials' });

        // Compare submitted password with the stored hashed password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        // Non-admin users must be verified before they can log in
        if (!user.isVerified && user.role !== 'admin') {
            const otp = generateOTP();
            console.log(`[LOGIN OTP] ${user.email} -> ${otp}`);
            // Remove any previous account verification OTP for this email
            await OTP.findOneAndDelete({ email: user.email, action: 'account_verification' });
            await OTP.create({ email: user.email, otp, action: 'account_verification' });
            await sendOTPEmail(user.email, otp, 'account_verification');
            return res.status(403).json({ message: 'Account not verified', needsVerification: true, email: user.email });
        }

        // Return the user profile and a signed JWT token
        res.json({
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user.id, user.role)
        });
    } catch (error) {
        // Log the full error server-side so the developer can see what went wrong
        console.error('VerifyOTP error:', error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

/**
 * exports.verifyOTP
 * Verifies the account-verification OTP submitted by the user.
 * If valid, marks the user's account as verified and returns a token.
 *
 * @param {Object} req  - Express request with body { email, otp }
 * @param {Object} res  - Express response
 */
exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const validOTP = await OTP.findOne({ email, otp, action: 'account_verification' });

        if (!validOTP) {
            return res.status(400).json({ message: 'Invalid or expired OTP' });
        }

        // Mark the user as verified and return the updated document
        const user = await User.findOneAndUpdate({ email }, { isVerified: true }, { new: true });
        await OTP.deleteOne({ _id: validOTP._id }); // Delete OTP after usage

        res.json({
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user.id, user.role)
        });
    } catch (error) {
        // Log the full error server-side so the developer can see what went wrong
        console.error('Register error:', error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

