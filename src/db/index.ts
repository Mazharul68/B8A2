import { Pool, type PoolClient } from "pg";
import config from "../config/index.js";

export const pool = new Pool({
    connectionString: config
        .connection_string
});

export const initDB = async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(20) NOT NULL DEFAULT 'attendee'
                CHECK (role IN ('attendee', 'organizer')),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS events(
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(100) NOT NULL,
            date TIMESTAMPTZ NOT NULL,
            location VARCHAR(255) NOT NULL,
            total_seats INT NOT NULL CHECK (total_seats > 0),
            available_seats INT NOT NULL
                CHECK (available_seats >= 0 AND available_seats <= total_seats),
            price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
            organizer_id INT NOT NULL REFERENCES users(id),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS bookings(
            id SERIAL PRIMARY KEY,
            event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
            attendee_id INT NOT NULL REFERENCES users(id),
            tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
            total_price NUMERIC(14, 2) NOT NULL CHECK (total_price >= 0),
            status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
                CHECK (status IN ('confirmed', 'cancelled')),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    `);

    await pool.query(`CREATE INDEX IF NOT EXISTS idx_events_organizer_id ON events(organizer_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_bookings_event_id ON bookings(event_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_bookings_attendee_id ON bookings(attendee_id);`);

    console.log("database connected");
}

// Runs the callback inside a single transaction on a dedicated pool client.
export const withTransaction = async <T>(callback: (client: PoolClient) => Promise<T>): Promise<T> => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await callback(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}
