import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const fmt     = (d) => d ? new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}) : "—";
const fmtTime = (t) => { if(!t)return""; const[h,m]=t.split(":"); const hr=parseInt(h); return `${hr%12||12}:${m} ${hr>=12?"PM":"AM"}`; };
const sessionFull = (s) => s==="FN"?"Forenoon (FN)  ·  10:00 AM – 1:00 PM" : s==="AN"?"Afternoon (AN)  ·  2:00 PM – 5:00 PM" : s||"";
const isExamDone = (examDate) => { const d = new Date(examDate); d.setHours(23,59,59); return d < new Date(); };

function CountdownTimer({ targetDate, startTime }) {
  const [diff, setDiff] = useState(null);
  useEffect(() => {
    const target = new Date(`${targetDate.split("T")[0]}T${startTime||"10:00:00"}`);
    target.setMinutes(target.getMinutes() - 30);
    const tick = () => { const ms = target - new Date(); setDiff(ms <= 0 ? 0 : ms); };
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, [targetDate, startTime]);
  if (diff === null || diff === 0) return null;
  const totalSec = Math.floor(diff / 1000);
  const days=Math.floor(totalSec/86400), hours=Math.floor((totalSec%86400)/3600), mins=Math.floor((totalSec%3600)/60), secs=totalSec%60;
  return (
    <div style={{background:"linear-gradient(135deg,#fffbeb,#fef3c7)",border:"2px solid #fcd34d",borderRadius:14,padding:"16px 18px",marginTop:14,boxShadow:"0 4px 16px rgba(251,191,36,.2)"}}>
      <div style={{fontSize:12,color:"#d97706",fontWeight:800,textTransform:"uppercase",letterSpacing:".07em",marginBottom:12,display:"flex",alignItems:"center",gap:6}}>
        <span>🔒</span> Seat details visible in
      </div>
      <div style={{display:"flex",gap:10}}>
        {[{v:days,l:"Days"},{v:hours,l:"Hrs"},{v:mins,l:"Min"},{v:secs,l:"Sec"}].map(x=>(
          <div key={x.l} style={{textAlign:"center",background:"#fff",border:"2px solid #fde68a",borderRadius:10,padding:"10px 14px",minWidth:54,flex:1,boxShadow:"0 2px 8px rgba(0,0,0,.06)"}}>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:22,fontWeight:800,color:"#b45309",lineHeight:1}}>{String(x.v).padStart(2,"0")}</div>
            <div style={{fontSize:10,color:"#92400e",marginTop:4,fontWeight:700,letterSpacing:".04em"}}>{x.l}</div>
          </div>
        ))}
      </div>
      <div style={{fontSize:12,color:"#92400e",marginTop:10,fontWeight:500}}>Seat details will be revealed 30 minutes before your exam.</div>
    </div>
  );
}

const StudentDashboard = () => {
  const [allotments, setAllotments] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState("");
  const navigate = useNavigate();

  const token  = localStorage.getItem("token");
  const userId = localStorage.getItem("userId");
  const name   = localStorage.getItem("name") || "Student";

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/student/dashboard/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAllotments(Array.isArray(res.data) ? res.data : res.data ? [res.data] : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard");
    } finally { setLoading(false); }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .sd-root {
          font-family: 'Plus Jakarta Sans', sans-serif;
          min-height: 100vh;
          position: relative;
          overflow-x: hidden;
          padding-bottom: 60px;
        }

        /* ── BACKGROUND ── */
        .sd-bg {
          position: fixed; inset: 0; z-index: 0;
          background: linear-gradient(
            145deg,
            #ecfdf5 0%,
            #f0fdf4 20%,
            #fffbeb 45%,
            #fef9c3 65%,
            #f0f9ff 85%,
            #e0f2fe 100%
          );
        }
        .sd-blob {
          position: fixed; border-radius: 50%;
          filter: blur(90px); opacity: 0.5; z-index: 0; pointer-events: none;
        }
        .sd-blob-1 { width:480px;height:480px;background:radial-gradient(circle,#34d399,#10b981); top:-100px;left:-100px; }
        .sd-blob-2 { width:420px;height:420px;background:radial-gradient(circle,#fbbf24,#f59e0b); bottom:0;right:-80px; }
        .sd-blob-3 { width:320px;height:320px;background:radial-gradient(circle,#38bdf8,#0ea5e9); top:40%;left:30%; }

        /* ── HERO ── */
        .sd-hero {
          position: relative; z-index: 1;
          background: linear-gradient(135deg, #059669 0%, #10b981 40%, #0891b2 100%);
          padding: 44px 28px 68px;
          overflow: hidden;
        }
        .sd-hero::before {
          content:'';position:absolute;inset:0;
          background:url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='0.07' fill-rule='evenodd'%3E%3Ccircle cx='20' cy='20' r='3'/%3E%3C/g%3E%3C/svg%3E");
        }
        .sd-hero-inner {
          position:relative;z-index:1;
          display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:16px;
          max-width:1100px;margin:0 auto;
        }
        .sd-hero h1 { font-size:clamp(22px,3.5vw,32px);font-weight:800;color:#fff;letter-spacing:-.02em;margin-bottom:5px; }
        .sd-hero p  { font-size:14px;color:rgba(255,255,255,.8);font-weight:500; }
        .sd-fb-btn {
          display:inline-flex;align-items:center;gap:8px;
          padding:13px 26px;border-radius:14px;border:none;
          background:#fff;color:#059669;
          font-family:'Plus Jakarta Sans',sans-serif;font-size:14px;font-weight:800;
          cursor:pointer;transition:all .2s;
          box-shadow:0 4px 18px rgba(0,0,0,.15);
          flex-shrink:0;
        }
        .sd-fb-btn:hover { transform:translateY(-2px);box-shadow:0 8px 28px rgba(0,0,0,.2); }

        /* ── FLOATING STATS ── */
        .sd-stats-wrap {
          position:relative;z-index:2;
          max-width:1100px;margin:-30px auto 0;padding:0 24px;
        }
        .sd-stats {
          background:#fff;border-radius:18px;padding:18px 24px;
          box-shadow:0 8px 40px rgba(0,0,0,.1);
          display:flex;gap:0;
        }
        .sd-stat {
          flex:1;text-align:center;padding:6px 12px;
          border-right:1.5px solid #f1f5f9;
        }
        .sd-stat:last-child { border-right:none; }
        .sd-stat .sv { font-size:22px;font-weight:800;color:#0f172a;font-family:'DM Mono',monospace; }
        .sd-stat .sk { font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.06em;margin-top:2px;font-weight:700; }

        /* ── MAIN CONTENT ── */
        .sd-main {
          position:relative;z-index:1;
          max-width:1100px;margin:28px auto 0;padding:0 24px;
        }
        .sd-section-label {
          font-size:11px;font-weight:800;color:#64748b;text-transform:uppercase;
          letter-spacing:.09em;margin-bottom:14px;display:flex;align-items:center;gap:8px;
        }
        .sd-section-label::after {
          content:'';flex:1;height:1.5px;background:linear-gradient(90deg,#e2e8f0,transparent);
        }

        .cards-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px; }

        /* ── EXAM CARD ── */
        .ec {
          background:#fff;
          border:1.5px solid #e2e8f0;
          border-radius:16px;
          overflow:hidden;
          transition:border-color .2s,transform .2s,box-shadow .2s;
          box-shadow:0 2px 10px rgba(0,0,0,.05);
        }
        .ec:hover { border-color:#10b981;transform:translateY(-3px);box-shadow:0 10px 30px rgba(0,0,0,.09); }

        .ec-top { padding:14px 16px 12px;border-bottom:1.5px solid #f1f5f9; }
        .ec-top .et { font-size:15px;font-weight:800;color:#0f172a;margin-bottom:7px;letter-spacing:-.01em; }
        .ec-badges { display:flex;flex-wrap:wrap;gap:5px; }
        .badge {
          display:inline-flex;align-items:center;gap:4px;
          padding:4px 9px;border-radius:20px;font-size:10px;font-weight:700;
        }
        .badge-date { background:#ecfdf5;color:#059669;border:1px solid #6ee7b7; }
        .badge-code { background:#f5f3ff;color:#6d28d9;border:1px solid #ddd6fe; }
        .badge-fn   { background:#ecfdf5;color:#059669;border:1px solid #6ee7b7; }
        .badge-an   { background:#fffbeb;color:#b45309;border:1px solid #fde68a; }

        .ec-body { padding:12px 16px;display:flex;flex-direction:column;gap:9px; }
        .info-row { display:flex;align-items:flex-start;gap:9px; }
        .info-icon {
          width:32px;height:32px;border-radius:9px;
          display:flex;align-items:center;justify-content:center;
          font-size:15px;flex-shrink:0;
        }
        .ic-b{background:#ecfdf5;} .ic-g{background:#f0fdf4;} .ic-a{background:#fffbeb;} .ic-p{background:#f5f3ff;}
        .info-label { font-size:9px;color:#94a3b8;text-transform:uppercase;letter-spacing:.07em;margin-bottom:2px;font-weight:700; }
        .info-value { font-size:13px;font-weight:700;color:#0f172a; }

        .seat-badge {
          display:inline-flex;align-items:center;
          background:linear-gradient(135deg,#ecfdf5,#d1fae5);
          border:2px solid #6ee7b7;border-radius:10px;
          padding:7px 14px;gap:10px;margin-top:3px;
          box-shadow:0 3px 10px rgba(16,185,129,.15);
        }
        .seat-badge .sn { font-family:'DM Mono',monospace;font-size:22px;font-weight:800;color:#059669; }
        .seat-badge .sl { font-size:10px;color:#064e3b;text-transform:uppercase;font-weight:700;letter-spacing:.04em; }

        .ec-footer { padding:10px 16px;border-top:1.5px solid #f1f5f9;background:#fafafa; }
        .fb-pill {
          width:100%;padding:8px;border-radius:9px;
          border:2px solid #e2e8f0;background:#fff;color:#475569;
          font-family:'Plus Jakarta Sans',sans-serif;font-size:12px;font-weight:700;
          cursor:pointer;transition:all .2s;
          display:flex;align-items:center;justify-content:center;gap:6px;
        }
        .fb-pill:hover { border-color:#10b981;color:#059669;background:#ecfdf5; }

        .center-state {
          display:flex;flex-direction:column;align-items:center;justify-content:center;
          min-height:50vh;gap:14px;color:#94a3b8;
        }
        .center-state .icon { font-size:56px; }
      `}</style>

      <div className="sd-root">
        <div className="sd-bg" />
        <div className="sd-blob sd-blob-1" />
        <div className="sd-blob sd-blob-2" />
        <div className="sd-blob sd-blob-3" />

        {/* Hero */}
        <div className="sd-hero">
          <div className="sd-hero-inner">
            <div>
              <h1>🎓 Welcome, {name.split(" ")[0]}</h1>
              <p>Your upcoming exam seating allotments</p>
            </div>
            <button className="sd-fb-btn" onClick={() => navigate("/feedback")}>📝 Submit Feedback</button>
          </div>
        </div>

        {/* Floating stats */}
        <div className="sd-stats-wrap">
          <div className="sd-stats">
            {[
              {sv: allotments.length,                             sk: "Total Exams"},
              {sv: allotments.filter(a => !isExamDone(a.exam_date)).length, sk: "Upcoming"},
              {sv: allotments.filter(a => isExamDone(a.exam_date)).length,  sk: "Completed"},
              {sv: allotments.filter(a => { const vis = a.is_visible==1||a.is_visible===true; return !isExamDone(a.exam_date)&&vis; }).length, sk: "Seat Visible"},
            ].map(s => (
              <div className="sd-stat" key={s.sk}>
                <div className="sv">{s.sv}</div>
                <div className="sk">{s.sk}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="sd-main">
          {loading && <div className="center-state"><div className="icon">⏳</div><div style={{fontSize:16,fontWeight:600}}>Loading your allotments…</div></div>}
          {!loading && error && <div className="center-state"><div className="icon">⚠️</div><div style={{fontSize:16,fontWeight:600,color:"#dc2626"}}>{error}</div></div>}
          {!loading && !error && !allotments.length && (
            <div className="center-state">
              <div className="icon">🪑</div>
              <div style={{fontWeight:800,color:"#475569",fontSize:18}}>No allotment yet</div>
              <div style={{fontSize:14,textAlign:"center",color:"#94a3b8",fontWeight:500}}>
                You haven't been allotted to any exam yet.<br />Check back after admin completes allotment.
              </div>
            </div>
          )}

          {!loading && !error && allotments.length > 0 && (
            <>
              <div className="sd-section-label">Your Exam Allotments</div>
              <div className="cards-grid">
                {allotments.map((item, idx) => {
                  const visible = item.is_visible == 1 || item.is_visible === true;
                  const done = isExamDone(item.exam_date);
                  return (
                    <div className="ec" key={idx}>
                      <div className="ec-top" style={{background: done ? "linear-gradient(135deg,#ecfdf5,#d1fae5)" : visible ? "linear-gradient(135deg,#f0f9ff,#e0f2fe)" : "linear-gradient(135deg,#fffbeb,#fef9c3)"}}>
                        {done && (
                          <div style={{display:"inline-flex",alignItems:"center",gap:4,background:"#059669",color:"#fff",fontSize:10,fontWeight:800,padding:"3px 10px",borderRadius:20,marginBottom:8,letterSpacing:".04em",boxShadow:"0 2px 8px rgba(5,150,105,.3)"}}>✅ EXAM COMPLETED</div>
                        )}
                        <div className="et">{item.exam_name || "Exam"}</div>
                        <div className="ec-badges">
                          <span className="badge badge-date">📅 {fmt(item.exam_date)}</span>
                          {item.subject_code && <span className="badge badge-code">📘 {item.subject_code}</span>}
                          <span className={`badge ${item.session === "AN" ? "badge-an" : "badge-fn"}`}>
                            {item.session === "FN" ? "☀️ FN  10AM–1PM" : "🌤️ AN  2PM–5PM"}
                          </span>
                        </div>
                      </div>

                      {done ? (
                        <div className="ec-body">
                          <div style={{textAlign:"center",padding:"12px 8px"}}>
                            <div style={{fontSize:36,marginBottom:8}}>🎓</div>
                            <div style={{fontSize:14,fontWeight:800,color:"#059669",marginBottom:4}}>Exam Completed</div>
                            <div style={{fontSize:12,color:"#64748b",fontWeight:500}}>Conducted on {fmt(item.exam_date)}</div>
                            {item.seat_no && <div style={{marginTop:8,fontSize:13,color:"#475569",fontWeight:600}}>Seat <span style={{fontFamily:"monospace",color:"#2563eb",fontWeight:800}}>{item.seat_no}</span> · Room {item.room_no}</div>}
                          </div>
                        </div>
                      ) : visible ? (
                        <div className="ec-body">
                          <div className="info-row">
                            <div className="info-icon ic-p">👤</div>
                            <div><div className="info-label">Student</div><div className="info-value">{item.student_name || name}</div></div>
                          </div>
                          <div className="info-row">
                            <div className="info-icon ic-b">📘</div>
                            <div><div className="info-label">Subject</div><div className="info-value">{item.exam_name}{item.subject_code ? ` · ${item.subject_code}` : ""}</div></div>
                          </div>
                          <div className="info-row">
                            <div className="info-icon ic-b">🏢</div>
                            <div><div className="info-label">Building</div><div className="info-value">{item.building_name}</div></div>
                          </div>
                          <div className="info-row">
                            <div className="info-icon ic-a">📍</div>
                            <div><div className="info-label">Floor & Room</div><div className="info-value">{item.floor_name} · Room {item.room_no}</div></div>
                          </div>
                          <div className="info-row">
                            <div className="info-icon ic-g">🪑</div>
                            <div>
                              <div className="info-label">Your Seat</div>
                              <div className="seat-badge"><span className="sn">{item.seat_no}</span><span className="sl">Your Seat</span></div>
                            </div>
                          </div>
                          <div className="info-row">
                            <div className="info-icon ic-p">🎓</div>
                            <div><div className="info-label">Register No.</div><div className="info-value">{item.reg_no}</div></div>
                          </div>
                          <div className="info-row">
                            <div className="info-icon" style={{background:"#f0fdfa"}}>⏰</div>
                            <div><div className="info-label">Session</div><div className="info-value" style={{fontSize:14}}>{sessionFull(item.session)}</div></div>
                          </div>
                        </div>
                      ) : (
                        <div className="ec-body">
                          <div style={{textAlign:"center",padding:"8px 0"}}>
                            <div style={{fontSize:36,marginBottom:6}}>🔒</div>
                            <div style={{fontSize:12,color:"#64748b",fontWeight:500,marginBottom:4}}>Seat details will be revealed 30 minutes before your exam</div>
                            <CountdownTimer targetDate={item.exam_date} startTime={item.start_time} />
                          </div>
                        </div>
                      )}

                      <div className="ec-footer">
                        <button className="fb-pill" onClick={() => navigate("/feedback")}>📝 Submit Feedback</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default StudentDashboard;
