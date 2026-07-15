/*
 * utils/email.js
 * Utility module for sending transactional emails via the Brevo HTTP API.
 * Uses HTTPS (port 443) so it works on platforms like Render that block
 * outbound SMTP ports (587 / 465 / 25).
 *
 * Exports two helpers: sendBookingEmail and sendOTPEmail.
 */

const dotenv = require('dotenv');

// Load environment variables so Brevo credentials are available
dotenv.config();

// Brevo transactional email endpoint
const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

// Build the sender identity used in every outgoing email.
// EMAIL_FROM can be either "email@example.com" or "Display Name <email@example.com>".
const parseSender = () => {
    const raw = (process.env.EMAIL_FROM || 'noreply@example.com').trim();
    const match = raw.match(/^(.*?)\s*<([^>]+)>$/);
    if (match) {
        return { name: match[1].replace(/^"|"$/g, '').trim(), email: match[2].trim() };
    }
    return { email: raw.replace(/^"|"$/g, '') };
};

/**
 * sendEmail
 * Low-level helper that calls the Brevo transactional email API.
 *
 * @param {Object} payload - { to, subject, html }
 */
const sendEmail = async ({ to, subject, html }) => {
    const apiKey = process.env.BREVO_API_KEY;
    if (!apiKey) {
        console.error('BREVO_API_KEY is not set. Email not sent.');
        return;
    }

    const sender = parseSender();

    // Use the global fetch available in Node 18+.
    const response = await fetch(BREVO_API_URL, {
        method: 'POST',
        headers: {
            'accept': 'application/json',
            'api-key': apiKey,
            'content-type': 'application/json'
        },
        body: JSON.stringify({
            sender,
            to: [{ email: to }],
            subject,
            htmlContent: html
        })
    });

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`Brevo API error ${response.status}: ${text}`);
    }
};

/**
 * sendBookingEmail
 * Sends a confirmation email when an admin confirms a user's booking.
 *
 * @param {string} userEmail - Recipient email address
 * @param {string} userName  - Recipient name for greeting
 * @param {string} eventTitle - Title of the confirmed event
 */
const sendBookingEmail = async (userEmail, userName, eventTitle) => {
    try {
        await sendEmail({
            to: userEmail,
            subject: `Booking Confirmed: ${eventTitle}`,
            html: `
                <h2>Hi ${userName}!</h2>
                <p>Your booking for the event <strong>${eventTitle}</strong> is successfully confirmed.</p>
                <p>Thank you for choosing Eventora.</p>
            `
        });
        console.log('Email sent successfully to', userEmail);
    } catch (error) {
        console.error('Error sending email:', error.message);
    }
};

/**
 * sendOTPEmail
 * Sends an email containing a one-time password for either account verification
 * or event booking verification.
 *
 * @param {string} userEmail - Recipient email address
 * @param {string} otp       - The 6-digit OTP code
 * @param {string} type      - 'account_verification' or 'event_booking'
 */
const sendOTPEmail = async (userEmail, otp, type) => {
    try {
        const title = type === 'account_verification' ? 'Verify your Eventora Account' : 'Eventora Booking Verification';
        const msg = type === 'account_verification'
            ? 'Please use the following OTP to verify your new Eventora account.'
            : 'Please use the following OTP to verify and confirm your event booking.';

        await sendEmail({
            to: userEmail,
            subject: title,
            html: `
                <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px;">
                    <h2 style="color: #111;">${title}</h2>
                    <p style="color: #555; font-size: 16px;">${msg}</p>
                    <div style="margin: 20px auto; padding: 15px; font-size: 24px; font-weight: bold; background: #f4f4f4; width: max-content; letter-spacing: 5px;">
                        ${otp}
                    </div>
                    <p style="color: #999; font-size: 12px;">This code expires in 5 minutes. If you didn't request this, please ignore this email.</p>
                </div>
            `
        });
        console.log(`OTP sent to ${userEmail} for ${type}`);
    } catch (error) {
        console.error('Error sending OTP email:', error.message);
    }
};

module.exports = { sendBookingEmail, sendOTPEmail };
