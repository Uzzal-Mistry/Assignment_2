
import express, { type Request, type Response } from "express";
const app = express();
import { pool } from "./db";
import { eventRouter } from "./module/event/event.route";
import { bookingRouter } from "./module/booking/booking.route";
import { authRouter } from "./module/auth/auth.route";
import globalErrorHandler from "./middleware/globalErrorHandler";


app.use(express.json());



app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "This is root route",
  });
});

app.use("/api/v1/auth",authRouter)
app.use("/api/v1/events",eventRouter)
app.use("/api/v1/bookings",bookingRouter)

app.use(globalErrorHandler)


export default app; 
