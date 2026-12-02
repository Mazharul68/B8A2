import bcrypt from "bcryptjs"
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../db/index.js";
import config from "../../config/index.js";
import AppError from "../../utils/AppError.js";
import type { IUser, IUserWithPassword } from "./auth.interface.js";
import type { TLoginPayload, TSignupPayload } from "./auth.validation.js";

const signupUserIntoDB = async (payload: TSignupPayload) => {
    const { name, email, password, role } = payload;

    const existing = await pool.query(`
        SELECT id FROM users WHERE email = $1
    `, [email]);
    if (existing.rowCount !== 0) {
        throw new AppError(409, "Email is already registered");
    }

    const hashPassword = await bcrypt.hash(password, config.bcrypt_salt_rounds);

    const result = await pool.query<IUser>(`
        INSERT INTO users(name, email, password, role)
        VALUES($1, $2, $3, COALESCE($4, 'attendee'))
        RETURNING id, name, email, role, created_at, updated_at
    `, [name, email, hashPassword, role ?? null]);

    return result.rows[0] as IUser;
}

const loginUserDB = async (payload: TLoginPayload) => {
    const { email, password } = payload;

    const result = await pool.query<IUserWithPassword>(`
        SELECT id, name, email, password, role FROM users WHERE email = $1
    `, [email]);
    const user = result.rows[0];

    // Same message for unknown email and wrong password.
    const matchPassword = user ? await bcrypt.compare(password, user.password) : false;
    if (!user || !matchPassword) {
        throw new AppError(401, "Invalid email or password");
    }

    const jwtPayload = { id: user.id, role: user.role };
    const token = jwt.sign(jwtPayload, config.jwt_secret, {
        expiresIn: config.jwt_expires_in as NonNullable<SignOptions["expiresIn"]>,
    });

    return {
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
    };
}

export const authService = {
    signupUserIntoDB,
    loginUserDB,
}
