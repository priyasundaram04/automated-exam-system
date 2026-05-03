import express from "express";
import db from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || "secretkey";

router.post("/login", async (req, res) => {
  try {
    const { username, password, role } = req.body;

    const [users] = await db.query(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );

    if (users.length === 0) {
      return res.status(400).json({ message: "User not found" });
    }

    const user = users[0];

    // Try bcrypt first, fall back to plain text
    // (your SQL seed data uses plain '123', seedData.js uses bcrypt)
    let passwordMatch = false;
    if (user.password.startsWith("$2b$") || user.password.startsWith("$2a$")) {
      // bcrypt hash
      passwordMatch = await bcrypt.compare(password, user.password);
    } else {
      // plain text (seed data via SQL)
      passwordMatch = user.password === password;
    }

    if (!passwordMatch) {
      return res.status(400).json({ message: "Wrong password" });
    }

    // If role was sent, validate it matches
    if (role && user.role !== role) {
      return res.status(400).json({
        message: `You are a ${user.role}, but selected ${role}. Please select the correct role.`
      });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      token,
      role: user.role,
      userId: user.id,
      name: user.full_name,
    });

  } catch (err) {
    console.error("LOGIN ERROR:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/register", async (req, res) => {
  try {
    const { username, password, role, reg_no, dept, year, full_name } = req.body;

    const hash = await bcrypt.hash(password, 10);

    const [user] = await db.query(
      "INSERT INTO users (username, password, role, full_name) VALUES (?, ?, ?, ?)",
      [username, hash, role, full_name || username]
    );

    const userId = user.insertId;

    if (role === "student") {
      await db.query(
        "INSERT INTO students (user_id, reg_no, dept, year) VALUES (?, ?, ?, ?)",
        [userId, reg_no, dept, year || 3]
      );
    }

    if (role === "staff") {
      await db.query(
        "INSERT INTO staff (user_id, dept) VALUES (?, ?)",
        [userId, dept || "General"]
      );
    }

    res.json({ message: "Registered successfully" });

  } catch (err) {
    console.error("REGISTER ERROR:", err.message);
    res.status(500).json({ message: "Registration failed: " + err.message });
  }
});

export default router;