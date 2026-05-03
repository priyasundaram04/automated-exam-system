import express from "express";
import db from "./../config/db.js";

const router = express.Router();

router.get("/dashboard/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    // First get the student id from user_id
    const [studentRows] = await db.query(
      "SELECT id, reg_no FROM students WHERE user_id = ?",
      [user_id]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({ message: "Student record not found" });
    }

    const student = studentRows[0];

    // Get all allotments for this student (they could be in multiple exams)
    const [data] = await db.query(
      `SELECT
         s.reg_no,
         e.exam_name,
         e.exam_date,
         c.room_no,
         c.floor_name,
         b.building_name,
         sa.seat_no
       FROM seating_allotment sa
       JOIN students s    ON sa.student_id   = s.id
       JOIN classrooms c  ON sa.classroom_id = c.id
       JOIN buildings b   ON c.building_id   = b.id
       JOIN exams e       ON sa.exam_id      = e.id
       WHERE s.user_id = ?
       ORDER BY e.exam_date DESC`,
      [user_id]
    );

    // Return array so frontend can show multiple exams
    res.json(data);

  } catch (err) {
    console.error("student dashboard error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

export default router;