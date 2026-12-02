
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/app.ts
var import_express4 = __toESM(require("express"), 1);

// src/db/index.ts
var import_pg = require("pg");

// src/config/index.ts
var import_dotenv = __toESM(require("dotenv"), 1);
var import_path = __toESM(require("path"), 1);
import_dotenv.default.config({
  path: import_path.default.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET
};
var config_default = config;

// src/db/index.ts
var pool = new import_pg.Pool({
  connectionString: config_default.connection_string
});
var initDB = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR (255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(50) DEFAULT 'attendee' CHECK(role IN('attendee', 'organizer'))   ,
            created_at TIMESTAMP DEFAULT NOW(),

            updated_at TIMESTAMP DEFAULT NOW()
            )
            
            `);
    await pool.query(
      `
      CREATE TABLE IF NOT EXISTS events(
       id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        date TIMESTAMP NOT NULL,
        location VARCHAR NOT NULL,
        total_seats INT NOT NULL CHECK (total_seats > 0),
       
        available_seats INT NOT NULL
          CHECK (
            available_seats >= 0
            AND available_seats <= total_seats
          ),
          
        price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
        organizer_id INT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  

        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
    )
      
      `
    );
    await pool.query(
      `
      CREATE TABLE IF NOT EXISTS bookings(
        id SERIAL PRIMARY KEY,
        event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        attendee_id INTEGER NOT NULL REFERENCES users(id),
        tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
        total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
        status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('confirmed', 'cancelled')),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      
      )
      
      `
    );
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings(event_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_bookings_attendee ON bookings(attendee_id)`);
    console.log("Database Connected");
  } catch (error) {
    console.log(error);
  }
};

// src/module/event/event.route.ts
var import_express = require("express");

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
    Error.captureStackTrace(this, this.constructor);
  }
};
var AppError_default = AppError;

// src/module/event/event.service.ts
var createEventIntoDB = async (payload, organizerId) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  if (!title || !description || !category || !date || !location || total_seats == null || price == null) {
    throw new Error("All required fields must be provided");
  }
  if (total_seats <= 0) {
    throw new Error("Total seats must be a positive integer");
  }
  if (price < 0) {
    throw new Error("Price cannot be negative");
  }
  const result = await pool.query(
    `
        INSERT INTO events (title,description,category,date,location,total_seats,available_seats,price,organizer_id) VALUES ($1,$2,$3,$4,$5,$6,$6,$7,$8) RETURNING *
        `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId
    ]
  );
  return result;
};
var getAllEventsFromDB = async () => {
  const result = await pool.query(
    `
      SELECT * FROM events
      ORDER BY created_at DESC
      `
  );
  return result;
};
var getSingleEventFromDB = async (id) => {
  const result = await pool.query(
    `
SELECT
      events.id,
      events.title,
      events.description,
      events.category,
      events.date,
      events.location,
      events.total_seats,
      events.available_seats,
      events.price,
      events.organizer_id,

      json_build_object(
        'id', users.id,
        'name', users.name,
        'email', users.email
      ) AS organizer,

      events.created_at,
      events.updated_at

    FROM events
    JOIN users ON events.organizer_id = users.id
    WHERE events.id = $1
      `,
    [id]
  );
  return result;
};
var updateEventFromDB = async (payload, id) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  } = payload;
  const found = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [id]
  );
  if (found.rowCount === 0) {
    throw new AppError_default(404, "Event not found");
  }
  let availableSeats = null;
  if (total_seats !== void 0) {
    const soldResult = await pool.query(
      `
      SELECT COALESCE(SUM(tickets_booked), 0) AS sold
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
      `,
      [id]
    );
    const sold = Number(soldResult.rows[0].sold);
    if (total_seats < sold) {
      throw new AppError_default(
        400,
        "Total seats cannot be less than tickets already sold"
      );
    }
    availableSeats = total_seats - sold;
  }
  const result = await pool.query(
    `
    UPDATE events
    SET
      title = COALESCE($1, title),
      description = COALESCE($2, description),
      category = COALESCE($3, category),
      date = COALESCE($4, date),
      location = COALESCE($5, location),
      total_seats = COALESCE($6, total_seats),
      price = COALESCE($7, price),
      available_seats = COALESCE($8, available_seats),
      updated_at = NOW()
    WHERE id = $9
    RETURNING *
    `,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      price ?? null,
      availableSeats,
      id
    ]
  );
  return result;
};
var deleteEventFromDB = async (id, userId) => {
  const found = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [id]
  );
  if (found.rowCount === 0) {
    throw new AppError_default(404, "Event not found");
  }
  if (Number(found.rows[0].organizer_id) !== userId) {
    throw new AppError_default(403, "You are not the owner of this event");
  }
  const booking = await pool.query(
    `
    SELECT id FROM bookings
    WHERE event_id = $1 AND status = 'confirmed'
    `,
    [id]
  );
  if (booking.rowCount > 0) {
    throw new AppError_default(
      400,
      "Cannot delete event with confirmed bookings"
    );
  }
  const result = await pool.query(
    `DELETE FROM events WHERE id = $1 RETURNING *`,
    [id]
  );
  return result;
};
var eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventFromDB,
  deleteEventFromDB
};

// src/utils/sendResponse.ts
var sendResponse = (res, data) => {
  res.status(data.statusCode).json({
    success: data.success,
    message: data.message,
    data: data.data,
    error: data.error
  });
};
var sendResponse_default = sendResponse;

// src/module/event/event.controller.ts
var createEvent = async (req, res) => {
  try {
    const { title, description, category, date, location, total_seats, price } = req.body;
    if (!title || !description || !category || !date || !location || total_seats === void 0 || price === void 0) {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "All required fields must be provided:[title,description,category,date,location,total_seats,price"
      });
    }
    if (Number(total_seats) <= 0 || Number(price) < 0) {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "Invalid total seats or price"
      });
    }
    const result = await eventService.createEventIntoDB(
      req.body,
      req.user?.rows[0].id
    );
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var getAllEvents = async (req, res) => {
  try {
    const result = await eventService.getAllEventsFromDB();
    return sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Events retrieved successfully",
      data: result.rows
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var getSingleEvent = async (req, res) => {
  try {
    const { id } = req.params;
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }
    const result = await eventService.getSingleEventFromDB(id);
    if (result.rows.length === 0) {
      return sendResponse_default(res, {
        statusCode: 404,
        success: false,
        message: "Event not found"
      });
    }
    return sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Event retrieved successfully",
      data: result.rows
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await eventService.updateEventFromDB(req.body, id);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Event update successfully",
      data: result.rows
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "Invalid event id"
      });
    }
    const result = await eventService.deleteEventFromDB(
      id,
      req.user?.rows[0].id
    );
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Event deleted successfully",
      data: result.rows[0]
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/middleware/auth.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var auth = (...roles) => {
  return async (req, res, next) => {
    const token = req.headers.authorization;
    if (!token) {
      res.status(401).json({
        success: false,
        message: "missing or invalid token"
      });
    }
    const decode = import_jsonwebtoken.default.verify(token, config_default.jwt_secret);
    const user = await pool.query(
      `
        SELECT * FROM users WHERE email=$1

        `,
      [decode.email]
    );
    delete user.rows[0].password;
    if (user.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    if (roles.length && !roles.includes(user.rows[0].role)) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized access"
      });
    }
    req.user = user;
    next();
  };
};
var auth_default = auth;

// src/module/event/event.route.ts
var router = (0, import_express.Router)();
router.post("/", auth_default("organizer"), eventController.createEvent);
router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getSingleEvent);
router.patch("/:id", auth_default("organizer"), eventController.updateEvent);
router.delete("/:id", auth_default("organizer"), eventController.deleteEvent);
var eventRouter = router;

// src/module/booking/booking.route.ts
var import_express2 = require("express");

// src/module/booking/booking.service.ts
var bookingEventIntoDB = async (payload, userId) => {
  const { event_id, tickets_booked } = payload;
  const found = await pool.query(
    `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
    [event_id]
  );
  if (found.rowCount === 0) throw new AppError_default(404, "Event not found");
  const event = found.rows[0];
  if (event.organizer_id === userId)
    throw new AppError_default(403, "Organizers cannot book their own events");
  if (new Date(event.date).getTime() <= Date.now())
    throw new AppError_default(400, "This event has already passed");
  if (event.available_seats < tickets_booked)
    throw new AppError_default(400, "Insufficient available seats for this event");
  await pool.query(
    `UPDATE events
          SET available_seats = available_seats - $1, updated_at = NOW()
        WHERE id = $2`,
    [tickets_booked, event_id]
  );
  const result = await pool.query(
    `
      INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $3::int * $4::numeric, 'confirmed')
       RETURNING *
        `,
    [event_id, userId, tickets_booked, event.price]
  );
  return result.rows[0];
};
var getUserBookingFromDB = async (userId) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title, e.date, e.location
       FROM bookings b
       JOIN events e ON e.id = b.event_id
      WHERE b.attendee_id = $1
      ORDER BY b.created_at DESC, b.id DESC`,
    [userId]
  );
  return result.rows.map((r) => ({
    id: r.id,
    event: {
      id: r.event_id,
      title: r.title,
      date: r.date,
      location: r.location
    },
    tickets_booked: r.tickets_booked,
    total_price: r.total_price,
    status: r.status,
    created_at: r.created_at
  }));
};
var cancelBookingFromDB = async (bookingId, userId) => {
  const found = await pool.query(
    `
      SELECT
        b.*,
        e.date AS event_date
      FROM bookings b
      JOIN events e ON b.event_id = e.id
      WHERE b.id = $1
      FOR UPDATE OF b, e
      `,
    [bookingId]
  );
  if (found.rowCount === 0) throw new AppError_default(404, "Booking not found");
  const booking = found.rows[0];
  if (booking.attendee_id !== userId)
    throw new AppError_default(403, "You can only cancel your own bookings");
  if (booking.status === "cancelled")
    throw new AppError_default(409, "Booking is already cancelled");
  if (new Date(booking.date).getTime() <= Date.now()) {
    throw new AppError_default(
      400,
      "Cannot cancel booking after the event has started"
    );
  }
  const updated = await pool.query(
    `
      UPDATE events
      SET available_seats = available_seats + $1,
          updated_at = NOW()
      WHERE id = $2
      `,
    [booking.tickets_booked, booking.event_id]
  );
  await pool.query(
    `UPDATE events
          SET available_seats = available_seats + $1, updated_at = NOW()
        WHERE id = $2`,
    [booking.tickets_booked, booking.event_id]
  );
  return updated.rows[0];
};
var bookingService = {
  bookingEventIntoDB,
  getUserBookingFromDB,
  cancelBookingFromDB
};

// src/module/booking/booking.controller.ts
var bookingEvent = async (req, res) => {
  try {
    const result = await bookingService.bookingEventIntoDB(
      req.body,
      req.user?.rows[0].id
    );
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "Tickets booked successfully"
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var getUserBooking = async (req, res) => {
  try {
    const result = await bookingService.getUserBookingFromDB(
      req.user?.rows[0].id
    );
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 500,
      success: false,
      message: "Internal Server Error"
    });
  }
};
var cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await bookingService.cancelBookingFromDB(
      id,
      req.user?.rows[0].id
    );
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Booking cancelled successfully",
      data: result
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var bookingController = {
  bookingEvent,
  getUserBooking,
  cancelBooking
};

// src/module/booking/booking.route.ts
var router2 = (0, import_express2.Router)();
router2.post("/", auth_default("attendee", "organizer"), bookingController.bookingEvent);
router2.get("/", auth_default("attendee", "organizer"), bookingController.getUserBooking);
router2.patch("/:id/cancel", auth_default("attendee", "organizer"), bookingController.cancelBooking);
var bookingRouter = router2;

// src/module/auth/auth.route.ts
var import_express3 = require("express");

// src/module/auth/auth.service.ts
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
var import_bcrypt = __toESM(require("bcrypt"), 1);
var createUserIntoDB = async (payload) => {
  const { name, email, password, role } = payload;
  const hashPassword = await import_bcrypt.default.hash(password, 10);
  const result = await pool.query(
    `
        INSERT INTO users (name, email, password,role ) VALUES ($1,$2,$3,COALESCE($4,'attendee')) RETURNING *

        `,
    [name, email, hashPassword, role]
  );
  delete result.rows[0].password;
  return result;
};
var loginUserIntoDB = async (payload) => {
  const { email, password } = payload;
  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
    
    `,
    [email]
  );
  if (user.rowCount === 0) {
    throw new Error("Invalid credential!!");
  }
  const matchPassword = await import_bcrypt.default.compare(password, user.rows[0].password);
  if (!matchPassword) {
    throw new Error("Invalid credential!!");
  }
  const jwtPayload = {
    id: user.rows[0].id,
    name: user.rows[0].name,
    email: user.rows[0].email,
    role: user.rows[0].role
  };
  const accessToken = import_jsonwebtoken2.default.sign(
    jwtPayload,
    config_default.jwt_secret,
    {
      expiresIn: "1d"
    }
  );
  delete user.rows[0].password;
  delete user.rows[0].created_at;
  delete user.rows[0].updated_at;
  return { token: accessToken, user: user.rows[0] };
};
var authService = {
  createUserIntoDB,
  loginUserIntoDB
};

// src/module/auth/auth.controller.ts
var createUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "Name, email and password are required"
      });
    }
    const result = await authService.createUserIntoDB(req.body);
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: result.rows[0]
    });
  } catch (error) {
    if (error.code === "23505") {
      sendResponse_default(res, {
        statusCode: 409,
        success: false,
        message: "Email already registered"
      });
    }
    return sendResponse_default(res, {
      statusCode: 500,
      success: false,
      message: "Internal server error"
    });
  }
};
var loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "Email and password are required"
      });
    }
    const result = await authService.loginUserIntoDB(req.body);
    return sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    if (error.message === "Invalid credentials") {
      return sendResponse_default(res, {
        statusCode: 401,
        success: false,
        message: "Invalid email or password"
      });
    }
    return sendResponse_default(res, {
      statusCode: 500,
      success: false,
      message: "Internal server error"
    });
  }
};
var authController = {
  createUser,
  loginUser
};

// src/module/auth/auth.route.ts
var router3 = (0, import_express3.Router)();
router3.post("/signup", authController.createUser);
router3.post("/login", authController.loginUser);
var authRouter = router3;

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = (err, req, res, next) => {
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
};
var globalErrorHandler_default = globalErrorHandler;

// src/app.ts
var app = (0, import_express4.default)();
app.use(import_express4.default.json());
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "This is root route"
  });
});
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);
app.use(globalErrorHandler_default);
var app_default = app;

// src/server.ts
var main = async () => {
  await initDB();
  app_default.listen(config_default.port, () => {
    console.log(`The express server running on port ${config_default.port}`);
  });
};
main();
//# sourceMappingURL=server.cjs.map