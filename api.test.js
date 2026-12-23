require("dotenv").config();
const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const app = require("./app");
const Booking = require("./Booking");

const uri = process.env.TEST_MONGODB_URI;
let server;
let base;

const post = (path, body) =>
  fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const createEvent = async (totalSeats) => {
  const res = await post("/api/events", { title: "Meetup", date: "2027-03-15", totalSeats });
  return (await res.json())._id;
};

before(async () => {
  if (!uri) return;
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
  await Booking.init();
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  if (!uri) return;
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("validates event input", { skip: !uri }, async () => {
  const res = await post("/api/events", { title: "", date: "2027-02-30", totalSeats: 0 });
  assert.strictEqual(res.status, 400);
  assert.strictEqual((await res.json()).errors.length, 3);
});

test("returns 404 for a missing event", { skip: !uri }, async () => {
  for (const id of ["abc", "000000000000000000000000"]) {
    const res = await post(`/api/events/${id}/book`, { name: "A", email: "a@x.com" });
    assert.strictEqual(res.status, 404);
  }
});

test("rejects a duplicate email and a full event", { skip: !uri }, async () => {
  const path = `/api/events/${await createEvent(1)}/book`;
  assert.strictEqual((await post(path, { name: "A", email: "a@x.com" })).status, 201);
  assert.strictEqual((await post(path, { name: "A", email: "A@X.com" })).status, 409);
  assert.strictEqual((await post(path, { name: "B", email: "b@x.com" })).status, 409);
});

test("never oversells under concurrent requests", { skip: !uri }, async () => {
  const id = await createEvent(5);
  const results = await Promise.all(
    Array.from({ length: 30 }, (_, i) => post(`/api/events/${id}/book`, { name: "U", email: `u${i}@x.com` }))
  );
  assert.strictEqual(results.filter((r) => r.status === 201).length, 5);
  assert.strictEqual(await Booking.countDocuments({ event: id }), 5);
});
