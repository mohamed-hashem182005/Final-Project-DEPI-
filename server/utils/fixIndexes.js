/*
 * utils/fixIndexes.js
 * One-time startup helper that removes stale/leftover MongoDB indexes
 * from earlier versions of the schema. Currently drops the old `username_1`
 * unique index on the users collection, which conflicts with the current
 * User schema that does not include a username field.
 */

/**
 * fixIndexes
 * Connects to the current MongoDB database and drops any known stale indexes.
 *
 * @param {object} mongooseConnection - An active Mongoose connection object.
 */
const fixIndexes = async (mongooseConnection) => {
    try {
        // Get the native MongoDB database instance from the Mongoose connection
        const db = mongooseConnection.db;

        // Fetch all existing indexes on the users collection
        const indexes = await db.collection('users').indexes();

        // Check if the old username_1 unique index still exists
        const hasStaleIndex = indexes.some(index => index.name === 'username_1');

        if (hasStaleIndex) {
            // Drop the stale index so new registrations will succeed
            await db.collection('users').dropIndex('username_1');
            console.log('✅ Dropped stale username_1 index from users collection');
        } else {
            console.log('ℹ️  No stale username_1 index found, nothing to fix');
        }
    } catch (error) {
        // Log the error but don't crash the server; indexes may not be critical
        console.error('⚠️  Error fixing indexes:', error.message);
    }
};

module.exports = fixIndexes;
