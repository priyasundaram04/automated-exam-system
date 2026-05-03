import React, { useState, useEffect } from "react";
import axios from "axios";

const CATEGORIES = [
  { key: "water_facility",   label: "Water Facility",    icon: "💧", desc: "Availability and quality of drinking water", accent: "#0ea5e9", bg: "#f0f9ff" },
  { key: "air_facility",     label: "Air / Ventilation",  icon: "🌬️", desc: "Air conditioning, fans, ventilation",        accent: "#6366f1", bg: "#eef2ff" },
  { key: "seating_comfort",  label: "Seating Comfort",    icon: "🪑", desc: "Chair and desk comfort during exam",         accent: "#f59e0b", bg: "#fffbeb" },
  { key: "cleanliness",      label: "Cleanliness",        icon: "🧹", desc: "Hall and washroom cleanliness",              accent: "#10b981", bg: "#ecfdf5" },
];

const OPTIONS = [
  { value: "excellent", label: "Excellent", color: "#16a34a", bg: "#dcfce7", border: "#86efac", emoji: "😍" },
  { value: "good",      label: "Good",      color: "#2563eb", bg: "#dbeafe", border: "#93c5fd", emoji: "😊" },
  { value: "average",   label: "Average",   color: "#d97706", bg: "#fef3c7", border: "#fcd34d", emoji: "😐" },
  { value: "poor",      label: "Poor",      color: "#dc2626", bg: "#fee2e2", border: "#fca5a5", emoji: "😟" },
];

const FeedbackForm = () => {
  const [exams, setExams]       = useState([]);
  const [examId, setExamId]     = useState("");
  const [ratings, setRatings]   = useState({});
  const [comments, setComments] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [alreadyDone, setAlreadyDone] = useState(false);

  const userId = localStorage.getItem("userId");
  const token  = localStorage.getItem("token");

  useEffect(() => {
    axios.get("http://localhost:5000/setup-data")
      .then((r) => setExams(r.data.exams || []))
      .catch(() => {});
  }, []);

  const setRating = (cat, val) => setRatings((r) => ({ ...r, [cat]: val }));
  const allRated  = CATEGORIES.every((c) => ratings[c.key]);
  const progress  = (Object.keys(ratings).length / CATEGORIES.length) * 100;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!examId) { setError("Please select an exam"); return; }
    if (!allRated) { setError("Please rate all categories"); return; }
    setError(""); setLoading(true);
    try {
      await axios.post("http://localhost:5000/api/feedback", {
        student_user_id: userId,
        exam_id: examId,
        ...ratings,
        comments,
      }, { headers: { Authorization: `Bearer ${token}` } });
      setSubmitted(true);
    } catch (err) {
      const msg = err.response?.data?.error || "";
      if (msg.includes("already")) setAlreadyDone(true);
      else setError(msg || "Failed to submit feedback");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";

  if (submitted) return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .fb-done-root {
          font-family: 'Plus Jakarta Sans', sans-serif;
          min-height: 100vh;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 30%, #f093fb 60%, #f5576c 100%);
          display: flex; align-items: center; justify-content: center;
          padding: 24px;
        }
        .fb-done-card {
          background: #fff;
          border-radius: 28px;
          padding: 64px 56px;
          text-align: center;
          max-width: 440px;
          width: 100%;
          box-shadow: 0 40px 80px rgba(0,0,0,0.25);
        }
        .fb-done-card .tick { font-size: 72px; margin-bottom: 24px; display: block; }
        .fb-done-card h2 { font-size: 28px; font-weight: 800; color: #0f172a; margin-bottom: 12px; }
        .fb-done-card p  { font-size: 15px; color: #64748b; line-height: 1.7; font-weight: 500; }
      `}</style>
      <div className="fb-done-root">
        <div className="fb-done-card">
          <span className="tick">✅</span>
          <h2>Feedback Submitted!</h2>
          <p>Thank you for your valuable feedback.<br />Your responses help us improve exam facilities.</p>
        </div>
      </div>
    </>
  );

  if (alreadyDone) return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .fb-done-root {
          font-family: 'Plus Jakarta Sans', sans-serif;
          min-height: 100vh;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 30%, #f093fb 60%, #f5576c 100%);
          display: flex; align-items: center; justify-content: center;
          padding: 24px;
        }
        .fb-done-card {
          background: #fff;
          border-radius: 28px;
          padding: 64px 56px;
          text-align: center;
          max-width: 440px;
          width: 100%;
          box-shadow: 0 40px 80px rgba(0,0,0,0.25);
        }
        .fb-done-card .tick { font-size: 72px; margin-bottom: 24px; display: block; }
        .fb-done-card h2 { font-size: 28px; font-weight: 800; color: #0f172a; margin-bottom: 12px; }
        .fb-done-card p  { font-size: 15px; color: #64748b; line-height: 1.7; font-weight: 500; }
      `}</style>
      <div className="fb-done-root">
        <div className="fb-done-card">
          <span className="tick">📋</span>
          <h2>Already Submitted</h2>
          <p>You've already submitted feedback for this exam.<br />Only one submission per exam is allowed.</p>
        </div>
      </div>
    </>
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .fb-root {
          font-family: 'Plus Jakarta Sans', sans-serif;
          min-height: 100vh;
          position: relative;
          overflow-x: hidden;
          padding: 0 0 80px 0;
        }

        /* ── BRIGHT GRADIENT BACKGROUND ── */
        .fb-bg {
          position: fixed;
          inset: 0;
          z-index: 0;
          background: linear-gradient(
            160deg,
            #e0f2fe 0%,
            #f0f9ff 15%,
            #faf5ff 35%,
            #fdf2f8 55%,
            #fff7ed 75%,
            #f0fdf4 100%
          );
        }

        /* decorative blobs */
        .fb-blob {
          position: fixed;
          border-radius: 50%;
          filter: blur(80px);
          opacity: 0.55;
          z-index: 0;
          pointer-events: none;
        }
        .fb-blob-1 {
          width: 520px; height: 520px;
          background: radial-gradient(circle, #a78bfa, #818cf8);
          top: -120px; right: -80px;
        }
        .fb-blob-2 {
          width: 400px; height: 400px;
          background: radial-gradient(circle, #34d399, #06b6d4);
          bottom: 80px; left: -100px;
        }
        .fb-blob-3 {
          width: 300px; height: 300px;
          background: radial-gradient(circle, #fbbf24, #f472b6);
          top: 40%; right: 10%;
        }

        /* ── HERO HEADER ── */
        .fb-hero {
          position: relative;
          z-index: 1;
          background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #db2777 100%);
          padding: 52px 24px 72px;
          text-align: center;
          overflow: hidden;
        }
        .fb-hero::before {
          content: '';
          position: absolute;
          inset: 0;
          background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
        }
        .fb-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(255,255,255,0.18);
          border: 1px solid rgba(255,255,255,0.3);
          border-radius: 50px;
          padding: 6px 16px;
          margin-bottom: 18px;
          font-size: 12px;
          font-weight: 700;
          color: rgba(255,255,255,0.9);
          letter-spacing: .06em;
          text-transform: uppercase;
          backdrop-filter: blur(8px);
        }
        .fb-hero h1 {
          font-size: clamp(26px, 4vw, 40px);
          font-weight: 800;
          color: #fff;
          margin-bottom: 10px;
          text-shadow: 0 2px 20px rgba(0,0,0,0.2);
          letter-spacing: -.02em;
        }
        .fb-hero p {
          font-size: 15px;
          color: rgba(255,255,255,0.8);
          font-weight: 500;
          max-width: 460px;
          margin: 0 auto;
          line-height: 1.6;
        }

        /* ── PROGRESS BAR (floating below hero) ── */
        .fb-progress-wrap {
          position: relative;
          z-index: 2;
          max-width: 720px;
          margin: -28px auto 0;
          padding: 0 20px;
        }
        .fb-progress-card {
          background: #fff;
          border-radius: 20px;
          padding: 18px 24px;
          box-shadow: 0 8px 40px rgba(0,0,0,0.12);
          display: flex;
          align-items: center;
          gap: 18px;
        }
        .fb-progress-label {
          font-size: 13px;
          font-weight: 700;
          color: #64748b;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .fb-progress-track {
          flex: 1;
          height: 8px;
          background: #f1f5f9;
          border-radius: 8px;
          overflow: hidden;
        }
        .fb-progress-fill {
          height: 100%;
          border-radius: 8px;
          background: linear-gradient(90deg, #4f46e5, #db2777);
          transition: width .4s cubic-bezier(.4,0,.2,1);
        }
        .fb-progress-pct {
          font-size: 14px;
          font-weight: 800;
          color: #4f46e5;
          white-space: nowrap;
          flex-shrink: 0;
          font-variant-numeric: tabular-nums;
          min-width: 36px;
          text-align: right;
        }

        /* ── MAIN CONTENT ── */
        .fb-body {
          position: relative;
          z-index: 1;
          max-width: 720px;
          margin: 28px auto 0;
          padding: 0 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        /* ── EXAM SELECTOR CARD ── */
        .fb-select-card {
          background: #fff;
          border-radius: 20px;
          padding: 24px 28px;
          box-shadow: 0 4px 24px rgba(0,0,0,0.08);
          border: 1.5px solid #e2e8f0;
        }
        .fb-select-card label {
          font-size: 11px;
          font-weight: 800;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: .09em;
          display: block;
          margin-bottom: 10px;
        }
        .fb-select {
          width: 100%;
          background: #f8fafc;
          border: 2px solid #e2e8f0;
          border-radius: 12px;
          padding: 13px 40px 13px 16px;
          color: #0f172a;
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 14px;
          font-weight: 600;
          outline: none;
          appearance: none;
          cursor: pointer;
          transition: border-color .2s, box-shadow .2s;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2364748b' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 14px center;
        }
        .fb-select:focus {
          border-color: #4f46e5;
          box-shadow: 0 0 0 3px rgba(79,70,229,.12);
          background-color: #fff;
        }

        /* ── CATEGORY CARD ── */
        .fb-cat-card {
          background: #fff;
          border-radius: 20px;
          padding: 24px 28px;
          box-shadow: 0 4px 24px rgba(0,0,0,0.07);
          border: 1.5px solid #e2e8f0;
          transition: box-shadow .2s, transform .2s;
        }
        .fb-cat-card:hover {
          box-shadow: 0 8px 36px rgba(0,0,0,0.11);
          transform: translateY(-2px);
        }
        .fb-cat-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
          gap: 12px;
        }
        .fb-cat-info {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .fb-cat-icon {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          flex-shrink: 0;
          border: 2px solid transparent;
        }
        .fb-cat-name {
          font-size: 15px;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -.01em;
        }
        .fb-cat-desc {
          font-size: 12px;
          color: #94a3b8;
          margin-top: 3px;
          font-weight: 500;
        }
        .fb-cat-tick {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 13px;
          font-weight: 800;
          flex-shrink: 0;
          transition: all .2s;
        }

        /* ── OPTION BUTTONS ── */
        .fb-options {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
        }
        @media (max-width: 560px) {
          .fb-options { grid-template-columns: repeat(2, 1fr); }
        }
        .fb-opt {
          padding: 14px 8px 12px;
          border-radius: 14px;
          border: 2px solid #e2e8f0;
          background: #f8fafc;
          cursor: pointer;
          text-align: center;
          transition: all .18s cubic-bezier(.4,0,.2,1);
          font-family: 'Plus Jakarta Sans', sans-serif;
          position: relative;
          overflow: hidden;
        }
        .fb-opt:hover {
          transform: translateY(-3px);
          box-shadow: 0 6px 20px rgba(0,0,0,0.1);
        }
        .fb-opt-emoji {
          font-size: 26px;
          display: block;
          margin-bottom: 6px;
          transition: transform .2s;
        }
        .fb-opt:hover .fb-opt-emoji {
          transform: scale(1.18);
        }
        .fb-opt-lbl {
          font-size: 12px;
          font-weight: 700;
          color: #64748b;
          display: block;
          transition: color .18s;
        }
        .fb-opt.selected {
          transform: translateY(-3px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.12);
        }
        .fb-opt-check {
          position: absolute;
          top: 6px;
          right: 6px;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 9px;
          font-weight: 900;
          color: #fff;
          opacity: 0;
          transform: scale(0);
          transition: all .2s;
        }
        .fb-opt.selected .fb-opt-check {
          opacity: 1;
          transform: scale(1);
        }

        /* ── COMMENTS CARD ── */
        .fb-comments-card {
          background: #fff;
          border-radius: 20px;
          padding: 24px 28px;
          box-shadow: 0 4px 24px rgba(0,0,0,0.07);
          border: 1.5px solid #e2e8f0;
        }
        .fb-comments-card label {
          font-size: 11px;
          font-weight: 800;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: .09em;
          display: block;
          margin-bottom: 10px;
        }
        .fb-textarea {
          width: 100%;
          background: #f8fafc;
          border: 2px solid #e2e8f0;
          border-radius: 12px;
          padding: 14px 16px;
          color: #0f172a;
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 14px;
          font-weight: 500;
          outline: none;
          resize: vertical;
          min-height: 110px;
          transition: border-color .2s, box-shadow .2s;
          line-height: 1.6;
        }
        .fb-textarea:focus {
          border-color: #4f46e5;
          box-shadow: 0 0 0 3px rgba(79,70,229,.1);
          background: #fff;
        }
        .fb-textarea::placeholder { color: #cbd5e1; }

        /* ── ERROR ── */
        .fb-error {
          background: #fef2f2;
          border: 2px solid #fecaca;
          border-radius: 12px;
          padding: 12px 16px;
          font-size: 14px;
          color: #dc2626;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        /* ── SUBMIT BUTTON ── */
        .fb-submit-wrap {
          position: relative;
        }
        .fb-submit {
          width: 100%;
          padding: 16px 24px;
          border: none;
          border-radius: 16px;
          background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #db2777 100%);
          color: #fff;
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 16px;
          font-weight: 800;
          cursor: pointer;
          transition: all .22s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          box-shadow: 0 8px 28px rgba(79,70,229,.45);
          letter-spacing: -.01em;
        }
        .fb-submit:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 14px 40px rgba(79,70,229,.55);
          filter: brightness(1.06);
        }
        .fb-submit:disabled {
          opacity: .5;
          cursor: not-allowed;
          transform: none;
          filter: none;
        }
        .fb-submit-hint {
          text-align: center;
          margin-top: 10px;
          font-size: 12px;
          color: #94a3b8;
          font-weight: 500;
        }

        /* spinner */
        .spin {
          width: 18px;
          height: 18px;
          border: 2.5px solid rgba(255,255,255,.35);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin .65s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── STEP INDICATOR ── */
        .fb-steps {
          display: flex;
          gap: 8px;
          justify-content: center;
          margin-bottom: 4px;
        }
        .fb-step-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #e2e8f0;
          transition: all .3s;
        }
        .fb-step-dot.done {
          background: linear-gradient(135deg, #4f46e5, #db2777);
          transform: scale(1.2);
        }

        @media (max-width: 560px) {
          .fb-hero { padding: 40px 20px 60px; }
          .fb-cat-card, .fb-select-card, .fb-comments-card { padding: 20px; }
        }
      `}</style>

      <div className="fb-root">
        {/* Background */}
        <div className="fb-bg" />
        <div className="fb-blob fb-blob-1" />
        <div className="fb-blob fb-blob-2" />
        <div className="fb-blob fb-blob-3" />

        {/* Hero Header */}
        <div className="fb-hero">
          <div className="fb-hero-badge">📝 Exam Feedback System</div>
          <h1>Share Your Experience</h1>
          <p>Rate your exam facility to help us create a better environment for all students at BIT Campus.</p>
        </div>

        {/* Progress floating card */}
        <div className="fb-progress-wrap">
          <div className="fb-progress-card">
            <span className="fb-progress-label">Your Progress</span>
            <div className="fb-progress-track">
              <div className="fb-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <span className="fb-progress-pct">{Math.round(progress)}%</span>
          </div>
        </div>

        <div className="fb-body">
          {/* Step dots */}
          <div className="fb-steps">
            {[0,1,2,3,4].map(i => (
              <div key={i} className={`fb-step-dot ${i === 0 ? (examId ? 'done' : '') : Object.keys(ratings).length >= i ? 'done' : ''}`} />
            ))}
          </div>

          {/* Exam Selector */}
          <div className="fb-select-card">
            <label>Step 1 — Select Your Exam</label>
            <select
              className="fb-select"
              value={examId}
              onChange={(e) => { setExamId(e.target.value); setError(""); }}
            >
              <option value="">— Choose the exam you appeared for —</option>
              {exams.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.exam_name} · {formatDate(e.exam_date)}
                </option>
              ))}
            </select>
          </div>

          {/* Category Ratings */}
          {CATEGORIES.map((cat, catIdx) => {
            const selected = ratings[cat.key];
            const selectedOpt = OPTIONS.find(o => o.value === selected);
            return (
              <div className="fb-cat-card" key={cat.key}>
                <div className="fb-cat-head">
                  <div className="fb-cat-info">
                    <div className="fb-cat-icon" style={{ background: cat.bg, border: `2px solid ${cat.accent}33` }}>
                      {cat.icon}
                    </div>
                    <div>
                      <div className="fb-cat-name">{cat.label}</div>
                      <div className="fb-cat-desc">{cat.desc}</div>
                    </div>
                  </div>
                  <div
                    className="fb-cat-tick"
                    style={{
                      background: selected ? selectedOpt?.bg : '#f1f5f9',
                      border: `2px solid ${selected ? selectedOpt?.border : '#e2e8f0'}`,
                    }}
                  >
                    {selected ? <span style={{ color: selectedOpt?.color, fontSize: 13 }}>✓</span> : <span style={{ color: '#cbd5e1', fontSize: 11 }}>{catIdx + 2}</span>}
                  </div>
                </div>

                <div className="fb-options">
                  {OPTIONS.map((opt) => {
                    const isSel = selected === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        className={`fb-opt${isSel ? ' selected' : ''}`}
                        style={isSel ? {
                          borderColor: opt.border,
                          background: opt.bg,
                          boxShadow: `0 8px 24px ${opt.color}22`,
                        } : {}}
                        onClick={() => setRating(cat.key, opt.value)}
                      >
                        <span
                          className="fb-opt-check"
                          style={{ background: opt.color }}
                        >✓</span>
                        <span className="fb-opt-emoji">{opt.emoji}</span>
                        <span
                          className="fb-opt-lbl"
                          style={isSel ? { color: opt.color, fontWeight: 800 } : {}}
                        >
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Comments */}
          <div className="fb-comments-card">
            <label>💬 Additional Comments (optional)</label>
            <textarea
              className="fb-textarea"
              placeholder="Share any specific feedback, suggestions, or concerns about the exam experience…"
              value={comments}
              onChange={(e) => setComments(e.target.value)}
            />
          </div>

          {/* Error */}
          {error && (
            <div className="fb-error">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <div className="fb-submit-wrap">
            <button
              className="fb-submit"
              onClick={handleSubmit}
              disabled={loading || !allRated || !examId}
            >
              {loading
                ? <><div className="spin" /> Submitting your feedback…</>
                : <>Submit Feedback <span style={{ fontSize: 18 }}>→</span></>
              }
            </button>
            <p className="fb-submit-hint">
              {!examId ? '← Select an exam first' : !allRated ? `Rate ${CATEGORIES.length - Object.keys(ratings).length} more categor${CATEGORIES.length - Object.keys(ratings).length === 1 ? 'y' : 'ies'} to submit` : 'All categories rated — ready to submit!'}
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default FeedbackForm;