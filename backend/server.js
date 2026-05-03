import express from "express";
import cors from "cors";
import db from "./config/db.js";

const app = express();
app.use(cors());
app.use(express.json());

/* ── Auto-add columns/tables on startup ── */
(async () => {
  const safe = async (sql) => { try { await db.query(sql); } catch (_) {} };
  await safe(`ALTER TABLE exams ADD COLUMN status ENUM('upcoming','finished') DEFAULT 'upcoming'`);
  await safe(`ALTER TABLE exams ADD COLUMN subject_code VARCHAR(20) DEFAULT NULL`);
  await safe(`ALTER TABLE exams ADD COLUMN session ENUM('FN','AN') DEFAULT 'FN'`);
  await safe(`ALTER TABLE exams ADD COLUMN start_time TIME DEFAULT '10:00:00'`);
  await safe(`ALTER TABLE staff ADD COLUMN external_duty BOOLEAN DEFAULT FALSE`);
  await safe(`ALTER TABLE staff ADD COLUMN external_duty_note VARCHAR(255) DEFAULT NULL`);
  await safe(`ALTER TABLE students ADD COLUMN is_arrear BOOLEAN DEFAULT FALSE`);
  await safe(`CREATE TABLE IF NOT EXISTS exam_dept_map (
    id INT PRIMARY KEY AUTO_INCREMENT,
    exam_id INT NOT NULL, dept VARCHAR(100) NOT NULL,
    UNIQUE KEY unique_exam_dept (exam_id, dept),
    FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
  )`);
  await safe(`CREATE TABLE IF NOT EXISTS arrear_allotment (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT, exam_id INT,
    UNIQUE KEY unique_arrear_student_exam (student_id, exam_id),
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
  )`);
  await safe(`CREATE TABLE IF NOT EXISTS staff_external_duty_dates (
    id INT PRIMARY KEY AUTO_INCREMENT,
    staff_id INT NOT NULL,
    duty_date DATE NOT NULL,
    note VARCHAR(255) DEFAULT NULL,
    UNIQUE KEY unique_staff_external_date (staff_id, duty_date),
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
  )`);
  await safe(`ALTER TABLE seating_allotment ADD UNIQUE KEY unique_student_exam (student_id, exam_id)`);
  await safe(`ALTER TABLE duty_allotment ADD UNIQUE KEY unique_staff_exam_room (staff_id, exam_id, classroom_id)`);
  try {
    const [dutyDupes] = await db.query(`
      SELECT exam_id, classroom_id, MIN(id) as keep_id
      FROM duty_allotment
      GROUP BY exam_id, classroom_id
      HAVING COUNT(*) > 1
    `);
    for (const d of dutyDupes) {
      await db.query(
        "DELETE FROM duty_allotment WHERE exam_id=? AND classroom_id=? AND id != ?",
        [d.exam_id, d.classroom_id, d.keep_id]
      );
    }
    if (dutyDupes.length > 0) console.log(`Auto-deduped ${dutyDupes.length} duplicate staff room allotments`);
  } catch (_) {}
  await safe(`ALTER TABLE duty_allotment ADD UNIQUE KEY unique_exam_room_staff (exam_id, classroom_id)`);
  await safe(`DELETE FROM duty_allotment WHERE exam_id NOT IN (SELECT id FROM exams)`);
  await safe(`DELETE FROM seating_allotment WHERE exam_id NOT IN (SELECT id FROM exams)`);
  /* ── Auto-dedup existing duplicates on startup ── */
  try {
    const [dupes] = await db.query(`
      SELECT student_id, exam_id, MIN(id) as keep_id
      FROM seating_allotment
      GROUP BY student_id, exam_id
      HAVING COUNT(*) > 1
    `);
    for (const d of dupes) {
      await db.query(
        "DELETE FROM seating_allotment WHERE student_id=? AND exam_id=? AND id != ?",
        [d.student_id, d.exam_id, d.keep_id]
      );
    }
    if (dupes.length > 0) console.log(`Auto-deduped ${dupes.length} duplicate seating allotments ✅`);
  } catch (_) {}
  console.log("DB ready ✅");
})();

/* ══════════ AUTH ══════════ */
app.post("/api/auth/login", async (req, res) => {
  const { username, password, role } = req.body;
  try {
    const [users] = await db.query("SELECT * FROM users WHERE username=?", [username]);
    if (!users.length) return res.status(401).json({ message: "User not found" });
    const user = users[0];
    let match = false;
    if (user.password.startsWith("$2b$") || user.password.startsWith("$2a$")) {
      const bcrypt = await import("bcrypt");
      match = await bcrypt.default.compare(password, user.password);
    } else { match = user.password === password; }
    if (!match) return res.status(401).json({ message: "Wrong password" });
    if (role && user.role !== role)
      return res.status(401).json({ message: `Your account role is "${user.role}", but you selected "${role}".` });
    const token = Buffer.from(`${user.id}:${user.role}:${Date.now()}`).toString("base64");
    res.json({ token, role: user.role, userId: user.id, name: user.full_name });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ══════════ DEBUG ══════════ */
app.get("/debug/:username", async (req, res) => {
  const { username } = req.params;
  try {
    const [users] = await db.query("SELECT id, username, role, full_name FROM users WHERE username=?", [username]);
    if (!users.length) return res.json({ error: "User not found" });
    const u = users[0];
    if (u.role === 'staff') {
      const [staffByUserId] = await db.query("SELECT * FROM staff WHERE user_id=?", [u.id]);
      let dutiesViaStaffId = [];
      if (staffByUserId.length) {
        const [d] = await db.query(
          `SELECT da.*, c.room_no, e.exam_name FROM duty_allotment da
           JOIN classrooms c ON da.classroom_id=c.id
           JOIN exams e ON da.exam_id=e.id
           WHERE da.staff_id=?`, [staffByUserId[0].id]
        );
        dutiesViaStaffId = d;
      }
      return res.json({
        user: u,
        staffRecord: staffByUserId[0] || null,
        hasStaffRecord: staffByUserId.length > 0,
        dutiesViaStaffId,
        diagnosis: staffByUserId.length === 0
          ? "BROKEN: No staff record for this user_id. Run /repair-links"
          : dutiesViaStaffId.length === 0
            ? "BROKEN: Staff record exists but no duty_allotment rows. Re-run staff allotment from admin."
            : "OK"
      });
    } else {
      const [students] = await db.query("SELECT * FROM students WHERE user_id=?", [u.id]);
      let allotments = [];
      if (students.length) {
        const [a] = await db.query(
          `SELECT sa.id, sa.seat_no, sa.exam_id, e.exam_name, c.room_no
           FROM seating_allotment sa
           JOIN exams e ON sa.exam_id=e.id
           JOIN classrooms c ON sa.classroom_id=c.id
           WHERE sa.student_id=? ORDER BY sa.exam_id, sa.id`, [students[0].id]
        );
        allotments = a;
      }
      return res.json({ user: u, studentRecord: students[0] || null, allotments });
    }
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ REPAIR ══════════ */
app.get("/repair-links", async (req, res) => {
  try {
    const studentMap = [
      { regex: /^cs(\d+)$/,      dept: 'CSE',     regPrefix: 'CS'    },
      { regex: /^it(\d+)$/,      dept: 'IT',      regPrefix: 'IT'    },
      { regex: /^eee(\d+)$/,     dept: 'EEE',     regPrefix: 'EEE'   },
      { regex: /^ece(\d+)$/,     dept: 'ECE',     regPrefix: 'ECE'   },
      { regex: /^civil(\d+)$/,   dept: 'CIVIL',   regPrefix: 'CIVIL' },
      { regex: /^mech(\d+)$/,    dept: 'MECH',    regPrefix: 'MECH'  },
      { regex: /^auto(\d+)$/,    dept: 'AUTO',    regPrefix: 'AUTO'  },
      { regex: /^bt(\d+)$/,      dept: 'BIOTECH', regPrefix: 'BT'    },
      { regex: /^ph(\d+)$/,      dept: 'PHARMA',  regPrefix: 'PH'    },
      { regex: /^pt(\d+)$/,      dept: 'PETRO',   regPrefix: 'PT'    },
    ];
    const staffMap = [
      { regex: /^cse_staff(\d+)$/,   dept: 'CSE'     },
      { regex: /^it_staff(\d+)$/,    dept: 'IT'      },
      { regex: /^eee_staff(\d+)$/,   dept: 'EEE'     },
      { regex: /^ece_staff(\d+)$/,   dept: 'ECE'     },
      { regex: /^civil_staff(\d+)$/, dept: 'CIVIL'   },
      { regex: /^mech_staff(\d+)$/,  dept: 'MECH'    },
      { regex: /^auto_staff(\d+)$/,  dept: 'AUTO'    },
      { regex: /^bt_staff(\d+)$/,    dept: 'BIOTECH' },
      { regex: /^ph_staff(\d+)$/,    dept: 'PHARMA'  },
      { regex: /^pt_staff(\d+)$/,    dept: 'PETRO'   },
    ];
    const [allUsers] = await db.query("SELECT id, username, role FROM users");
    let fixedStudents = 0, fixedStaff = 0;
    for (const u of allUsers) {
      if (u.role === 'student') {
        for (const { regex, dept, regPrefix } of studentMap) {
          const m = u.username.match(regex);
          if (!m) continue;
          const num = parseInt(m[1], 10);
          const regNo = `${regPrefix}${String(num).padStart(3, '0')}`;
          const [ex] = await db.query("SELECT id FROM students WHERE user_id=?", [u.id]);
          if (ex.length) {
            await db.query("UPDATE students SET reg_no=?, dept=? WHERE user_id=?", [regNo, dept, u.id]);
          } else {
            const [byReg] = await db.query("SELECT id FROM students WHERE reg_no=?", [regNo]);
            if (byReg.length) {
              await db.query("UPDATE students SET user_id=?, dept=? WHERE reg_no=?", [u.id, dept, regNo]);
            } else {
              await db.query("INSERT INTO students (user_id, reg_no, dept) VALUES (?,?,?)", [u.id, regNo, dept]);
            }
          }
          fixedStudents++; break;
        }
      } else if (u.role === 'staff') {
        for (const { regex, dept } of staffMap) {
          const m = u.username.match(regex);
          if (!m) continue;
          const [ex] = await db.query("SELECT id FROM staff WHERE user_id=?", [u.id]);
          if (ex.length) {
            await db.query("UPDATE staff SET dept=? WHERE user_id=?", [dept, u.id]);
          } else {
            await db.query("INSERT INTO staff (user_id, dept) VALUES (?,?)", [u.id, dept]);
          }
          fixedStaff++; break;
        }
      }
    }
    res.json({ message: `Force-repair complete ✅`, fixedStudents, fixedStaff });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ DEDUP ══════════ */
app.get("/dedup-allotments", async (req, res) => {
  try {
    const [dupes] = await db.query(`
      SELECT student_id, exam_id, COUNT(*) as cnt, MIN(id) as keep_id
      FROM seating_allotment GROUP BY student_id, exam_id HAVING COUNT(*) > 1
    `);
    let removed = 0;
    for (const d of dupes) {
      const [r] = await db.query(
        "DELETE FROM seating_allotment WHERE student_id=? AND exam_id=? AND id != ?",
        [d.student_id, d.exam_id, d.keep_id]
      );
      removed += r.affectedRows;
    }
    const [orphanS] = await db.query("DELETE FROM seating_allotment WHERE exam_id NOT IN (SELECT id FROM exams)");
    const [orphanD] = await db.query("DELETE FROM duty_allotment WHERE exam_id NOT IN (SELECT id FROM exams)");
    res.json({ message: "Dedup complete ✅", duplicatesFound: dupes.length, allotmentsRemoved: removed,
      orphanedSeatsRemoved: orphanS.affectedRows, orphanedStaffRemoved: orphanD.affectedRows });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ STUDENT DASHBOARD ══════════
   Uses a subquery to get ONE row per exam_id — avoids GROUP BY + only_full_group_by error
══════════════════════════════════════════ */
app.get("/api/student/dashboard/:user_id", async (req, res) => {
  const { user_id } = req.params;
  try {
    const [sr] = await db.query("SELECT id FROM students WHERE user_id=?", [user_id]);
    if (!sr.length) return res.status(404).json({ message: "Student record not found" });

    /* Get one seating row per exam (MIN id = first allotment, deduplicates safely) */
    const [data] = await db.query(
            `SELECT u.full_name AS student_name, s.reg_no, e.exam_name, e.exam_date, e.subject_code, e.session, e.start_time,
              c.room_no, c.floor_name, b.building_name, sa.seat_no,
              CASE WHEN NOW() >= DATE_SUB(CONCAT(e.exam_date,' ',COALESCE(e.start_time,'10:00:00')), INTERVAL 30 MINUTE)
                   THEN TRUE ELSE FALSE END AS is_visible
       FROM seating_allotment sa
       JOIN students s ON sa.student_id=s.id
       JOIN users u ON s.user_id=u.id
       JOIN classrooms c ON sa.classroom_id=c.id
       JOIN buildings b ON c.building_id=b.id
       JOIN exams e ON sa.exam_id=e.id
       WHERE sa.id IN (
         SELECT MIN(id) FROM seating_allotment
         WHERE student_id=? GROUP BY exam_id
       )
       ORDER BY e.exam_date ASC`,
      [sr[0].id]
    );
    res.json(data);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ══════════ STAFF DASHBOARD ══════════ */
app.get("/api/staff/dashboard/:user_id", async (req, res) => {
  const { user_id } = req.params;
  try {
    const [sr] = await db.query("SELECT id FROM staff WHERE user_id=?", [user_id]);
    if (!sr.length) return res.status(404).json({ message: "Staff record not found" });
    const staff_id = sr[0].id;
    const [data] = await db.query(
      `SELECT u.full_name, e.exam_name, e.exam_date, e.subject_code, e.session, e.start_time,
              c.room_no, c.floor_name, b.building_name,
              CASE WHEN NOW() >= DATE_SUB(CONCAT(e.exam_date,' ',COALESCE(e.start_time,'10:00:00')), INTERVAL 1 DAY)
                   THEN TRUE ELSE FALSE END AS is_visible
       FROM duty_allotment da
       JOIN staff st ON da.staff_id=st.id
       JOIN users u ON st.user_id=u.id
       JOIN classrooms c ON da.classroom_id=c.id
       JOIN buildings b ON c.building_id=b.id
       JOIN exams e ON da.exam_id=e.id
       WHERE da.staff_id=?
       ORDER BY e.exam_date ASC`, [staff_id]
    );
    res.json(data);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ══════════ ADMIN DATA ══════════ */
app.get("/admin-data", async (req, res) => {
  try {
    const [students] = await db.query(
      `SELECT s.id, s.reg_no, s.dept, s.is_arrear, u.full_name,
              COALESCE(
                JSON_ARRAYAGG(
                  CASE
                    WHEN aa.exam_id IS NULL THEN NULL
                    ELSE JSON_OBJECT('exam_id', aa.exam_id, 'exam_name', e.exam_name, 'exam_date', e.exam_date)
                  END
                ),
                JSON_ARRAY()
              ) AS arrear_exams
       FROM students s
       JOIN users u ON s.user_id=u.id
       LEFT JOIN arrear_allotment aa ON aa.student_id=s.id
       LEFT JOIN exams e ON aa.exam_id=e.id
       GROUP BY s.id, s.reg_no, s.dept, s.is_arrear, u.full_name`
    );
    const [staff] = await db.query(
      `SELECT st.id, u.username AS staff_id, st.dept, u.full_name, st.external_duty, st.external_duty_note,
              COALESCE(
                JSON_ARRAYAGG(
                  CASE
                    WHEN sed.id IS NULL THEN NULL
                    ELSE JSON_OBJECT('id', sed.id, 'duty_date', sed.duty_date, 'note', sed.note)
                  END
                ),
                JSON_ARRAY()
              ) AS external_dates
       FROM staff st
       JOIN users u ON st.user_id=u.id
       LEFT JOIN staff_external_duty_dates sed ON sed.staff_id=st.id
       GROUP BY st.id, u.username, st.dept, u.full_name, st.external_duty, st.external_duty_note`
    );
    const cleanJsonArray = (value) => {
      const parsed = typeof value === "string" ? JSON.parse(value) : value;
      return (parsed || []).filter(Boolean);
    };
    res.json({
      students: students.map(s => ({ ...s, arrear_exams: cleanJsonArray(s.arrear_exams) })),
      staff: staff.map(s => ({ ...s, external_dates: cleanJsonArray(s.external_dates) })),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ SETUP DATA ══════════ */
app.get("/setup-data", async (req, res) => {
  try {
    try { await db.query(`UPDATE exams SET status='finished' WHERE exam_date <= CURDATE() AND (status IS NULL OR status='upcoming')`); } catch (_) {}
    const [exams] = await db.query("SELECT * FROM exams ORDER BY exam_date DESC");
    const [buildings] = await db.query("SELECT * FROM buildings");
    const [deptMaps] = await db.query("SELECT exam_id, dept FROM exam_dept_map");
    const deptMapByExam = {};
    deptMaps.forEach(r => {
      if (!deptMapByExam[r.exam_id]) deptMapByExam[r.exam_id] = [];
      deptMapByExam[r.exam_id].push(r.dept);
    });
    res.json({ exams: exams.map(e => ({ ...e, depts: deptMapByExam[e.id] || [] })), buildings });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ ADD EXAM ══════════ */
app.post("/add-exam", async (req, res) => {
  const { exam_name, exam_date, subject_code, session, start_time, departments } = req.body;
  try {
    let examId;
    try {
      const [r] = await db.query(
        "INSERT INTO exams (exam_name,exam_date,subject_code,session,start_time,status) VALUES (?,?,?,?,?,'upcoming')",
        [exam_name, exam_date, subject_code||null, session||'FN', start_time||'10:00:00']
      );
      examId = r.insertId;
    } catch (_) {
      const [r] = await db.query("INSERT INTO exams (exam_name,exam_date) VALUES (?,?)", [exam_name, exam_date]);
      examId = r.insertId;
    }
    if (departments?.length) {
      for (const dept of departments)
        await db.query("INSERT IGNORE INTO exam_dept_map (exam_id,dept) VALUES (?,?)", [examId, dept]);
    }
    res.json({ message: "Exam added ✅", examId });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ UPDATE EXAM DEPT MAPPING ══════════ */
app.put("/exam-dept-map/:exam_id", async (req, res) => {
  const { exam_id } = req.params;
  const { departments } = req.body;
  try {
    await db.query("DELETE FROM exam_dept_map WHERE exam_id=?", [exam_id]);
    for (const dept of (departments||[]))
      await db.query("INSERT IGNORE INTO exam_dept_map (exam_id,dept) VALUES (?,?)", [exam_id, dept]);
    res.json({ message: "Dept mapping updated ✅" });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ DELETE EXAM ══════════ */
app.delete("/delete-exam/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await db.query("SET FOREIGN_KEY_CHECKS = 0");
    try { await db.query("DELETE FROM feedback WHERE exam_id=?", [id]); } catch (_) {}
    try { await db.query("DELETE FROM arrear_allotment WHERE exam_id=?", [id]); } catch (_) {}
    try { await db.query("DELETE FROM exam_dept_map WHERE exam_id=?", [id]); } catch (_) {}
    await db.query("DELETE FROM seating_allotment WHERE exam_id=?", [id]);
    await db.query("DELETE FROM duty_allotment WHERE exam_id=?", [id]);
    const [r] = await db.query("DELETE FROM exams WHERE id=?", [id]);
    await db.query("SET FOREIGN_KEY_CHECKS = 1");
    if (!r.affectedRows) return res.status(404).json({ error: "Exam not found" });
    res.json({ message: "Exam deleted ✅" });
  } catch (err) {
    await db.query("SET FOREIGN_KEY_CHECKS = 1");
    res.status(500).json({ error: err.message });
  }
});

/* ══════════ CAPACITY CHECK ══════════ */
app.post("/check-capacity", async (req, res) => {
  const { departments, building_ids, exam_id } = req.body;
  try {
    // Always count ALL students (both arrear and current) for capacity planning
    const [[{ totalStudents }]] = await db.query(
      "SELECT COUNT(*) as totalStudents FROM students WHERE dept IN (?)", [departments]);
    const [[{ totalSeats }]] = await db.query(
      "SELECT COALESCE(SUM(capacity),0) as totalSeats FROM classrooms WHERE building_id IN (?)", [building_ids]);
    const [[{ roomCount }]] = await db.query(
      "SELECT COUNT(*) as roomCount FROM classrooms WHERE building_id IN (?)", [building_ids]);
    let sameRoomWarning = false;
    if (exam_id) {
      const [exam] = await db.query("SELECT exam_date FROM exams WHERE id=?", [exam_id]);
      if (exam.length) {
        const [prev] = await db.query(
          `SELECT COUNT(*) as cnt FROM seating_allotment sa
           JOIN classrooms c ON sa.classroom_id=c.id JOIN exams e ON sa.exam_id=e.id
           WHERE c.building_id IN (?) AND DATE(e.exam_date)=DATE_SUB(?,INTERVAL 1 DAY)`,
          [building_ids, exam[0].exam_date]);
        sameRoomWarning = prev[0].cnt > 0;
      }
    }
    res.json({ totalSeats: parseInt(totalSeats), totalStudents: parseInt(totalStudents),
      roomCount: parseInt(roomCount), enough: totalSeats >= totalStudents,
      shortfall: Math.max(0, totalStudents - totalSeats), sameRoomWarning });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ STAFF CHECK ══════════ */
app.post("/check-staff", async (req, res) => {
  const { building_ids, departments, exam_id, exam_ids } = req.body;
  try {
    if (!building_ids?.length) return res.json({ availableStaff:0, requiredRooms:0, enough:false, shortfall:0, deptBreakdown:[] });
    const selectedExamIds = exam_ids?.length ? exam_ids : (exam_id ? [exam_id] : []);

    const [[{ requiredRooms }]] = await db.query(
      `SELECT COUNT(DISTINCT sa.classroom_id) as requiredRooms
       FROM seating_allotment sa
       JOIN classrooms c ON sa.classroom_id=c.id
       WHERE sa.exam_id IN (?) AND c.building_id IN (?)`,
      [selectedExamIds, building_ids]);

    let examDates = [];
    if (selectedExamIds.length) {
      const [dateRows] = await db.query("SELECT DISTINCT DATE(exam_date) AS exam_date FROM exams WHERE id IN (?)", [selectedExamIds]);
      examDates = dateRows.map(r => r.exam_date);
    }
    const externalFilter = examDates.length
      ? "NOT EXISTS (SELECT 1 FROM staff_external_duty_dates sed WHERE sed.staff_id=staff.id AND DATE(sed.duty_date) IN (?))"
      : "(external_duty=FALSE OR external_duty IS NULL)";

    let sq = `SELECT COUNT(*) as availableStaff FROM staff WHERE ${externalFilter}`;
    let sp = examDates.length ? [examDates] : [];
    if (departments?.length) { sq += " AND dept IN (?)"; sp.push(departments); }
    const [[{ availableStaff }]] = await db.query(sq, sp);
    const deptBreakdown = [];
    for (const dept of (departments||[])) {
      const [[{ cnt }]] = await db.query(
        `SELECT COUNT(*) as cnt FROM staff WHERE dept=? AND ${externalFilter}`,
        examDates.length ? [dept, examDates] : [dept]);
      const [[{ extCnt }]] = await db.query(
        examDates.length
          ? `SELECT COUNT(DISTINCT staff.id) as extCnt
             FROM staff
             JOIN staff_external_duty_dates sed ON sed.staff_id=staff.id
             WHERE staff.dept=? AND DATE(sed.duty_date) IN (?)`
          : "SELECT COUNT(*) as extCnt FROM staff WHERE dept=? AND external_duty=TRUE",
        examDates.length ? [dept, examDates] : [dept]);
      deptBreakdown.push({ dept, available: parseInt(cnt), external: parseInt(extCnt) });
    }
    res.json({ availableStaff: parseInt(availableStaff), requiredRooms: parseInt(requiredRooms),
      enough: availableStaff >= requiredRooms,
      shortfall: Math.max(0, requiredRooms - availableStaff), deptBreakdown });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ SMART ALLOT STUDENTS ══════════ */
app.post("/allot-smart", async (req, res) => {
  const { exam_allotments, building_ids, is_arrear } = req.body;
  if (!exam_allotments?.length) return res.status(400).json({ error: "No exam-dept allotments provided" });
  if (!building_ids?.length)    return res.status(400).json({ error: "No buildings selected" });
  try {
    const [rooms] = await db.query(
      `SELECT c.*, b.building_name FROM classrooms c JOIN buildings b ON c.building_id=b.id
       WHERE c.building_id IN (?) ORDER BY c.building_id, c.floor_name, c.room_no`, [building_ids]);
    if (!rooms.length) return res.status(400).json({ error: "No classrooms found" });

    const allExamIds = exam_allotments.map(e => e.exam_id);
    const [examDates] = await db.query("SELECT id, exam_date FROM exams WHERE id IN (?)", [allExamIds]);
    const firstExamDate = examDates[0]?.exam_date;
    const allDepts = exam_allotments.flatMap(e => e.departments);
    let excludeRoomIds = [];
    if (firstExamDate && allDepts.length) {
      const [used] = await db.query(
        `SELECT DISTINCT sa.classroom_id FROM seating_allotment sa
         JOIN exams e ON sa.exam_id=e.id JOIN students s ON sa.student_id=s.id
         WHERE s.dept IN (?) AND DATE(e.exam_date)=DATE_SUB(?,INTERVAL 1 DAY)`,
        [allDepts, firstExamDate]);
      excludeRoomIds = used.map(r => r.classroom_id);
    }
    const sortedRooms = [
      ...rooms.filter(r => !excludeRoomIds.includes(r.id)),
      ...rooms.filter(r => excludeRoomIds.includes(r.id)),
    ];

    const deptQueues = [];
    for (const ea of exam_allotments) {
      // Check if there are arrear students marked for this exam
      const [arrearCheck] = await db.query("SELECT 1 FROM arrear_allotment WHERE exam_id=? LIMIT 1", [ea.exam_id]);
      const hasArrear = arrearCheck.length > 0;

      for (const dept of ea.departments) {
        if (hasArrear) {
          // Get both arrear and current students separately
          const [arrearRows] = await db.query(
            "SELECT s.id, s.dept, s.reg_no, 1 as is_arrear FROM students s JOIN arrear_allotment aa ON aa.student_id=s.id WHERE aa.exam_id=? AND s.dept=? ORDER BY s.reg_no ASC",
            [ea.exam_id, dept]
          );
          if (arrearRows.length > 0) {
            deptQueues.push({
              dept, exam_id: ea.exam_id, is_arrear: true,
              students: arrearRows.map(r => ({ id: r.id, dept: r.dept, exam_id: ea.exam_id, is_arrear: true })),
              ptr: 0
            });
          }

          const [currentRows] = await db.query(
            "SELECT s.id, s.dept, s.reg_no, 0 as is_arrear FROM students s WHERE s.dept=? AND NOT EXISTS (SELECT 1 FROM arrear_allotment aa WHERE aa.student_id=s.id AND aa.exam_id=?) ORDER BY s.reg_no ASC",
            [dept, ea.exam_id]
          );
          if (currentRows.length > 0) {
            deptQueues.push({
              dept, exam_id: ea.exam_id, is_arrear: false,
              students: currentRows.map(r => ({ id: r.id, dept: r.dept, exam_id: ea.exam_id, is_arrear: false })),
              ptr: 0
            });
          }
        } else {
          // No arrear students, use all students for this department
          const [rows] = await db.query(
            "SELECT s.id, s.dept, s.reg_no FROM students s WHERE s.dept=? ORDER BY s.reg_no ASC",
            [dept]
          );
          if (rows.length > 0) {
            deptQueues.push({
              dept, exam_id: ea.exam_id, is_arrear: false,
              students: rows.map(r => ({ id: r.id, dept: r.dept, exam_id: ea.exam_id, is_arrear: false })),
              ptr: 0
            });
          }
        }
      }
      await db.query("DELETE FROM exam_dept_map WHERE exam_id=?", [ea.exam_id]);
      for (const dept of ea.departments)
        await db.query("INSERT IGNORE INTO exam_dept_map (exam_id,dept) VALUES (?,?)", [ea.exam_id, dept]);
    }
    if (!deptQueues.length) return res.status(400).json({ error: "No students found for selected departments" });

    for (const ea of exam_allotments)
      await db.query("DELETE FROM seating_allotment WHERE exam_id=?", [ea.exam_id]);

    const hasStudents = (dq) => dq.ptr < dq.students.length;
    const fillCol = (size, primaryDq, fallbackDq) => {
      const col = [];
      while (col.length < size && primaryDq && hasStudents(primaryDq)) col.push(primaryDq.students[primaryDq.ptr++]);
      if (col.length < size && fallbackDq && hasStudents(fallbackDq))
        while (col.length < size && hasStudents(fallbackDq)) col.push(fallbackDq.students[fallbackDq.ptr++]);
      return col;
    };

    let totalAllotted = 0, roomsUsed = 0;

    for (const room of sortedRooms) {
      // Find leftmost queue with students
      let leftDqIdx = -1;
      for (let i = 0; i < deptQueues.length; i++) {
        if (hasStudents(deptQueues[i])) { leftDqIdx = i; break; }
      }
      if (leftDqIdx === -1) break;

      const leftDq = deptQueues[leftDqIdx];
      const cap = room.capacity, left = Math.floor(cap / 2), right = cap - left;

      // Try to find a different department for right side
      let rightDqIdx = -1;
      for (let i = leftDqIdx + 1; i < deptQueues.length; i++) {
        if (hasStudents(deptQueues[i]) && deptQueues[i].dept !== leftDq.dept) {
          rightDqIdx = i; break;
        }
      }

      // If no different dept, try same dept but different arrear status
      if (rightDqIdx === -1) {
        for (let i = leftDqIdx + 1; i < deptQueues.length; i++) {
          if (hasStudents(deptQueues[i]) && deptQueues[i].dept === leftDq.dept && deptQueues[i].is_arrear !== leftDq.is_arrear) {
            rightDqIdx = i; break;
          }
        }
      }

      // If still no right queue, use same queue
      if (rightDqIdx === -1) rightDqIdx = leftDqIdx;

      const rightDq = deptQueues[rightDqIdx];
      const leftFallback = rightDqIdx !== leftDqIdx ? rightDq : null;

      // Find additional fallback if needed
      let fallback2Idx = -1;
      for (let i = 0; i < deptQueues.length; i++) {
        if (i !== leftDqIdx && i !== rightDqIdx && hasStudents(deptQueues[i])) {
          fallback2Idx = i; break;
        }
      }

      const leftCol = fillCol(left, leftDq, leftFallback || (fallback2Idx !== -1 ? deptQueues[fallback2Idx] : null));
      const rightCol = fillCol(right, rightDq, fallback2Idx !== -1 && fallback2Idx !== rightDqIdx ? deptQueues[fallback2Idx] : leftFallback);
      
      if (leftCol.length === 0 && rightCol.length === 0) break;
      roomsUsed++;
      for (let i = 0; i < leftCol.length; i++) {
        const s = leftCol[i];
        await db.query("INSERT IGNORE INTO seating_allotment (student_id,classroom_id,exam_id,seat_no) VALUES (?,?,?,?)",
          [s.id, room.id, s.exam_id, `S${i + 1}`]);
        totalAllotted++;
      }
      for (let i = 0; i < rightCol.length; i++) {
        const s = rightCol[i];
        await db.query("INSERT IGNORE INTO seating_allotment (student_id,classroom_id,exam_id,seat_no) VALUES (?,?,?,?)",
          [s.id, room.id, s.exam_id, `S${left + i + 1}`]);
        totalAllotted++;
      }
    }
    const prevNote = excludeRoomIds.length ? ` (yesterday's rooms avoided)` : "";
    res.json({ message: `Allotment Done ✅ — ${totalAllotted} students in ${roomsUsed} rooms${prevNote}` });
  } catch (err) {
    console.error("allot-smart:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ══════════ GET EXAMS ON SAME DATE+SESSION ══════════ */
app.get("/exams-same-session/:exam_id", async (req, res) => {
  const { exam_id } = req.params;
  try {
    const [base] = await db.query("SELECT exam_date, session FROM exams WHERE id=?", [exam_id]);
    if (!base.length) return res.status(404).json({ error: "Exam not found" });
    const { exam_date, session } = base[0];
    const [exams] = await db.query(
      `SELECT id, exam_name, subject_code, session, start_time FROM exams
       WHERE DATE(exam_date)=DATE(?) AND session=? ORDER BY id`, [exam_date, session]);
    const result = [];
    for (const e of exams) {
      const [[{ roomCount }]] = await db.query(
        `SELECT COUNT(DISTINCT classroom_id) as roomCount FROM seating_allotment WHERE exam_id=?`, [e.id]);
      const [[{ studentCount }]] = await db.query(
        `SELECT COUNT(*) as studentCount FROM seating_allotment WHERE exam_id=?`, [e.id]);
      result.push({ ...e, roomCount: parseInt(roomCount), studentCount: parseInt(studentCount) });
    }
    res.json({ date: exam_date, session, exams: result });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ ALLOT STAFF — INTERLEAVED BY DEPT ══════════ */
app.post("/allot-staff", async (req, res) => {
  const { exam_id, exam_ids, building_ids, departments } = req.body;
  const allExamIds = exam_ids?.length ? exam_ids : (exam_id ? [exam_id] : []);
  if (!allExamIds.length) return res.status(400).json({ error: "No exam selected" });
  try {
    const [allRoomsWithStudents] = await db.query(
      `SELECT DISTINCT sa.classroom_id, c.id, c.room_no, c.floor_name, b.building_name,
              c.building_id, sa.exam_id
       FROM seating_allotment sa
       JOIN classrooms c ON sa.classroom_id=c.id
       JOIN buildings b ON c.building_id=b.id
       WHERE sa.exam_id IN (?)
       ORDER BY b.building_name, c.floor_name, c.room_no`, [allExamIds]);
    if (!allRoomsWithStudents.length)
      return res.status(400).json({ error: "No rooms have students for the selected exams. Allot students first." });

    const roomMap = new Map();
    for (const r of allRoomsWithStudents)
      if (!roomMap.has(r.classroom_id)) roomMap.set(r.classroom_id, r);
    const activeRooms = [...roomMap.values()].sort((a, b) =>
      a.building_name.localeCompare(b.building_name) ||
      a.floor_name.localeCompare(b.floor_name) ||
      a.room_no.localeCompare(b.room_no));

    const [dateRows] = await db.query("SELECT DISTINCT DATE(exam_date) AS exam_date FROM exams WHERE id IN (?)", [allExamIds]);
    const examDates = dateRows.map(r => r.exam_date);
    let sq = `SELECT id, dept FROM staff
              WHERE NOT EXISTS (
                SELECT 1 FROM staff_external_duty_dates sed
                WHERE sed.staff_id=staff.id AND DATE(sed.duty_date) IN (?)
              )`;
    let sp = [examDates];
    if (departments?.length) { sq += " AND dept IN (?)"; sp.push(departments); }
    sq += " ORDER BY dept, id";
    const [rawStaff] = await db.query(sq, sp);
    if (!rawStaff.length) return res.status(400).json({ error: "No available staff from selected department" });

    /* Round-robin interleave by dept */
    const byDept = {};
    for (const s of rawStaff) {
      if (!byDept[s.dept]) byDept[s.dept] = [];
      byDept[s.dept].push(s);
    }
    const deptQueues = Object.values(byDept);
    const staff = [];
    const maxLen = Math.max(...deptQueues.map(q => q.length));
    for (let i = 0; i < maxLen; i++)
      for (const q of deptQueues)
        if (i < q.length) staff.push(q[i]);

    await db.query("DELETE FROM duty_allotment WHERE exam_id IN (?)", [allExamIds]);

    let staffIdx = 0, assigned = 0;
    for (const room of activeRooms) {
      if (staffIdx >= staff.length) break;
      await db.query("INSERT IGNORE INTO duty_allotment (staff_id,classroom_id,exam_id) VALUES (?,?,?)",
        [staff[staffIdx].id, room.classroom_id, room.exam_id]);
      staffIdx++; assigned++;
    }
    const unassigned = activeRooms.length - assigned;
    const examNames = allExamIds.length > 1 ? `${allExamIds.length} exams` : "this exam";
    const msg = unassigned > 0
      ? `Staff Allotted ✅ — ${assigned}/${activeRooms.length} rooms for ${examNames} (${unassigned} need more staff)`
      : `Staff Allotted ✅ — ${assigned} rooms across ${examNames} (all depts interleaved)`;
    res.json({ message: msg, assigned, totalRooms: activeRooms.length, unassigned });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ GET BUILDINGS FROM ALLOTMENT ══════════ */
app.get("/allotment-buildings/:exam_id", async (req, res) => {
  const { exam_id } = req.params;
  try {
    const [rows] = await db.query(
      `SELECT DISTINCT c.building_id FROM seating_allotment sa
       JOIN classrooms c ON sa.classroom_id=c.id WHERE sa.exam_id=?`, [exam_id]);
    res.json({ building_ids: rows.map(r => r.building_id) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ ALLOTMENT DETAILS ══════════ */
app.get("/allotment-details/:exam_id", async (req, res) => {
  const { exam_id } = req.params;
  try {
    const [seating] = await db.query(
      `SELECT u.full_name, s.reg_no, s.dept, sa.seat_no,
              c.room_no, c.floor_name, b.building_name,
              e.exam_name, e.exam_date, e.subject_code, e.session, e.start_time
       FROM seating_allotment sa
       JOIN students s ON sa.student_id=s.id JOIN users u ON s.user_id=u.id
       JOIN classrooms c ON sa.classroom_id=c.id JOIN buildings b ON c.building_id=b.id
       JOIN exams e ON sa.exam_id=e.id
       WHERE sa.exam_id=?
       ORDER BY b.building_name, c.floor_name, c.room_no, CAST(SUBSTRING(sa.seat_no,2) AS UNSIGNED)`,
      [exam_id]);
    const [duty] = await db.query(
      `SELECT u.full_name AS staff_name, st.dept AS staff_dept,
              c.room_no, c.floor_name, b.building_name,
              e.exam_name, e.exam_date, e.subject_code, e.session, e.start_time
       FROM duty_allotment da
       JOIN staff st ON da.staff_id=st.id JOIN users u ON st.user_id=u.id
       JOIN classrooms c ON da.classroom_id=c.id JOIN buildings b ON c.building_id=b.id
       JOIN exams e ON da.exam_id=e.id
       WHERE da.exam_id=?
       ORDER BY b.building_name, c.floor_name, c.room_no`, [exam_id]);
    res.json({ seating, duty });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ ALLOTMENT DETAILS BY DATE ══════════ */
app.get("/allotment-by-date/:date", async (req, res) => {
  const { date } = req.params;
  try {
    const [seating] = await db.query(
      `SELECT u.full_name, s.reg_no, s.dept, sa.seat_no,
              c.room_no, c.floor_name, b.building_name,
              e.id AS exam_id, e.exam_name, e.exam_date, e.subject_code, e.session, e.start_time
       FROM seating_allotment sa
       JOIN students s ON sa.student_id=s.id JOIN users u ON s.user_id=u.id
       JOIN classrooms c ON sa.classroom_id=c.id JOIN buildings b ON c.building_id=b.id
       JOIN exams e ON sa.exam_id=e.id
       WHERE DATE(e.exam_date)=?
       ORDER BY e.session, b.building_name, c.floor_name, c.room_no, CAST(SUBSTRING(sa.seat_no,2) AS UNSIGNED)`,
      [date]);
    const [duty] = await db.query(
      `SELECT u.full_name AS staff_name, st.dept AS staff_dept,
              c.room_no, c.floor_name, b.building_name,
              e.id AS exam_id, e.exam_name, e.exam_date, e.subject_code, e.session, e.start_time
       FROM duty_allotment da
       JOIN staff st ON da.staff_id=st.id JOIN users u ON st.user_id=u.id
       JOIN classrooms c ON da.classroom_id=c.id JOIN buildings b ON c.building_id=b.id
       JOIN exams e ON da.exam_id=e.id
       WHERE DATE(e.exam_date)=?
       ORDER BY e.session, b.building_name, c.floor_name, c.room_no`, [date]);
    res.json({ seating, duty });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ MARK ARREAR ══════════ */
app.post("/mark-arrear", async (req, res) => {
  const { reg_nos, exam_id, is_arrear } = req.body;
  try {
    if (!exam_id) return res.status(400).json({ error: "Select arrear exam first" });
    for (const reg of reg_nos) {
      const [students] = await db.query("SELECT id FROM students WHERE reg_no=?", [reg]);
      if (!students.length) continue;
      if (is_arrear) {
        await db.query("INSERT IGNORE INTO arrear_allotment (student_id, exam_id) VALUES (?,?)", [students[0].id, exam_id]);
      } else {
        await db.query("DELETE FROM arrear_allotment WHERE student_id=? AND exam_id=?", [students[0].id, exam_id]);
      }
      await db.query(
        "UPDATE students SET is_arrear = EXISTS (SELECT 1 FROM arrear_allotment WHERE student_id=?) WHERE id=?",
        [students[0].id, students[0].id]
      );
    }
    res.json({ message: `${reg_nos.length} students updated` });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ TOGGLE EXTERNAL DUTY ══════════ */
app.patch("/staff/:id/external-duty", async (req, res) => {
  const { id } = req.params;
  const { external_duty, external_duty_note, duty_date } = req.body;
  try {
    if (duty_date) {
      if (external_duty) {
        await db.query(
          `INSERT INTO staff_external_duty_dates (staff_id, duty_date, note)
           VALUES (?,?,?)
           ON DUPLICATE KEY UPDATE note=VALUES(note)`,
          [id, duty_date, external_duty_note || null]
        );
      } else {
        await db.query("DELETE FROM staff_external_duty_dates WHERE staff_id=? AND duty_date=?", [id, duty_date]);
      }
      await db.query(
        `UPDATE staff
         SET external_duty = EXISTS (SELECT 1 FROM staff_external_duty_dates WHERE staff_id=?),
             external_duty_note = (
               SELECT note FROM staff_external_duty_dates
               WHERE staff_id=? ORDER BY duty_date DESC LIMIT 1
             )
         WHERE id=?`,
        [id, id, id]
      );
    } else {
      await db.query("UPDATE staff SET external_duty=?, external_duty_note=? WHERE id=?",
        [external_duty, external_duty_note||null, id]);
    }
    res.json({ message: "Updated ✅" });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ FEEDBACK ══════════ */
app.post("/api/feedback", async (req, res) => {
  const { student_user_id, exam_id, water_facility, air_facility, seating_comfort, cleanliness, comments } = req.body;
  try {
    const [sr] = await db.query("SELECT id FROM students WHERE user_id=?", [student_user_id]);
    if (!sr.length) return res.status(404).json({ error: "Student not found" });
    const [ex] = await db.query("SELECT id FROM feedback WHERE student_id=? AND exam_id=?", [sr[0].id, exam_id]);
    if (ex.length) return res.status(409).json({ error: "already submitted" });
    await db.query(
      `INSERT INTO feedback (student_id,exam_id,water_facility,air_facility,seating_comfort,cleanliness,comments)
       VALUES (?,?,?,?,?,?,?)`,
      [sr[0].id, exam_id, water_facility, air_facility, seating_comfort, cleanliness, comments||null]);
    res.json({ message: "Feedback submitted ✅" });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/feedback/analytics/:exam_id", async (req, res) => {
  const { exam_id } = req.params;
  try {
    const [[{ total }]] = await db.query("SELECT COUNT(*) as total FROM feedback WHERE exam_id=?", [exam_id]);
    const cats = ["water_facility","air_facility","seating_comfort","cleanliness"];
    const counts = {};
    for (const cat of cats) {
      const [rows] = await db.query(
        `SELECT ${cat} as rating, COUNT(*) as cnt FROM feedback WHERE exam_id=? GROUP BY ${cat}`, [exam_id]);
      counts[cat] = { excellent:0, good:0, average:0, poor:0 };
      rows.forEach(r => { if (r.rating) counts[cat][r.rating] = parseInt(r.cnt); });
    }
    const [comments] = await db.query(
      `SELECT f.comments FROM feedback f
       WHERE f.exam_id=? AND f.comments IS NOT NULL AND f.comments!='' ORDER BY f.id DESC`, [exam_id]);
    res.json({ total, counts, comments });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ DATABASE SCHEMA ══════════ */
app.get("/db-schema", async (req, res) => {
  try {
    const [tables] = await db.query(`
      SELECT TABLE_NAME, TABLE_ROWS, TABLE_COMMENT
      FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME`);
    const schema = [];
    for (const t of tables) {
      const [cols] = await db.query(`
        SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY, COLUMN_DEFAULT, EXTRA, COLUMN_COMMENT
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION`, [t.TABLE_NAME]);
      const [fks] = await db.query(`
        SELECT COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND REFERENCED_TABLE_NAME IS NOT NULL`, [t.TABLE_NAME]);
      const [[{cnt}]] = await db.query(`SELECT COUNT(*) as cnt FROM \`${t.TABLE_NAME}\``).catch(()=>[[{cnt:0}]]);
      schema.push({ table: t.TABLE_NAME, rowCount: parseInt(cnt)||0, columns: cols, foreignKeys: fks });
    }
    res.json({ schema });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ PAGINATED STUDENT DATA ══════════ */
app.get("/data/students", async (req, res) => {
  const { page=1, limit=50, dept="", search="" } = req.query;
  const offset = (parseInt(page)-1) * parseInt(limit);
  try {
    let where = "WHERE 1=1"; const params = [];
    if (dept)   { where += " AND s.dept=?"; params.push(dept); }
    if (search) { where += " AND (s.reg_no LIKE ? OR u.full_name LIKE ?)"; params.push(`%${search}%`,`%${search}%`); }
    const [[{total}]] = await db.query(
      `SELECT COUNT(*) as total FROM students s JOIN users u ON s.user_id=u.id ${where}`, params);
    const [rows] = await db.query(
      `SELECT s.id, s.reg_no, s.dept, s.is_arrear, u.full_name, u.username
       FROM students s JOIN users u ON s.user_id=u.id
       ${where} ORDER BY s.dept, s.reg_no LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);
    res.json({ rows, total: parseInt(total), page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ══════════ PAGINATED STAFF DATA ══════════ */
app.get("/data/staff", async (req, res) => {
  const { page=1, limit=50, dept="", search="" } = req.query;
  const offset = (parseInt(page)-1) * parseInt(limit);
  try {
    let where = "WHERE 1=1"; const params = [];
    if (dept)   { where += " AND st.dept=?"; params.push(dept); }
    if (search) { where += " AND (u.username LIKE ? OR u.full_name LIKE ?)"; params.push(`%${search}%`,`%${search}%`); }
    const [[{total}]] = await db.query(
      `SELECT COUNT(*) as total FROM staff st JOIN users u ON st.user_id=u.id ${where}`, params);
    const [rows] = await db.query(
      `SELECT st.id, st.dept, st.external_duty, st.external_duty_note, u.full_name, u.username
       FROM staff st JOIN users u ON st.user_id=u.id
       ${where} ORDER BY st.dept, u.username LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);
    res.json({ rows, total: parseInt(total), page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.listen(5000, () => console.log("Server running ✅")); 


