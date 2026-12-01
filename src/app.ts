import express, { type Application, type Request, type Response } from 'express';

const app: Application = express()
import { pool } from './db';
import { userRoute } from './mudules/users/user.route';
import { profileRoute } from './mudules/profile/profile.route';
import { authRoute } from './mudules/auth/auth.route';
import fs from "fs"
import logger from './middleware/logger';
import globalErrorHandler from './middleware/globalErrorHandler';
import cors from 'cors';
import cookieParser from 'cookie-parser'

const corsOptions = {
    origin: ['http://localhost:5000'],
    optionsSuccessStatus: 200
}

app.use(cookieParser());
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

app.use(logger)
app.use(cors(corsOptions))


app.use("/api/v1/users", userRoute)
app.use("/api/v1/profiles", profileRoute)
app.use("/api/v1/auth", authRoute)


app.get('/', (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'this is route route',
        author: 'HP'
    });
});

app.use(globalErrorHandler)

export default app;
