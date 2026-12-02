import { Router, type NextFunction, type Request, type Response } from "express";

import { pool } from "../../db";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth";

const router=Router();



router.post("/", auth('organizer'), eventController.createEvent);
router.get("/",eventController.getAllEvents)
router.get("/:id",eventController.getSingleEvent)
router.patch("/:id",auth('organizer'),eventController.updateEvent)
router.delete("/:id",auth('organizer'),eventController.deleteEvent)


export const eventRouter=router;