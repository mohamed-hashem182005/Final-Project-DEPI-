/*
 * middleware/logger.js
 * Simple HTTP request/response logger for the Eventora backend.
 * Logs the HTTP method, URL, status code, response time, and client IP
 * so developers can see every request the server handles in real time.
 */

/**
 * Logger middleware.
 * Attaches a listener to the response's "finish" event so it can record
 * the final status code and how long the request took to process.
 *
 * @param {object} req - Express request object.
 * @param {object} res - Express response object.
 * @param {function} next - Express next middleware function.
 */
const logger = (req, res, next) => {
    // Capture the current timestamp when the request first reaches the server.
    const start = Date.now();

    // Try to identify the original client IP through proxies (falls back to req.ip or 'unknown').
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || 'unknown';

    // Wait until the response has finished being sent back to the client.
    res.on('finish', () => {
        // Calculate how long the entire request/response cycle took.
        const duration = Date.now() - start;

        // Build a human-readable log line.
        const logMessage = `${new Date().toISOString()} | ${clientIp} | ${req.method} ${req.originalUrl} | Status: ${res.statusCode} | ${duration}ms`;

        // Print the log line to the console.
        console.log(logMessage);
    });

    // Pass control to the next middleware or route handler.
    next();
};

// Export the logger so server.js can mount it application-wide.
module.exports = logger;
