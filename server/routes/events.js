/*
 * routes/events.js
 * Defines all HTTP routes for managing events.
 * Public routes are available for listing and viewing events.
 * Creating, updating, and deleting events require the user to be logged in
 * and to have the 'admin' role.
 */

const express = require('express');
const router = express.Router();
const { getEvents, getEventById, createEvent, updateEvent, deleteEvent } = require('../controllers/eventController');
const { protect, admin } = require('../middleware/auth');

// GET /api/events - List all events (with optional filters)
router.get('/', getEvents);

// GET /api/events/:id - Get details of a single event
router.get('/:id', getEventById);

// POST /api/events - Create a new event (admin only)
router.post('/', protect, admin, createEvent);

// PUT /api/events/:id - Update an existing event (admin only)
router.put('/:id', protect, admin, updateEvent);

// DELETE /api/events/:id - Delete an event (admin only)
router.delete('/:id', protect, admin, deleteEvent);

module.exports = router;
