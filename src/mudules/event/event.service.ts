import { pool, withTransaction } from "../../db/index.js";
import AppError from "../../utils/AppError.js";
import type { IEvent, IEventWithOrganizerRow } from "./event.interface.js";
import type { TCreateEventPayload, TUpdateEventPayload } from "./event.validation.js";

const EVENT_COLUMNS = `id, title, description, category, date, location, total_seats,
    available_seats, price, organizer_id, created_at, updated_at`;

// Whitelist of columns that may appear in a dynamic UPDATE.
const UPDATABLE_FIELDS = ["title", "description", "category", "date", "location", "total_seats", "price"] as const;

const createEventIntoDB = async (payload: TCreateEventPayload, organizerId: number) => {
    const { title, description, category, date, location, total_seats, price } = payload;

    const result = await pool.query<IEvent>(`
        INSERT INTO events(title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES($1, $2, $3, $4, $5, $6, $6, $7, $8)
        RETURNING ${EVENT_COLUMNS}
    `, [title, description, category, date, location, total_seats, price, organizerId]);

    return result.rows[0] as IEvent;
}

const escapeLikePattern = (value: string) => value.replace(/[\\%_]/g, "\\$&");

const getAllEventsFromDB = async (search?: string) => {
    const term = search?.trim();

    if (term) {
        const result = await pool.query<IEvent>(`
            SELECT ${EVENT_COLUMNS} FROM events
            WHERE title ILIKE $1 OR description ILIKE $1
            ORDER BY created_at DESC, id DESC
        `, [`%${escapeLikePattern(term)}%`]);
        return result.rows;
    }

    const result = await pool.query<IEvent>(`
        SELECT ${EVENT_COLUMNS} FROM events
        ORDER BY created_at DESC, id DESC
    `);
    return result.rows;
}

const getSingleEventFromDB = async (id: number) => {
    const result = await pool.query<IEventWithOrganizerRow>(`
        SELECT e.id, e.title, e.description, e.category, e.date, e.location, e.total_seats,
               e.available_seats, e.price, e.organizer_id, e.created_at, e.updated_at,
               u.name AS organizer_name, u.email AS organizer_email
        FROM events e
        JOIN users u ON u.id = e.organizer_id
        WHERE e.id = $1
    `, [id]);

    const row = result.rows[0];
    if (!row) {
        throw new AppError(404, "Event not found");
    }

    const { organizer_name, organizer_email, created_at, updated_at, ...event } = row;
    return {
        ...event,
        organizer: {
            id: row.organizer_id,
            name: organizer_name,
            email: organizer_email,
        },
        created_at,
        updated_at,
    };
}

const updateEventIntoDB = async (id: number, userId: number, payload: TUpdateEventPayload) => {
    return withTransaction(async (client) => {
        const existing = await client.query<IEvent>(`
            SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE
        `, [id]);
        const event = existing.rows[0];
        if (!event) {
            throw new AppError(404, "Event not found");
        }
        if (event.organizer_id !== userId) {
            throw new AppError(403, "Forbidden: you can only update your own events");
        }

        const setClauses: string[] = [];
        const values: unknown[] = [];
        for (const field of UPDATABLE_FIELDS) {
            const value = payload[field];
            if (value !== undefined) {
                values.push(value);
                setClauses.push(`${field} = $${values.length}`);
            }
        }

        if (payload.total_seats !== undefined) {
            const soldResult = await client.query<{ sold: number }>(`
                SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
                FROM bookings WHERE event_id = $1 AND status = 'confirmed'
            `, [id]);
            const sold = soldResult.rows[0]?.sold ?? 0;
            const availableSeats = payload.total_seats - sold;
            if (availableSeats < 0) {
                throw new AppError(400, `total_seats cannot be lower than the ${sold} tickets already sold`);
            }
            values.push(availableSeats);
            setClauses.push(`available_seats = $${values.length}`);
        }

        values.push(id);
        const result = await client.query<IEvent>(`
            UPDATE events SET ${setClauses.join(", ")}, updated_at = NOW()
            WHERE id = $${values.length}
            RETURNING ${EVENT_COLUMNS}
        `, values);

        return result.rows[0] as IEvent;
    });
}

const deleteEventFromDB = async (id: number, userId: number) => {
    await withTransaction(async (client) => {
        const existing = await client.query<IEvent>(`
            SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE
        `, [id]);
        const event = existing.rows[0];
        if (!event) {
            throw new AppError(404, "Event not found");
        }
        if (event.organizer_id !== userId) {
            throw new AppError(403, "Forbidden: you can only delete your own events");
        }

        const confirmed = await client.query(`
            SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1
        `, [id]);
        if (confirmed.rowCount !== 0) {
            throw new AppError(400, "Cannot delete an event that has confirmed bookings");
        }

        // Remaining cancelled bookings are removed by ON DELETE CASCADE.
        await client.query(`DELETE FROM events WHERE id = $1`, [id]);
    });
}

export const eventService = {
    createEventIntoDB,
    getAllEventsFromDB,
    getSingleEventFromDB,
    updateEventIntoDB,
    deleteEventFromDB,
}
