import React from "react";
import { useNavigate } from "react-router-dom";
import campusBg from "../assets/campus.jpg";

const Welcome = () => {
  const navigate = useNavigate();

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Libre+Baskerville:ital,wght@0,700;1,700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { overflow: hidden; }

        .wp-root {
          font-family: 'Inter', sans-serif;
          width: 100vw; height: 100vh;
          position: relative;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          overflow: hidden;
        }

        /* ── BACKGROUND ── */
        .wp-bg {
          position: absolute; inset: 0; z-index: 0;
          background-image: url(${campusBg});
          background-size: cover;
          background-position: center 40%;
          background-repeat: no-repeat;
          /* lighter filter so photo is clearly visible */
          filter: brightness(0.72) saturate(1.05);
        }
        /* subtle gradient only at very bottom and top */
        .wp-bg::after {
          content: '';
          position: absolute; inset: 0;
          background: linear-gradient(
            to bottom,
            rgba(0,0,0,0.35) 0%,
            rgba(0,0,0,0.08) 35%,
            rgba(0,0,0,0.08) 60%,
            rgba(0,0,0,0.65) 100%
          );
        }

        /* ── CONTENT ── */
        .wp-content {
          position: relative; z-index: 1;
          text-align: center;
          padding: 0 24px;
          animation: fadeUp 0.9s ease both;
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(28px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .wp-badge {
          display: inline-flex; align-items: center; gap: 10px;
          background: rgba(255,255,255,0.15);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.3);
          border-radius: 50px;
          padding: 8px 18px 8px 10px;
          margin-bottom: 28px;
        }
        .wp-badge-dot {
          width: 28px; height: 28px; border-radius: 50%;
          background: linear-gradient(135deg,#1d4ed8,#7c3aed);
          display: flex; align-items: center; justify-content: center;
          font-size: 14px;
        }
        .wp-badge span {
          font-size: 12px; font-weight: 600; color: #fff;
          letter-spacing: .04em;
        }

        .wp-title {
          font-family: 'Libre Baskerville', serif;
          font-size: clamp(32px, 5.5vw, 68px);
          font-weight: 700; line-height: 1.1;
          color: #fff;
          text-shadow: 0 4px 32px rgba(0,0,0,0.4);
          margin-bottom: 10px;
        }
        .wp-title em {
          font-style: italic; color: #93c5fd;
        }

        .wp-subtitle {
          font-size: clamp(14px, 1.6vw, 18px);
          color: rgba(255,255,255,0.75);
          font-weight: 400; line-height: 1.6;
          max-width: 560px; margin: 0 auto 40px;
        }

        /* ── ROLE CARDS ── */
        .wp-roles {
          display: flex; gap: 16px; justify-content: center;
          flex-wrap: wrap; margin-bottom: 32px;
        }
        .wp-role-card {
          background: rgba(255,255,255,0.12);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255,255,255,0.25);
          border-radius: 16px;
          padding: 22px 28px;
          cursor: pointer;
          transition: all 0.22s ease;
          min-width: 140px;
          text-align: center;
          color: #fff;
          font-family: 'Inter', sans-serif;
        }
        .wp-role-card:hover {
          background: rgba(255,255,255,0.22);
          border-color: rgba(255,255,255,0.5);
          transform: translateY(-4px);
          box-shadow: 0 12px 40px rgba(0,0,0,0.3);
        }
        .wp-role-card .rc-icon { font-size: 32px; margin-bottom: 10px; display: block; }
        .wp-role-card .rc-label { font-size: 13px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; margin-bottom: 4px; }
        .wp-role-card .rc-desc  { font-size: 11px; color: rgba(255,255,255,0.6); }

        .wp-role-card.student:hover { background: rgba(37,99,235,0.35); border-color: #60a5fa; }
        .wp-role-card.staff:hover   { background: rgba(5,150,105,0.35);  border-color: #34d399; }
        .wp-role-card.admin:hover   { background: rgba(124,58,237,0.35); border-color: #a78bfa; }

        /* ── BOTTOM STRIP ── */
        .wp-bottom {
          position: absolute; bottom: 0; left: 0; right: 0; z-index: 1;
          display: flex; justify-content: space-between; align-items: center;
          padding: 16px 40px;
          background: rgba(0,0,0,0.45);
          backdrop-filter: blur(8px);
          border-top: 1px solid rgba(255,255,255,0.08);
        }
        .wp-bottom .copy { font-size: 12px; color: rgba(255,255,255,0.4); }
        .wp-stats { display: flex; gap: 32px; }
        .wp-stat { text-align: center; }
        .wp-stat .sv { font-size: 18px; font-weight: 800; color: #fff; }
        .wp-stat .sk { font-size: 10px; color: rgba(255,255,255,0.4); text-transform: uppercase; letter-spacing: .08em; }
      `}</style>

      <div className="wp-root">
        <div className="wp-bg" />

        <div className="wp-content">
          <div className="wp-badge">
            <div className="wp-badge-dot">🎓</div>
            <span>Anna University · BIT Campus, Tiruchirappalli</span>
          </div>

          <div className="wp-title">
            Automated <em>Exam</em><br />Management System
          </div>

          <p className="wp-subtitle">
            Streamlined seating allotment, staff duty assignment and
            real-time feedback collection — all in one place.
          </p>

          <div className="wp-roles">
            <div className="wp-role-card student" onClick={() => navigate("/login?role=student")}>
              <span className="rc-icon">🎓</span>
              <div className="rc-label">Student</div>
              <div className="rc-desc">View seat & exam details</div>
            </div>
            <div className="wp-role-card staff" onClick={() => navigate("/login?role=staff")}>
              <span className="rc-icon">👨‍🏫</span>
              <div className="rc-label">Staff</div>
              <div className="rc-desc">View duty allotments</div>
            </div>
            <div className="wp-role-card admin" onClick={() => navigate("/login?role=admin")}>
              <span className="rc-icon">🛡️</span>
              <div className="rc-label">Admin</div>
              <div className="rc-desc">Manage & analyse</div>
            </div>
          </div>
        </div>

        <div className="wp-bottom">
          <span className="copy">© {new Date().getFullYear()} UCE, BIT Campus · All rights reserved</span>
          <div className="wp-stats">
            <div className="wp-stat"><div className="sv">900+</div><div className="sk">Students</div></div>
            <div className="wp-stat"><div className="sv">150</div><div className="sk">Staff</div></div>
            <div className="wp-stat"><div className="sv">45</div><div className="sk">Classrooms</div></div>
            <div className="wp-stat"><div className="sv">10</div><div className="sk">Departments</div></div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Welcome;

