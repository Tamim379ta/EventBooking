const express = require("express");
const mongoose = require("mongoose");
const Event = require("./Event");
const Booking = require("./Booking");

const app = express();
app.use(express.json());

const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isEmail = (value) => isText(value) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const isDate = (value) => {
  if (typeof value !== "string") return false;
  const match = value.match(/^(\d{4}-\d{2}-\d{2})(T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)?)?$/);
  if (!match) return false;
  const day = new Date(match[1]);
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(match[1]);
};

app.post("/api/events", async (req, res) => {
  const { title, date, totalSeats } = req.body ?? {};
  const errors = [];

  if (!isText(title)) errors.push("title is required and must be a non-empty string");
  if (!isDate(date)) errors.push("date is required in ISO format, e.g. 2027-03-15 or 2027-03-15T18:00:00Z");
  if (!Number.isSafeInteger(totalSeats) || totalSeats < 1) errors.push("totalSeats is required and must be a positive integer");

  if (errors.length) return res.status(400).json({ errors });

  const event = await Event.create({ title, date, totalSeats });
  res.status(201).json(event);
});

app.get("/api/events", async (req, res) => {
  const events = await Event.find().sort({ date: 1 });
  res.json(events);
});

app.post("/api/events/:id/book", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id) || !(await Event.exists({ _id: id }))) {
    return res.status(404).json({ error: "Event not found" });
  }

  const { name, email } = req.body ?? {};
  const errors = [];

  if (!isText(name)) errors.push("name is required and must be a non-empty string");
  if (!isEmail(email)) errors.push("a valid email is required");

  if (errors.length) return res.status(400).json({ errors });

  let booking;
  try {
    booking = await Booking.create({ event: id, name, email });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "This email has already booked this event" });
    }
    throw error;
  }

  const seat = await Event.findOneAndUpdate(
    { _id: id, $expr: { $lt: ["$bookedSeats", "$totalSeats"] } },
    { $inc: { bookedSeats: 1 } }
  );

  if (!seat) {
    await booking.deleteOne();
    return res.status(409).json({ error: "All seats are booked" });
  }

  res.status(201).json(booking);
});

app.use((req, res) => res.status(404).json({ error: "Route not found" }));

app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  console.error(error);
  res.status(error.status || 500).json({ error: error.status ? error.message : "Internal server error" });
});

module.exports = app;
