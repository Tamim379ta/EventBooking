require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./app");
const Booking = require("./Booking");

const { MONGODB_URI, PORT = 5000 } = process.env;

async function start() {
  if (!MONGODB_URI) throw new Error("MONGODB_URI is not set");
  await mongoose.connect(MONGODB_URI);
  await Booking.init();
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

start().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
