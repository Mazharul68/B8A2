import { z } from "zod";
import { positiveInt, requiredString } from "../../utils/validation.js";

const dateField = z
    .string({ error: (issue) => issue.input === undefined ? "date is required" : "date must be a string" })
    .trim()
    .refine(
        (value) => /^\d{4}-\d{2}-\d{2}/.test(value) && !Number.isNaN(Date.parse(value)),
        "date must be a valid ISO 8601 date (e.g. 2026-12-10T10:00:00.000Z)",
    )
    .transform((value) => new Date(value));

const priceField = z
    .number({ error: (issue) => issue.input === undefined ? "price is required" : "price must be a number" })
    .min(0, "price must be 0 or greater")
    .max(99999999.99, "price is too large");

const eventFields = {
    title: requiredString("title"),
    description: requiredString("description", 10000),
    category: requiredString("category", 100),
    date: dateField,
    location: requiredString("location"),
    total_seats: positiveInt("total_seats"),
    price: priceField,
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z
    .object({
        title: eventFields.title.optional(),
        description: eventFields.description.optional(),
        category: eventFields.category.optional(),
        date: eventFields.date.optional(),
        location: eventFields.location.optional(),
        total_seats: eventFields.total_seats.optional(),
        price: eventFields.price.optional(),
    })
    .refine(
        (data) => Object.values(data).some((value) => value !== undefined),
        "At least one updatable field (title, description, category, date, location, total_seats, price) is required",
    );

export const eventQuerySchema = z.object({
    search: z.string({ error: "search must be a single string" }).optional(),
});

export type TCreateEventPayload = z.infer<typeof createEventSchema>;
export type TUpdateEventPayload = z.infer<typeof updateEventSchema>;
