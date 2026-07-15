/*
 * server.js
 * Entry point for the Eventora backend API.
 * Sets up the Express app, middleware (CORS, JSON parsing), API routes,
 * and connects to the MongoDB database via Mongoose.
 */

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables from the .env file into process.env
dotenv.config();

// Import route handlers for authentication, events, and bookings
const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const bookingRoutes = require('./routes/bookings');

// Import the HTTP request logger middleware
const logger = require('./middleware/logger');

// Import the index-fix utility to clean up stale MongoDB indexes on startup
const fixIndexes = require('./utils/fixIndexes');

const app = express();

// Middleware
// Log every incoming request so developers can see what the server is doing
app.use(logger);

// Configure CORS. In production, allow only the deployed frontend origin.
// During development we also accept the local Vite dev server.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        // Allow same-origin / curl / no-origin requests
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true
}));

// Parse incoming JSON request bodies and make them available on req.body
app.use(express.json());

// Health check route. Render and other PaaS providers ping this to verify
// that the service is alive. Also useful for uptime monitors.
app.get('/', (req, res) => res.status(200).send('Eventora API is running'));
app.get('/health', (req, res) => res.status(200).json({ status: 'ok', uptime: process.uptime() }));

// Routes
// Mount each route handler under the /api prefix
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

// Start the HTTP server immediately so the container keeps running.
// Render health checks and basic routes will work even if MongoDB is unavailable.
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});

// Database Connection
// Connect to MongoDB, fix any stale indexes, then start the database-dependent logic.
// If MONGO_URI is missing, log a clear warning and continue serving health checks.
const mongoURI = process.env.MONGO_URI;
if (!mongoURI) {
    console.warn('WARNING: MONGO_URI is not set. Server is running but database operations will fail. Set MONGO_URI in your environment variables.');
} else {
    mongoose.connect(mongoURI)
        .then(async (connection) => {
            console.log('MongoDB Connected');
            // Remove leftover indexes from older schema versions (e.g., username_1)
            await fixIndexes(connection.connection);
        })
        .catch(err => console.error('MongoDB Connection Error:', err));
}

module.exports = app;
