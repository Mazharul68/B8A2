import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import AppError, { type TErrorDetail } from "../utils/AppError.js";

type TErrorBody = {
    success: false
    message: string
    errors?: TErrorDetail[]
}

export const formatZodErrors = (error: ZodError): TErrorDetail[] =>
    error.issues.map((issue) => ({
        field: issue.path.length ? issue.path.join(".") : "body",
        message: issue.message,
    }));

// PostgreSQL error codes that are caused by bad client input.
const PG_BAD_REQUEST_CODES: Record<string, string> = {
    "22001": "Value is too long",
    "22003": "Numeric value is out of range",
    "22007": "Invalid date/time format",
    "22008": "Date/time value is out of range",
    "22P02": "Invalid input value",
    "23502": "A required field is missing",
    "23503": "Referenced resource does not exist",
    "23514": "Value violates a data constraint",
};

const globalErrorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    let statusCode = 500;
    const body: TErrorBody = { success: false, message: "Internal Server Error" };

    const error = err as { type?: unknown, status?: unknown, code?: unknown, expose?: unknown, message?: unknown };

    if (err instanceof AppError) {
        statusCode = err.statusCode;
        body.message = err.message;
        if (err.errors) body.errors = err.errors;
    } else if (err instanceof ZodError) {
        statusCode = 400;
        body.message = "Validation Error";
        body.errors = formatZodErrors(err);
    } else if (error?.type === "entity.parse.failed") {
        // Malformed JSON body (thrown by express.json()).
        statusCode = 400;
        body.message = "Invalid JSON in request body";
    } else if (typeof error?.status === "number" && error.status >= 400 && error.status < 500) {
        // Other body-parser / http-errors client errors (e.g. payload too large).
        statusCode = error.status;
        body.message = error.expose && typeof error.message === "string" ? error.message : "Bad Request";
    } else if (typeof error?.code === "string" && error.code === "23505") {
        statusCode = 409;
        body.message = "Resource already exists";
    } else if (typeof error?.code === "string" && PG_BAD_REQUEST_CODES[error.code]) {
        statusCode = 400;
        body.message = PG_BAD_REQUEST_CODES[error.code] as string;
    }

    if (statusCode >= 500) {
        console.error(err);
    }

    res.status(statusCode).json(body);
}

export default globalErrorHandler;
