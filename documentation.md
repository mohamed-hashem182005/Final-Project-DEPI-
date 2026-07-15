# Eventora Documentation

## Overview

Eventora is a full-stack MERN event booking platform. It allows users to browse events, request bookings, and receive confirmation emails. Admins can create and manage events, confirm or reject booking requests, and track revenue from the admin dashboard.

The platform uses a manual booking approval flow: every booking request goes into a **Pending** queue until an admin confirms it. Paid and free events are both supported. Seat availability is updated only when an admin confirms a booking.

---

## Tech Stack

- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** MongoDB (Mongoose)
- **Authentication:** JWT + bcrypt
- **Emails:** Nodemailer via Mailtrap SMTP
- **Testing:** Postman collection included (`Eventora_Postman_Collection.json`)

---

## What the Project Does

1. **Event Discovery:** Users can browse published events, filter by category, and search by title.
2. **User Registration & Login:** New users register with email and password. A mandatory email OTP is sent to activate the account.
3. **Booking Request:** Users request a booking by requesting an OTP, then submitting the booking with the OTP. The booking starts as **Pending**.
4. **Admin Approval:** Admins review pending bookings, confirm them, and mark them as paid or not paid. When a booking is confirmed, one seat is deducted from the event.
5. **Email Notifications:** Users receive a confirmation email when their booking is confirmed.
6. **Admin Dashboard:** Admins can view analytics such as pending requests, total revenue, and confirmed paid clients.

---

## User Guide

### 1. Register an Account

- Go to the registration page.
- Enter your name, email, and password.
- Submit the form. The system will create your account and send an OTP to your email.
- Check the Mailtrap inbox or the server console to see the OTP (it is also printed in the logs).
- Enter the OTP on the verification page to activate your account.

> Note: After registration, your account status is `isVerified: false`. You cannot log in until you verify the OTP.

### 2. Log In

- Enter your email and password.
- If your account is already verified, you will be logged in and receive a token.
- If your account is not verified yet, a new OTP will be sent and you will be asked to verify.

### 3. Browse Events

- The home page lists all published events.
- Use the search bar or category filters to find events.
- Click an event to view its details, including date, location, price, and available seats.

### 4. Book an Event

- Open an event and click **Book Now** (or similar action).
- The system sends a booking OTP to your email.
- Check the OTP in the Mailtrap inbox or server console.
- Enter the OTP and submit the booking request.
- Your booking will be created with status **Pending**.
- Wait for an admin to confirm it.

### 5. Manage My Bookings

- Go to **My Bookings** to see your booking history.
- You can cancel a booking that is still pending or confirmed.
- Canceling a confirmed booking restores one seat to the event.

### 6. Receive Confirmation Email

- When an admin confirms your booking, you will receive a confirmation email via Mailtrap.

---

## Admin Guide

### How to Become an Admin

The registration endpoint always creates a `user` role to prevent privilege escalation. To create an admin:

- Run the seed script: `cd server && npm run seed`
- The seed creates a default admin: `admin@eventora.com` / `password123`
- Or manually update a user's `role` field to `admin` directly in the MongoDB database.

### Admin Dashboard

After logging in as an admin, you can access the admin dashboard. It shows:

- Total pending booking requests
- Total revenue from confirmed paid bookings
- Total confirmed paid clients
- Events you created
- All bookings in the system

### Create an Event

- Go to the admin dashboard and click **Create Event**.
- Fill in the event details:
  - Title
  - Description
  - Date
  - Location
  - Category
  - Total Seats
  - Ticket Price (set to `0` for free events)
  - Image URL (optional)
- Click Save. The event will appear on the home page.

### Edit or Delete an Event

- From the admin dashboard, find the event you want to manage.
- Click **Edit** to update details.
- Click **Delete** to remove the event. Deleting an event does not delete its bookings automatically, so be careful.

### Confirm a Booking

- Go to the admin dashboard or bookings list.
- Find a booking with status **Pending**.
- Click **Confirm**.
- Optionally set the payment status to `paid` or `not_paid`.
- When confirmed:
  - The booking status changes to `confirmed`.
  - One seat is deducted from the event's available seats.
  - A confirmation email is sent to the user.

### Reject or Cancel a Booking

- Admins can cancel any booking.
- If a confirmed booking is canceled, the seat is restored to the event.
- Users can only cancel their own bookings.

---

## API Endpoints Summary

Base URL: `http://localhost:5000/api`

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register a new user | No |
| POST | `/api/auth/login` | Log in | No |
| POST | `/api/auth/verify-otp` | Verify account OTP | No |

### Events

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/events` | List all events | No |
| GET | `/api/events/:id` | Get event details | No |
| POST | `/api/events` | Create event | Admin |
| PUT | `/api/events/:id` | Update event | Admin |
| DELETE | `/api/events/:id` | Delete event | Admin |

Query parameters for `GET /api/events`:
- `category` - filter by category
- `search` - search by title (case-insensitive)

### Bookings

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/bookings/send-otp` | Send booking OTP | User |
| POST | `/api/bookings` | Request a booking | User |
| GET | `/api/bookings/my` | List my bookings | User/Admin |
| PUT | `/api/bookings/:id/confirm` | Confirm booking | Admin |
| DELETE | `/api/bookings/:id` | Cancel booking | User/Admin |

---

## Setup & Installation

### 1. Clone and Install

```bash
npm install
npm run install:all
```

Or install separately:

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Configure Environment Variables

Open `server/.env` and set your credentials:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=supersecretjwtkey_eventora
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your_mailtrap_smtp_user
SMTP_PASS=your_mailtrap_smtp_password
EMAIL_FROM="your-sender@example.com"
PORT=5000
```

### 3. Seed the Database (Optional)

```bash
cd server
npm run seed
```

This creates sample users and events, including the default admin:

- Email: `admin@eventora.com`
- Password: `password123`

### 4. Run the Application

From the root folder:

```bash
npm run dev
```

This starts both the backend (`http://localhost:5000`) and the frontend (usually `http://localhost:5173`).

---

## Authentication Flow

1. Register with name, email, and password.
2. Server generates a 6-digit OTP and saves it to the `OTP` collection.
3. Server sends the OTP via email using Nodemailer + Mailtrap SMTP.
4. User submits the OTP to `/api/auth/verify-otp`.
5. Server marks the account as `isVerified: true`.
6. User can now log in and receives a JWT token.

The same OTP flow applies to booking requests.

---

## Important Notes

- **Manual payments:** The project does not integrate Stripe or any payment gateway. Admins manually mark bookings as paid or not paid.
- **OTP delivery:** Emails are sent through Mailtrap SMTP in development. The OTP is also printed in the server console for easy testing.
- **Seat logic:** `availableSeats` is only reduced when an admin confirms a booking. It is restored if a confirmed booking is canceled.
- **Admin creation:** Only the seed script or direct database manipulation can create an admin. The public registration endpoint cannot create admins.
- **Security:** The JWT token is returned on login and must be sent in the `Authorization: Bearer <token>` header for protected routes.

---

## Project Structure

```
Eventora-MERN/
├── client/              # React frontend
├── server/              # Express backend
│   ├── controllers/     # Route logic (auth, events, bookings)
│   ├── models/          # Mongoose schemas (User, Event, Booking, OTP)
│   ├── routes/          # API route definitions
│   ├── middleware/      # Auth and logger middleware
│   ├── utils/           # Email and DB helpers
│   ├── .env             # Environment variables
│   ├── .env.example     # Environment variable template
│   ├── seed.js          # Sample data seeder
│   └── server.js        # Entry point
├── README.md
├── SETUP_GUIDE.md
└── Eventora_Postman_Collection.json
```

---

## Testing with Postman

Import the included `Eventora_Postman_Collection.json` file into Postman. It contains pre-configured requests for:

- Registering and verifying users
- Logging in
- Creating events (admin)
- Sending booking OTPs
- Requesting bookings
- Confirming and canceling bookings (admin)

Run the requests in order to test the full user-to-admin pipeline.

---

## Troubleshooting

- **MongoDB connection error:** Check that `MONGO_URI` is correct and your IP is whitelisted in MongoDB Atlas.
- **Emails not received:** Verify the Mailtrap SMTP credentials in `server/.env`. Also check the OTP in the server console.
- **Cannot access admin routes:** Make sure your user's `role` is set to `admin` in the database.
- **CORS errors:** Make sure the backend is running and the frontend URL is allowed by the CORS middleware.

---

## Summary

Eventora is a complete event booking system with role-based access, OTP verification, manual booking approval, and email notifications. Users browse events and request bookings, while admins manage events and approve bookings through the dashboard.
