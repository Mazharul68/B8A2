import { z } from "zod";

const MAX_INT = 2147483647;

const typeError = (field: string, type: string) => (issue: { input: unknown }) =>
    issue.input === undefined ? `${field} is required` : `${field} must be ${type}`;

export const requiredString = (field: string, max = 255) =>
    z.string({ error: typeError(field, "a string") })
        .trim()
        .min(1, `${field} cannot be empty`)
        .max(max, `${field} must be at most ${max} characters`);

export const positiveInt = (field: string) =>
    z.number({ error: typeError(field, "a number") })
        .int(`${field} must be an integer`)
        .min(1, "Must be at least 1")
        .max(MAX_INT, `${field} is too large`);

export const idParamSchema = z.object({
    id: z.string()
        .regex(/^\d+$/, "Invalid id")
        .refine((value) => Number(value) >= 1 && Number(value) <= MAX_INT, "Invalid id"),
});
