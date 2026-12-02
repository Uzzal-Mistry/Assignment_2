import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import sendResponse from "../../utils/sendResponse";

      // sendResponse(res, {
      //   statusCode: 409,
      //   success: false,
      //   message: "Email already registered",
      // });
const bookingEvent = async (req: Request, res: Response) => {
  try {
    
    const result = await bookingService.bookingEventIntoDB(
      req.body,
      req.user?.rows[0].id,
    );

      sendResponse(res, {
        statusCode: 201,
        success: true,
        message: "Tickets booked successfully",
      });

  } catch (error: any) {

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getUserBooking = async (req: Request, res: Response) => {
  try {
    const result = await bookingService.getUserBookingFromDB(
      req.user?.rows[0].id,
    );
        sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Bookings retrieved successfully",
        data:result
      });

  } catch (error: any) {
        sendResponse(res, {
        statusCode: 500,
        success: false,
        message: "Internal Server Error",
      });
  }
};

const cancelBooking = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const result = await bookingService.cancelBookingFromDB(
      id as string,
      req.user?.rows[0].id,
    );
        sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Booking cancelled successfully",
        data:result
      });
  } catch (error:any) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

export const bookingController = {
  bookingEvent,
  getUserBooking,
  cancelBooking,
};
