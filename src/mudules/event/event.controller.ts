import type { Request, Response } from "express";
import { eventService } from "./event.service.js";
import sendResponse from "../../utils/sendResponse.js";
import { getAuthUser } from "../../middleware/auth.js";

const createEvent = async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const result = await eventService.createEventIntoDB(req.body, user.id);
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: "Event created successfully",
        data: result,
    });
}

const getAllEvents = async (req: Request, res: Response) => {
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const result = await eventService.getAllEventsFromDB(search);
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Events retrieved successfully",
        data: result,
    });
}

const getSingleEvent = async (req: Request, res: Response) => {
    const result = await eventService.getSingleEventFromDB(Number(req.params.id));
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Event retrieved successfully",
        data: result,
    });
}

const updateEvent = async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const result = await eventService.updateEventIntoDB(Number(req.params.id), user.id, req.body);
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Event updated successfully",
        data: result,
    });
}

const deleteEvent = async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    await eventService.deleteEventFromDB(Number(req.params.id), user.id);
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Event deleted successfully",
        data: null,
    });
}

export const eventController = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent,
}
