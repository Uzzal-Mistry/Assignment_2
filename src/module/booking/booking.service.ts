import { pool } from "../../db";
import AppError from "../../utils/AppError";
import type { ICreateBooking } from "./booking.interface";


const bookingEventIntoDB = async (payload: ICreateBooking, userId: number) => {
  const { event_id, tickets_booked } = payload;

  const found = await pool.query(
    `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
    [event_id],
  );

  if (found.rowCount === 0) throw new AppError(404, "Event not found");
  const event = found.rows[0];

  if (event.organizer_id === userId)
    throw new AppError(403, "Organizers cannot book their own events");

  if (new Date(event.date).getTime() <= Date.now())
    throw new AppError(400, "This event has already passed");

  if (event.available_seats < (tickets_booked as number))
    throw new AppError(400, "Insufficient available seats for this event");

  await pool.query(
    `UPDATE events
          SET available_seats = available_seats - $1, updated_at = NOW()
        WHERE id = $2`,
    [tickets_booked, event_id],
  );

  const result = await pool.query(
    `
      INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $3::int * $4::numeric, 'confirmed')
       RETURNING *
        `,
    [event_id, userId, tickets_booked, event.price],
  );
  return result.rows[0];
};

const getUserBookingFromDB = async (userId: number) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title, e.date, e.location
       FROM bookings b
       JOIN events e ON e.id = b.event_id
      WHERE b.attendee_id = $1
      ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  return result.rows.map((r) => ({
    id: r.id,
    event: {
      id: r.event_id,
      title: r.title,
      date: r.date,
      location: r.location,
    },
    tickets_booked: r.tickets_booked,
    total_price: r.total_price,
    status: r.status,
    created_at: r.created_at,
  }));
};

const cancelBookingFromDB = async (bookingId: string, userId: number) => {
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
    [bookingId],
  );
  if (found.rowCount === 0) throw new AppError(404, "Booking not found");
  const booking = found.rows[0];

 
  if (booking.attendee_id !== userId)
    throw new AppError(403, "You can only cancel your own bookings");

  if (booking.status === "cancelled")
    throw new AppError(409, "Booking is already cancelled");

  if (new Date(booking.date).getTime() <= Date.now()) {
    throw new AppError(
      400,
      "Cannot cancel booking after the event has started",
    );
  }

  
  const updated = await pool.query(
      `
      UPDATE events
      SET available_seats = available_seats + $1,
          updated_at = NOW()
      WHERE id = $2
      `,
      [booking.tickets_booked, booking.event_id],
    );
  await pool.query(
    `UPDATE events
          SET available_seats = available_seats + $1, updated_at = NOW()
        WHERE id = $2`,
    [booking.tickets_booked, booking.event_id],
  );

  return updated.rows[0];
};

export const bookingService = {
  bookingEventIntoDB,
  getUserBookingFromDB,
  cancelBookingFromDB,
};
