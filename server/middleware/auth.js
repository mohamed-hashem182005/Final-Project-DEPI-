/*
 * middleware/auth.js
 * Authentication middleware for protecting routes and restricting access to admins.
 * Provides two functions:
 *   - protect: validates a JWT from the Authorization header and attaches the user to req.user
 *   - admin: ensures the currently authenticated user has the 'admin' role
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * protect middleware
 * Verifies the Bearer token in the request header, decodes the JWT payload,
 * fetches the matching user from the database (excluding the password field),
 * and attaches it to req.user before calling next().
 *
 * @param {Object} req  - Express request object
 * @param {Object} res  - Express response object
 * @param {Function} next - Express next middleware function
 */
const protect = async (req, res, next) => {
    let token = req.headers.authorization;
    // Check if the Authorization header exists and starts with "Bearer"
    if (token && token.startsWith('Bearer')) {
        try {
            // Extract the token string after "Bearer "
            token = token.split(' ')[1];
            // Verify the token using the secret key and decode its payload
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            // Find the user by decoded id and exclude the password field for security
            req.user = await User.findById(decoded.id).select('-password');
            if (!req.user) {
                return res.status(401).json({ message: 'Not authorized, user not found' });
            }
            next();
        } catch (error) {
            res.status(401).json({ message: 'Not authorized, token failed' });
        }
    } else {
        res.status(401).json({ message: 'Not authorized, no token' });
    }
};

/**
 * admin middleware
 * Must be used after protect. Checks if req.user exists and has the role 'admin'.
 *
 * @param {Object} req  - Express request object
 * @param {Object} res  - Express response object
 * @param {Function} next - Express next middleware function
 */
const admin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ message: 'Not authorized as an admin' });
    }
};

module.exports = { protect, admin };
