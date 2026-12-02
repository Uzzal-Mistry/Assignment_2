import jwt from "jsonwebtoken";
import { pool } from "../../db";
import bcrypt from "bcrypt";
import config from "../../config";
import type { ICreateUser } from "./auth.interface";

const createUserIntoDB = async (payload:ICreateUser) => {
  const { name, email, password,role } = payload;

  const hashPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `
        INSERT INTO users (name, email, password,role ) VALUES ($1,$2,$3,COALESCE($4,'attendee')) RETURNING *

        `,
    [name, email, hashPassword,role],
  );
  delete result.rows[0].password;
  return result;
};

const loginUserIntoDB = async (payload: {
  email: string;
  password: string;
}) => {
  const { email, password } = payload;
  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
    
    `,
    [email],
  );

  if (user.rowCount === 0) {
    throw new Error("Invalid credential!!");
  }

  const matchPassword = await bcrypt.compare(password, user.rows[0].password);

  if (!matchPassword) {
    throw new Error("Invalid credential!!");
  }

  const jwtPayload = {
    id: user.rows[0].id,
    name: user.rows[0].name,
    email: user.rows[0].email,
    role:user.rows[0].role
  };

  const accessToken = jwt.sign(
    jwtPayload, config.jwt_secret ,
    {
      expiresIn: "1d",
    },
  );
  delete user.rows[0].password;
  delete user.rows[0].created_at;
  delete user.rows[0].updated_at;
  return { token: accessToken, user: user.rows[0] };
};

export const authService = {
  createUserIntoDB,
  loginUserIntoDB,
};
