import type { Request, Response } from "express";
import { pool } from "../../db";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";

const createUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Name, email and password are required",
      });
    }

    const result = await authService.createUserIntoDB(req.body);
    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (error.code === "23505") {
      sendResponse(res, {
        statusCode: 409,
        success: false,
        message: "Email already registered",
      });
    }

    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "Internal server error",
    });
  }
};

const loginUser = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Email and password are required",
      });
    }

    const result = await authService.loginUserIntoDB(req.body);
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error: any) {

   
    if (error.message === "Invalid credentials") {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Invalid email or password",
      });
    }

    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "Internal server error",
    });
  }
};

export const authController = {
  createUser,
  loginUser,
};
