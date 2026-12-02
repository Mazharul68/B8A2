import express, { type Application, type Request, type Response } from 'express';
import cors from 'cors';
import { authRoute } from './mudules/auth/auth.route.js';
import { eventRoute } from './mudules/event/event.route.js';
import { bookingRoute } from './mudules/booking/booking.route.js';
import logger from './middleware/logger.js';
import globalErrorHandler from './middleware/globalErrorHandler.js';
import notFound from './middleware/notFound.js';

const app: Application = express()

const corsOptions = {
    origin: ['http://localhost:5000'],
    optionsSuccessStatus: 200
}

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

app.use(logger)
app.use(cors(corsOptions))


app.use("/api/v1/auth", authRoute)
app.use("/api/v1/events", eventRoute)
app.use("/api/v1/bookings", bookingRoute)


app.get('/', (_req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'EventHive API is running',
    });
});

app.use(notFound)
app.use(globalErrorHandler)

export default app;
