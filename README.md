# Event Management API

A REST API for user authentication, event management, and ticket bookings. The application is built with Node.js, Express, TypeScript, and PostgreSQL.

## Features

- Register and log in as an attendee or organizer
- Create, browse, update, and delete events
- Book tickets and view the authenticated user's bookings
- Cancel bookings
- Protect routes with JSON Web Tokens (JWT) and role-based access control

## Requirements

- Node.js and npm
- A PostgreSQL database

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```env
   PORT=3000
   DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
   JWT_SECRET=replace-with-a-long-random-secret
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

The API is available at `http://localhost:3000` when `PORT=3000`. On startup, the application creates the required database tables and indexes if they do not already exist.

To build and start the production bundle, run:

```bash
npm start
```

The `prestart` script builds the application before starting it.

## API

All routes are prefixed with `/api/v1`. Protected routes require the token returned by login:

```http
Authorization: Bearer <token>
```

### Authentication

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/signup` | Public | Register a user |
| `POST` | `/api/v1/auth/login` | Public | Log in and receive a JWT |

Signup accepts `name`, `email`, and `password`. An optional `role` can be `attendee` or `organizer`; it defaults to `attendee`.

### Events

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/events` | Public | List events |
| `GET` | `/api/v1/events/:id` | Public | Get an event |
| `POST` | `/api/v1/events` | Organizer | Create an event |
| `PATCH` | `/api/v1/events/:id` | Organizer | Update an event |
| `DELETE` | `/api/v1/events/:id` | Organizer | Delete an event |

Event creation requires `title`, `description`, `category`, `date`, `location`, `total_seats`, and `price`.

### Bookings

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/bookings` | Authenticated | Book tickets |
| `GET` | `/api/v1/bookings` | Authenticated | List the current user's bookings |
| `PATCH` | `/api/v1/bookings/:id/cancel` | Authenticated | Cancel a booking |

To book tickets, send `event_id` and `tickets_booked` in the request body.

Example:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

## Available scripts

- `npm run dev` — run the server with `tsx` watch mode
- `npm run build` — create the production bundle in `dist/`
- `npm start` — build and run the production bundle
- `npm test` — no test suite is configured yet
