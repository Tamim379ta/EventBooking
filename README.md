# Event Booking API

REST API for creating events and booking seats, built with Express 5, MongoDB and Mongoose.

## Setup

Requires Node.js 20+ and a MongoDB database (local or Atlas).

```bash
npm install
cp .env.example .env
npm start
```

Set `MONGODB_URI` in `.env` before starting.

## Endpoints

| Method | Path | Body | Responses |
| --- | --- | --- | --- |
| POST | `/api/events` | `title`, `date` (ISO), `totalSeats` (positive integer) | 201, 400 |
| GET | `/api/events` | none | 200 |
| POST | `/api/events/:id/book` | `name`, `email` | 201, 400, 404, 409 |

`409` is returned when the email has already booked the event or all seats are full.

```json
{ "title": "Tech Meetup", "date": "2027-03-15T18:00:00Z", "totalSeats": 50 }
```

```json
{ "name": "Rahim", "email": "rahim@example.com" }
```

## Design decisions

- A unique index on `(event, email)` blocks duplicate bookings, including simultaneous requests. Emails are compared case-insensitively.
- A seat is claimed with a single conditional update (`bookedSeats < totalSeats`), so the event cannot be oversold.
- If no seat is left, the new booking is removed. The two writes are not in a transaction, which keeps the project runnable on a standalone MongoDB server. A crash between them could leave a booking without a counted seat.

## Tests

Set `TEST_MONGODB_URI` in `.env` to a throwaway database (it is dropped by the tests), then run:

```bash
npm test
```
