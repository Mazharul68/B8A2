import { z } from "zod";
import { positiveInt } from "../../utils/validation.js";

export const createBookingSchema = z.object({
    event_id: positiveInt("event_id"),
    tickets_booked: positiveInt("tickets_booked"),
});

export type TCreateBookingPayload = z.infer<typeof createBookingSchema>;
