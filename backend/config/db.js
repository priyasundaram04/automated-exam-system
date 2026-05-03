import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const db = await mysql.createPool({
	host: process.env.DB_HOST || "localhost",
	user: process.env.DB_USER || "root",
	password: process.env.DB_PASS || process.env.DB_PASSWORD || "",
	database: process.env.DB_NAME || "exam_system"
});

export default db;