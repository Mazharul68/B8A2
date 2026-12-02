import type { Request, Response } from "express";
import { bookingService } from "./booking.service.js";
import sendResponse from "../../utils/sendResponse.js";
import { getAuthUser } from "../../middleware/auth.js";

const createBooking = async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const result = await bookingService.createBookingIntoDB(user.id, req.body);
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: "Tickets booked successfully",
        data: result,
    });
}

const getUserBookings = async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const result = await bookingService.getUserBookingsFromDB(user.id);
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Bookings retrieved successfully",
        data: result,
    });
}

const cancelBooking = async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const result = await bookingService.cancelBookingIntoDB(Number(req.params.id), user.id);
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Booking cancelled successfully",
        data: result,
    });
}

export const bookingController = {
    createBooking,
    getUserBookings,
    cancelBooking,
}
