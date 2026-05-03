import db from "./config/db.js";
import bcrypt from "bcrypt";

const departments120 = ["CSE","IT","EEE","ECE","CIVIL"];
const departments60 = ["MECH","AUTO","BIOTECH","PHARMA","PETRO"];

const generateDOB = () => {
  const year = 2003;
  const month = Math.floor(Math.random()*12)+1;
  const day = Math.floor(Math.random()*28)+1;
  return `${year}-${month}-${day}`;
};

const generateStudents = async () => {

  let userId = 1;

  // 🔹 120 students dept
  for (let dept of departments120) {
    for (let i = 1; i <= 120; i++) {

      const regNo = `${dept.toLowerCase()}${String(i).padStart(3,'0')}`;
      const dob = generateDOB();
      const hashed = await bcrypt.hash(dob,10);

      const [user] = await db.query(
        "INSERT INTO users (username,password,role,full_name) VALUES (?,?,?,?)",
        [regNo, hashed, "student", `${dept} Student ${i}`]
      );

      await db.query(
        "INSERT INTO students (user_id,reg_no,dept,year) VALUES (?,?,?,?)",
        [user.insertId, regNo, dept, 3]
      );
    }
  }

  // 🔹 60 students dept
  for (let dept of departments60) {
    for (let i = 1; i <= 60; i++) {

      const regNo = `${dept.toLowerCase()}${String(i).padStart(3,'0')}`;
      const dob = generateDOB();
      const hashed = await bcrypt.hash(dob,10);

      const [user] = await db.query(
        "INSERT INTO users (username,password,role,full_name) VALUES (?,?,?,?)",
        [regNo, hashed, "student", `${dept} Student ${i}`]
      );

      await db.query(
        "INSERT INTO students (user_id,reg_no,dept,year) VALUES (?,?,?,?)",
        [user.insertId, regNo, dept, 3]
      );
    }
  }

  console.log("✅ Students inserted");
};

const generateStaff = async () => {

  let staffCount = 1;
  const allDepartments = [...departments120, ...departments60];

  for (let dept of allDepartments) {

    for (let i = 1; i <= 15; i++) {

      const staffId = `staff${staffCount}`;
      const dob = generateDOB();
      const hashed = await bcrypt.hash(dob,10);

      const [user] = await db.query(
        "INSERT INTO users (username,password,role,full_name) VALUES (?,?,?,?)",
        [staffId, hashed, "staff", `${dept} Staff ${i}`]
      );

      await db.query(
        "INSERT INTO staff (user_id,dept) VALUES (?,?)",
        [user.insertId, dept]
      );

      staffCount++;
    }
  }

  console.log("✅ Staff inserted");
};

const run = async () => {
  await generateStudents();
  await generateStaff();
  process.exit();
};

run();