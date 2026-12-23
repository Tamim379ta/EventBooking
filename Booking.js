const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
  },
  { timestamps: true, versionKey: false }
);

bookingSchema.index({ event: 1, email: 1 }, { unique: true });

module.exports = mongoose.model("Booking", bookingSchema);
