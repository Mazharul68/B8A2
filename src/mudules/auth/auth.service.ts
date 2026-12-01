import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken";
import { pool } from "../../db";
import config from "../../config";

const loginUserDB = async (payload: { email: string, password: string }) => {
    // check if the user exist
    // check if the password match
    // check the user status
    // if passs all then generate JWT token

    const { email, password } = payload;
    const user = await pool.query(`
            SELECT * FROM users WHERE email=$1     
            `, [email]);
    if (user.rowCount === 0) {
        throw new Error("Invald Credentials!!!!")
    }
    const matchPassword = await bcrypt.compare(password, user.rows[0].password);
    if (!matchPassword) {
        throw new Error("password not match")
    }
    if (!user.rows[0].is_active) {
        throw new Error("access denied !!!")
    }
    const jwtPayload = {
        id: user.rows[0].id,
        name: user.rows[0].name,
        email: user.rows[0].email,
        role: user.rows[0].role,
    }
    const accessToken = jwt.sign(jwtPayload, config.jwt_secret, { expiresIn: "1h" });

    const refreshToken = jwt.sign(jwtPayload, config.refresh_secret, { expiresIn: "10d" });

    return { accessToken, refreshToken, user: user.rows[0] };
}

const refreshToken = async (token: string) => {
    if (!token) {
        throw new Error('Access Denied !!')
    };

    const decode = jwt.verify(token as string, config.refresh_secret) as any;

    const user = await pool.query(`
            SELECT * FROM users WHERE email=$1;
        `, [decode.email])
    if (user.rowCount === 0) {
        throw new Error('user forbidden')
    }
    if (!user.rows[0].is_active) {
        throw new Error('user not active')
    }


    const jwtPayload = {
        id: user.rows[0].id,
        name: user.rows[0].name,
        email: user.rows[0].email,
        role: user.rows[0].role,
    }
    const accessToken = jwt.sign(jwtPayload, config.jwt_secret, { expiresIn: "1h" });
    return { accessToken };
}

export const authService = {
    loginUserDB,
    refreshToken
}