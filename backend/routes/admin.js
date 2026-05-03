import express from "express";
import db from "./../config/db.js";

const router = express.Router();

// ✅ GET buildings
router.get("/buildings", async (req, res) => {
  const [data] = await db.query("SELECT * FROM buildings");
  res.json(data);
});

// ✅ ADD building
router.post("/buildings", async (req, res) => {
  const { name } = req.body;

  await db.query(
    "INSERT INTO buildings (building_name) VALUES (?)",
    [name]
  );

  res.json({ message: "Building added" });
});

// ✅ ALLOTMENT
router.post("/allotment", async (req, res) => {
  const { exam_id } = req.body;

  const [students] = await db.query("SELECT * FROM students");
  const [rooms] = await db.query("SELECT * FROM classrooms");
  const [staff] = await db.query("SELECT * FROM staff");

  let studentIndex = 0;
  let staffIndex = 0;

  for (let room of rooms) {
    let seat = 1;

    for (let i = 0; i < room.capacity; i++) {
      if (studentIndex >= students.length) break;

      await db.query(
        `INSERT INTO seating_allotment
        (student_id,classroom_id,exam_id,seat_no)
        VALUES (?,?,?,?)`,
        [students[studentIndex].id, room.id, exam_id, seat]
      );

      seat++;
      studentIndex++;
    }

    if (staffIndex < staff.length) {
      await db.query(
        `INSERT INTO duty_allotment
        (staff_id,classroom_id,exam_id)
        VALUES (?,?,?)`,
        [staff[staffIndex].id, room.id, exam_id]
      );

      staffIndex++;
    }
  }

  res.json({ message: "Allotment completed" });
});

router.get("/admin-data", async (req,res) => {
  try {

    const [students] = await db.query(`
      SELECT s.reg_no, u.full_name 
      FROM students s
      JOIN users u ON s.user_id = u.id
    `);

    const [staff] = await db.query(`
      SELECT u.username AS staff_id, u.full_name 
      FROM staff st
      JOIN users u ON st.user_id = u.id
    `);

    res.json({students, staff});

  } catch(err) {
    res.status(500).json(err);
  }
});
export default router;