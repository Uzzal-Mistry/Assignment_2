import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";
import { pool } from "../db";

const auth = (...roles: any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization;

    // step 1
    if (!token) {
      res.status(401).json({
        success: false,
        message: "missing or invalid token",
      });
    }

    const decode = jwt.verify(token as string, config.jwt_secret) as JwtPayload;

    const user = await pool.query(
      `
        SELECT * FROM users WHERE email=$1

        `,
      [decode.email],
    );
    delete user.rows[0].password;

    if (user.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    
   
    if (roles.length && !roles.includes(user.rows[0].role)) {
     return res.status(403).json({
        success: false,
        message: "Unauthorized access",
      });
    }

   req.user = user;

    next();
  };
};

export default auth;
