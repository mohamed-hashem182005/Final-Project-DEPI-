/*
 * controllers/eventController.js
 * Handles CRUD operations for events. Public endpoints allow listing and reading
 * event details, while admin-only endpoints allow creating, updating, and deleting.
 */

const Event = require('../models/Event');

/**
 * exports.getEvents
 * Returns a list of events. Optional query parameters can filter by category
 * or search by title (case-insensitive partial match).
 *
 * @param {Object} req  - Express request with optional query { category, search }
 * @param {Object} res  - Express response
 */
exports.getEvents = async (req, res) => {
    try {
        const filters = {};
        // Add category filter if provided in the query string
        if (req.query.category) filters.category = req.query.category;
        // Add title search using a case-insensitive regex if provided
        if (req.query.search) filters.title = { $regex: req.query.search, $options: 'i' };

        // Find events matching filters and populate the creator's name and email
        const events = await Event.find(filters).populate('createdBy', 'name email');
        res.json(events);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

/**
 * exports.getEventById
 * Returns a single event by its MongoDB _id. Populates the creator's name and email.
 *
 * @param {Object} req  - Express request with params.id
 * @param {Object} res  - Express response
 */
exports.getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id).populate('createdBy', 'name email');
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

/**
 * exports.createEvent
 * Creates a new event using data from the request body. The logged-in admin is
 * set as the creator. Defaults ticketPrice and image to safe values if omitted.
 *
 * @param {Object} req  - Express request with event data in the body
 * @param {Object} res  - Express response
 */
exports.createEvent = async (req, res) => {
    try {
        const { title, description, date, location, category, totalSeats, ticketPrice, image } = req.body;
        const event = await Event.create({
            title,
            description,
            date,
            location,
            category,
            totalSeats,
            availableSeats: totalSeats, // initially all seats are available
            ticketPrice: ticketPrice || 0, // default to 0 if not provided
            image: image || '',
            createdBy: req.user.id // set the creator to the logged-in admin user
        });
        res.status(201).json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

/**
 * exports.updateEvent
 * Updates an existing event by ID using the fields provided in the request body.
 * Returns the updated document.
 *
 * @param {Object} req  - Express request with params.id and updated fields in body
 * @param {Object} res  - Express response
 */
exports.updateEvent = async (req, res) => {
    try {
        // { new: true } returns the updated event rather than the original
        const event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

/**
 * exports.deleteEvent
 * Deletes an event by its MongoDB _id and returns a success message.
 *
 * @param {Object} req  - Express request with params.id
 * @param {Object} res  - Express response
 */
exports.deleteEvent = async (req, res) => {
    try {
        const event = await Event.findByIdAndDelete(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json({ message: 'Event deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
