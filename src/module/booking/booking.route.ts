import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth";

const router=Router();

router.post("/", auth("attendee", "organizer"), bookingController.bookingEvent)
router.get("/",auth("attendee", "organizer"), bookingController.getUserBooking)
router.patch("/:id/cancel",auth("attendee", "organizer"), bookingController.cancelBooking)

export const bookingRouter=router;