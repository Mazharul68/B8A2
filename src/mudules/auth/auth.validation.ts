import { z } from "zod";
import { ROLES } from "../../types/index.js";
import { requiredString } from "../../utils/validation.js";

const emailField = z
    .email({ error: (issue) => issue.input === undefined ? "email is required" : "Invalid email address" })
    .max(255, "email must be at most 255 characters");

const passwordField = z
    .string({ error: (issue) => issue.input === undefined ? "password is required" : "password must be a string" })
    .min(1, "password cannot be empty")
    .max(72, "password must be at most 72 characters");

export const signupSchema = z.object({
    name: requiredString("name"),
    email: emailField,
    password: passwordField,
    role: z.enum(ROLES, { error: "role must be either 'attendee' or 'organizer'" }).optional(),
});

export const loginSchema = z.object({
    email: emailField,
    password: passwordField,
});

export type TSignupPayload = z.infer<typeof signupSchema>;
export type TLoginPayload = z.infer<typeof loginSchema>;
