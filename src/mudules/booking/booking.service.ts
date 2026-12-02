import { pool, withTransaction } from "../../db/index.js";
import AppError from "../../utils/AppError.js";
import type { IEvent } from "../event/event.interface.js";
import type { IBooking, IUserBookingRow } from "./booking.interface.js";
import type { TCreateBookingPayload } from "./booking.validation.js";

const BOOKING_COLUMNS = `id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`;

const hasEventStarted = (date: Date) => new Date(date).getTime() <= Date.now();

const createBookingIntoDB = async (userId: number, payload: TCreateBookingPayload) => {
    const { event_id, tickets_booked } = payload;
    console.log(payload);

    return withTransaction(async (client) => {
        // Lock the event row so concurrent bookings cannot oversell seats.
        const eventResult = await client.query<IEvent>(`
            SELECT id, organizer_id, date, available_seats, price
            FROM events WHERE id = $1 FOR UPDATE
        `, [event_id]);
        const event = eventResult.rows[0];
        console.log(userId);

        if (!event) {
            throw new AppError(404, "Event not found");
        }
        if (event.organizer_id === userId) {
            throw new AppError(403, "Forbidden: organizers cannot book tickets for their own events");
        }
        if (hasEventStarted(event.date)) {
            throw new AppError(400, "Cannot book tickets for an event that has already passed");
        }
        if (event.available_seats < tickets_booked) {
            throw new AppError(400, "Insufficient available seats for this event");
        }

        await client.query(`
            UPDATE events
            SET available_seats = available_seats - $1, updated_at = NOW()
            WHERE id = $2
        `, [tickets_booked, event_id]);

        // total_price = price * tickets_booked, calculated in NUMERIC to avoid float rounding.
        const result = await client.query<IBooking>(`
            INSERT INTO bookings(event_id, attendee_id, tickets_booked, total_price, status)
            VALUES($1, $2, $3, $4::numeric * $3::int, 'confirmed')
            RETURNING ${BOOKING_COLUMNS}
        `, [event_id, userId, tickets_booked, event.price]);

        return result.rows[0] as IBooking;
    });
}

const getUserBookingsFromDB = async (userId: number) => {
    const result = await pool.query<IUserBookingRow>(`
        SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
               e.id AS event_id, e.title AS event_title, e.date AS event_date, e.location AS event_location
        FROM bookings b
        JOIN events e ON e.id = b.event_id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC, b.id DESC
    `, [userId]);

    return result.rows.map((row) => ({
        id: row.id,
        event: {
            id: row.event_id,
            title: row.event_title,
            date: row.event_date,
            location: row.event_location,
        },
        tickets_booked: row.tickets_booked,
        total_price: row.total_price,
        status: row.status,
        created_at: row.created_at,
    }));
}

const cancelBookingIntoDB = async (bookingId: number, userId: number) => {
    return withTransaction(async (client) => {
        const bookingResult = await client.query<IBooking>(`
            SELECT id, event_id, attendee_id FROM bookings WHERE id = $1
        `, [bookingId]);
        const booking = bookingResult.rows[0];

        if (!booking) {
            throw new AppError(404, "Booking not found");
        }
        if (booking.attendee_id !== userId) {
            throw new AppError(403, "Forbidden: you can only cancel your own bookings");
        }

        // Lock the event first, then the booking (same order as booking/deleting).
        const eventResult = await client.query<IEvent>(`
            SELECT id, date FROM events WHERE id = $1 FOR UPDATE
        `, [booking.event_id]);
        const lockedBooking = await client.query<IBooking>(`
            SELECT status, tickets_booked FROM bookings WHERE id = $1 FOR UPDATE
        `, [bookingId]);
        const event = eventResult.rows[0];
        const current = lockedBooking.rows[0];

        if (!event || !current) {
            throw new AppError(404, "Booking not found");
        }
        if (current.status === "cancelled") {
            throw new AppError(409, "Booking is already cancelled");
        }
        if (hasEventStarted(event.date)) {
            throw new AppError(400, "Cannot cancel a booking for an event that has already started");
        }

        const result = await client.query<IBooking>(`
            UPDATE bookings SET status = 'cancelled', updated_at = NOW()
            WHERE id = $1
            RETURNING ${BOOKING_COLUMNS}
        `, [bookingId]);

        await client.query(`
            UPDATE events
            SET available_seats = available_seats + $1, updated_at = NOW()
            WHERE id = $2
        `, [current.tickets_booked, booking.event_id]);

        return result.rows[0] as IBooking;
    });
}

export const bookingService = {
    createBookingIntoDB,
    getUserBookingsFromDB,
    cancelBookingIntoDB,
}
