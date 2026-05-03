import express from "express";
import db from "./../config/db.js";

const router = express.Router();

router.get("/dashboard/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    // Verify staff exists
    const [staffRows] = await db.query(
      "SELECT id FROM staff WHERE user_id = ?",
      [user_id]
    );

    if (staffRows.length === 0) {
      return res.status(404).json({ message: "Staff record not found" });
    }

    // Get all duty allotments for this staff member
    const [data] = await db.query(
      `SELECT
         u.full_name,
         e.exam_name,
         e.exam_date,
         c.room_no,
         c.floor_name,
         b.building_name
       FROM duty_allotment da
       JOIN staff st      ON da.staff_id     = st.id
       JOIN users u       ON st.user_id      = u.id
       JOIN classrooms c  ON da.classroom_id = c.id
       JOIN buildings b   ON c.building_id   = b.id
       JOIN exams e       ON da.exam_id      = e.id
       WHERE st.user_id = ?
       ORDER BY e.exam_date DESC`,
      [user_id]
    );

    // Return array so frontend can show multiple exam duties
    res.json(data);

  } catch (err) {
    console.error("staff dashboard error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

export default router;