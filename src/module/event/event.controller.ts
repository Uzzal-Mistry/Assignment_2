import type { Request, Response } from "express";
import { pool } from "../../db";
import { eventService } from "./event.service";
import sendResponse from "../../utils/sendResponse";

const createEvent = async (req: Request, res: Response) => {
  try {
    const { title, description, category, date, location, total_seats, price } =
      req.body;

    if (
      !title ||
      !description ||
      !category ||
      !date ||
      !location ||
      total_seats === undefined ||
      price === undefined
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message:
          "All required fields must be provided:[title,description,category,date,location,total_seats,price",
      });
    }

    if (Number(total_seats) <= 0 || Number(price) < 0) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid total seats or price",
      });
    }

    const result = await eventService.createEventIntoDB(
      req.body,
      req.user?.rows[0].id,
    );
    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getAllEvents = async (req: Request, res: Response) => {
  try {
    const result = await eventService.getAllEventsFromDB();
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Events retrieved successfully",
      data: result.rows,
    });
  } catch (error: any) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getSingleEvent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const result = await eventService.getSingleEventFromDB(id as string);

    if (result.rows.length === 0) {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message:"Event not found",
      });
    }

  return sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Event retrieved successfully",
        data:result.rows
      });
  } catch (error: any) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const updateEvent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await eventService.updateEventFromDB(req.body, id as string);

    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Event update successfully",
        data:result.rows
      });
  } catch (error: any) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const deleteEvent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
  
        return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid event id",
      });
    }
    const result = await eventService.deleteEventFromDB(
      id as string,
      req.user?.rows[0].id,
    );
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Event deleted successfully",
        data:result.rows[0]
      });
  } catch (error: any) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
