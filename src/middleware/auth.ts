import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/index.js";
import { pool } from "../db/index.js";
import { ROLES, type Role } from "../types/index.js";
import AppError from "../utils/AppError.js";

// Accepts both "Authorization: Bearer <token>" and "Authorization: <token>".
const extractToken = (header: string | undefined): string | null => {
    if (!header) return null;
    const value = header.trim();
    const token = /^bearer\s+/i.test(value) ? value.replace(/^bearer\s+/i, "") : value;
    if (!token || /\s/.test(token)) return null;
    return token;
}

const auth = (...roles: Role[]) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        const token = extractToken(req.headers.authorization);
        if (!token) {
            throw new AppError(401, "Unauthorized access: token is missing or malformed");
        }

        let decoded: unknown;
        try {
            decoded = jwt.verify(token, config.jwt_secret);
        } catch {
            throw new AppError(401, "Unauthorized access: invalid or expired token");
        }

        const payload = decoded as { id?: unknown, role?: unknown };
        if (
            typeof decoded !== "object" || decoded === null ||
            typeof payload.id !== "number" || !Number.isInteger(payload.id) ||
            !ROLES.includes(payload.role as Role)
        ) {
            throw new AppError(401, "Unauthorized access: invalid token payload");
        }

        const user = await pool.query(`
            SELECT id FROM users WHERE id = $1
        `, [payload.id]);
        if (user.rowCount === 0) {
            throw new AppError(401, "Unauthorized access: user no longer exists");
        }

        const role = payload.role as Role;
        if (roles.length && !roles.includes(role)) {
            throw new AppError(403, "Forbidden: you do not have permission to perform this action");
        }

        req.user = { id: payload.id, role };
        next();
    }
}

// Returns the authenticated user set by the auth middleware.
export const getAuthUser = (req: Request) => {
    if (!req.user) {
        throw new AppError(401, "Unauthorized access");
    }
    return req.user;
}

export default auth;
