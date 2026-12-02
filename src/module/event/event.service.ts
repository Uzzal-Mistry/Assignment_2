import { pool } from "../../db";
import AppError from "../../utils/AppError";
import type { IEvents, IUpdateEvent } from "./event.interface";

const createEventIntoDB = async (payload:IEvents, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  if (
    !title ||
    !description ||
    !category ||
    !date ||
    !location ||
    total_seats == null ||
    price == null
  ) {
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
      organizerId,
    ],
  );

  return result;
};

const getAllEventsFromDB = async () => {

  const result = await pool.query(
    `
      SELECT * FROM events
      ORDER BY created_at DESC
      `,
  );

  return result;
};

const getSingleEventFromDB = async (id: string) => {
  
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
    [id],
  );

  
  return result;
};

const updateEventFromDB = async (payload: IUpdateEvent, id: string) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = payload;

  
  const found = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [id],
  );

  if (found.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  let availableSeats = null;

  if (total_seats !== undefined) {
    const soldResult = await pool.query(
      `
      SELECT COALESCE(SUM(tickets_booked), 0) AS sold
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
      `,
      [id],
    );

    const sold = Number(soldResult.rows[0].sold);

    if (total_seats < sold) {
      throw new AppError(
        400,
        "Total seats cannot be less than tickets already sold",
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
      id,
    ],
  );

  return result;
};

const deleteEventFromDB = async (id: string, userId: number) => {
  // 1. Find event
  const found = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [id],
  );

  if (found.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  // 2. Check ownership
  if (Number(found.rows[0].organizer_id) !== userId) {
    throw new AppError(403, "You are not the owner of this event");
  }

  // 3. Check confirmed bookings
  const booking = await pool.query(
    `
    SELECT id FROM bookings
    WHERE event_id = $1 AND status = 'confirmed'
    `,
    [id],
  );

  if (booking.rowCount! > 0) {
    throw new AppError(
      400,
      "Cannot delete event with confirmed bookings",
    );
  }

  // 4. Delete event
  const result = await pool.query(
    `DELETE FROM events WHERE id = $1 RETURNING *`,
    [id],
  );

  return result;
}; 
export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventFromDB,
  deleteEventFromDB,
};
