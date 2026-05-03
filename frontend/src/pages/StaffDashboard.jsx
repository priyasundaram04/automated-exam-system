import React, { useEffect, useState } from "react";
import axios from "axios";

const fmt = (d) => d ? new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}) : "—";
const sessionFull = (s) => s==="FN"?"Forenoon (FN)  ·  10:00 AM – 1:00 PM" : s==="AN"?"Afternoon (AN)  ·  2:00 PM – 5:00 PM" : s||"";
const sessionBadge = (s) => s==="FN"?"☀️ FN  10AM–1PM" : "🌤️ AN  2PM–5PM";
const isExamDone = (examDate) => { const d = new Date(examDate); d.setHours(23,59,59,999); return d < new Date(); };

function CountdownTimer({ targetDate, startTime }) {
  const [diff, setDiff] = useState(null);
  useEffect(() => {
    const target = new Date(`${targetDate.split("T")[0]}T${startTime||"10:00:00"}`);
    target.setDate(target.getDate() - 1);
    const tick = () => { const ms = target - new Date(); setDiff(ms <= 0 ? 0 : ms); };
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, [targetDate, startTime]);
  if (diff === null || diff === 0) return null;
  const s = Math.floor(diff/1000);
  const days=Math.floor(s/86400), hours=Math.floor((s%86400)/3600), mins=Math.floor((s%3600)/60), secs=s%60;
  return (
    <div style={{background:"linear-gradient(135deg,#fffbeb,#fef3c7)",border:"2px solid #fcd34d",borderRadius:12,padding:"12px 14px",marginTop:10,boxShadow:"0 4px 16px rgba(251,191,36,.2)"}}>
      <div style={{fontSize:11,color:"#d97706",fontWeight:800,textTransform:"uppercase",letterSpacing:".07em",marginBottom:9,display:"flex",alignItems:"center",gap:5}}>
        <span>🔒</span> Room details visible in
      </div>
      <div style={{display:"flex",gap:7}}>
        {[{v:days,l:"Days"},{v:hours,l:"Hrs"},{v:mins,l:"Min"},{v:secs,l:"Sec"}].map(x=>(
          <div key={x.l} style={{textAlign:"center",background:"#fff",border:"2px solid #fde68a",borderRadius:9,padding:"7px 10px",minWidth:46,flex:1,boxShadow:"0 2px 8px rgba(0,0,0,.06)"}}>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:18,fontWeight:800,color:"#b45309",lineHeight:1}}>{String(x.v).padStart(2,"0")}</div>
            <div style={{fontSize:9,color:"#92400e",marginTop:3,fontWeight:700,letterSpacing:".04em"}}>{x.l}</div>
          </div>
        ))}
      </div>
      <div style={{fontSize:11,color:"#92400e",marginTop:8,fontWeight:500}}>Room details revealed 1 day before your exam.</div>
    </div>
  );
}

const StaffDashboard = () => {
  const [duties, setDuties]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  const token  = localStorage.getItem("token");
  const userId = localStorage.getItem("userId");
  const name   = localStorage.getItem("name") || "Staff";

  useEffect(() => { fetchDuty(); }, []);

  const fetchDuty = async () => {
    try {
      const res = await axios.get(
        `http://localhost:5000/api/staff/dashboard/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDuties(Array.isArray(res.data) ? res.data : res.data ? [res.data] : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard");
    } finally { setLoading(false); }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .sf-root {
          font-family: 'Plus Jakarta Sans', sans-serif;
          min-height: 100vh;
          position: relative;
          overflow-x: hidden;
          padding-bottom: 60px;
        }

        /* ── BACKGROUND ── */
        .sf-bg {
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
        .sf-blob {
          position: fixed; border-radius: 50%;
          filter: blur(90px); opacity: 0.5; z-index: 0; pointer-events: none;
        }
        .sf-blob-1 { width:480px;height:480px;background:radial-gradient(circle,#34d399,#10b981); top:-100px;left:-100px; }
        .sf-blob-2 { width:420px;height:420px;background:radial-gradient(circle,#fbbf24,#f59e0b); bottom:0;right:-80px; }
        .sf-blob-3 { width:320px;height:320px;background:radial-gradient(circle,#38bdf8,#0ea5e9); top:40%;left:30%; }

        /* ── HERO ── */
        .sf-hero {
          position: relative; z-index: 1;
          background: linear-gradient(135deg, #059669 0%, #10b981 40%, #0891b2 100%);
          padding: 36px 28px 60px;
          overflow: hidden;
        }
        .sf-hero::before {
          content:'';position:absolute;inset:0;
          background:url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='0.07' fill-rule='evenodd'%3E%3Ccircle cx='20' cy='20' r='3'/%3E%3C/g%3E%3C/svg%3E");
        }
        .sf-hero-inner {
          position:relative;z-index:1;
          display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:12px;
          max-width:1100px;margin:0 auto;
        }
        .sf-hero h1 { font-size:clamp(20px,3vw,28px);font-weight:800;color:#fff;letter-spacing:-.02em;margin-bottom:4px; }
        .sf-hero p  { font-size:13px;color:rgba(255,255,255,.8);font-weight:500; }

        /* ── FLOATING STATS ── */
        .sf-stats-wrap {
          position:relative;z-index:2;
          max-width:1100px;margin:-26px auto 0;padding:0 24px;
        }
        .sf-stats {
          background:#fff;border-radius:16px;padding:14px 20px;
          box-shadow:0 8px 40px rgba(0,0,0,.1);
          display:flex;gap:0;
        }
        .sf-stat {
          flex:1;text-align:center;padding:4px 10px;
          border-right:1.5px solid #f1f5f9;
        }
        .sf-stat:last-child { border-right:none; }
        .sf-stat .sv { font-size:20px;font-weight:800;color:#0f172a;font-family:'DM Mono',monospace; }
        .sf-stat .sk { font-size:9px;color:#94a3b8;text-transform:uppercase;letter-spacing:.06em;margin-top:2px;font-weight:700; }

        /* ── MAIN ── */
        .sf-main {
          position:relative;z-index:1;
          max-width:1100px;margin:24px auto 0;padding:0 24px;
        }
        .sf-section-label {
          font-size:11px;font-weight:800;color:#64748b;text-transform:uppercase;
          letter-spacing:.09em;margin-bottom:12px;display:flex;align-items:center;gap:8px;
        }
        .sf-section-label::after {
          content:'';flex:1;height:1.5px;background:linear-gradient(90deg,#e2e8f0,transparent);
        }

        .cards-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px; }

        /* ── DUTY CARD (compact) ── */
        .dc {
          background:#fff;
          border:1.5px solid #e2e8f0;
          border-radius:16px;
          overflow:hidden;
          transition:border-color .2s,transform .2s,box-shadow .2s;
          box-shadow:0 2px 10px rgba(0,0,0,.05);
        }
        .dc:hover { border-color:#10b981;transform:translateY(-3px);box-shadow:0 10px 30px rgba(0,0,0,.09); }

        .dc-top { padding:14px 16px 12px;border-bottom:1.5px solid #f1f5f9; }
        .dc-top .dt { font-size:15px;font-weight:800;color:#0f172a;margin-bottom:7px;letter-spacing:-.01em; }
        .dc-badges { display:flex;flex-wrap:wrap;gap:5px; }
        .badge {
          display:inline-flex;align-items:center;gap:3px;
          padding:4px 9px;border-radius:20px;font-size:10px;font-weight:700;
        }
        .badge-date { background:#ecfdf5;color:#059669;border:1px solid #6ee7b7; }
        .badge-code { background:#f5f3ff;color:#6d28d9;border:1px solid #ddd6fe; }
        .badge-fn   { background:#ecfdf5;color:#059669;border:1px solid #6ee7b7; }
        .badge-an   { background:#fffbeb;color:#b45309;border:1px solid #fde68a; }

        .dc-body { padding:12px 16px;display:flex;flex-direction:column;gap:9px; }

        .info-row { display:flex;align-items:flex-start;gap:9px; }
        .info-icon {
          width:32px;height:32px;border-radius:9px;
          display:flex;align-items:center;justify-content:center;
          font-size:15px;flex-shrink:0;
        }
        .ic-b{background:#ecfdf5;} .ic-g{background:#f0fdf4;} .ic-a{background:#fffbeb;} .ic-p{background:#f5f3ff;}
        .info-label { font-size:9px;color:#94a3b8;text-transform:uppercase;letter-spacing:.07em;margin-bottom:2px;font-weight:700; }
        .info-value { font-size:13px;font-weight:700;color:#0f172a; }

        .room-badge {
          display:inline-flex;align-items:center;
          background:linear-gradient(135deg,#fffbeb,#fef3c7);
          border:2px solid #fde68a;border-radius:10px;
          padding:7px 14px;gap:10px;margin-top:3px;
          box-shadow:0 3px 10px rgba(251,191,36,.2);
        }
        .room-badge .rn { font-family:'DM Mono',monospace;font-size:22px;font-weight:800;color:#b45309; }
        .room-badge .rl { font-size:10px;color:#92400e;text-transform:uppercase;font-weight:700;letter-spacing:.04em; }

        .center-state {
          display:flex;flex-direction:column;align-items:center;justify-content:center;
          min-height:50vh;gap:12px;color:#94a3b8;
        }
        .center-state .icon { font-size:52px; }
      `}</style>

      <div className="sf-root">
        <div className="sf-bg" />
        <div className="sf-blob sf-blob-1" />
        <div className="sf-blob sf-blob-2" />
        <div className="sf-blob sf-blob-3" />

        {/* Hero */}
        <div className="sf-hero">
          <div className="sf-hero-inner">
            <div>
              <h1>👨‍🏫 Welcome, {name.split(" ")[0]}</h1>
              <p>Your upcoming exam duty allotments</p>
            </div>
          </div>
        </div>

        {/* Floating stats */}
        <div className="sf-stats-wrap">
          <div className="sf-stats">
            {[
              { sv: duties.length,                                              sk: "Total Duties"  },
              { sv: duties.filter(d => !isExamDone(d.exam_date)).length,        sk: "Upcoming"      },
              { sv: duties.filter(d => isExamDone(d.exam_date)).length,         sk: "Completed"     },
              { sv: duties.filter(d => (d.is_visible==1||d.is_visible===true) && !isExamDone(d.exam_date)).length, sk: "Room Visible" },
            ].map(s => (
              <div className="sf-stat" key={s.sk}>
                <div className="sv">{s.sv}</div>
                <div className="sk">{s.sk}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="sf-main">
          {loading && (
            <div className="center-state">
              <div className="icon">⏳</div>
              <div style={{fontSize:15,fontWeight:600}}>Loading your duties…</div>
            </div>
          )}
          {!loading && error && (
            <div className="center-state">
              <div className="icon">⚠️</div>
              <div style={{fontSize:15,fontWeight:600,color:"#dc2626"}}>{error}</div>
            </div>
          )}
          {!loading && !error && !duties.length && (
            <div className="center-state">
              <div className="icon">📋</div>
              <div style={{fontWeight:800,color:"#475569",fontSize:17}}>No duty assigned yet</div>
              <div style={{fontSize:13,textAlign:"center",color:"#94a3b8",fontWeight:500}}>
                You haven't been assigned to any exam room yet.<br/>
                Check back after admin completes staff allotment.
              </div>
            </div>
          )}

          {!loading && !error && duties.length > 0 && (
            <>
              <div className="sf-section-label">Your Duty Allotments</div>
              <div className="cards-grid">
                {duties.map((item, idx) => {
                  const done    = isExamDone(item.exam_date);
                  const visible = item.is_visible == 1 || item.is_visible === true;
                  return (
                    <div className="dc" key={idx}>
                      <div className="dc-top" style={{background: done ? "linear-gradient(135deg,#ecfdf5,#d1fae5)" : visible ? "linear-gradient(135deg,#fffbeb,#fef3c7)" : "linear-gradient(135deg,#f8fafc,#f1f5f9)"}}>
                        {done && (
                          <div style={{display:"inline-flex",alignItems:"center",gap:4,background:"#059669",color:"#fff",fontSize:10,fontWeight:800,padding:"3px 10px",borderRadius:20,marginBottom:8,letterSpacing:".04em",boxShadow:"0 2px 8px rgba(5,150,105,.3)"}}>✅ DUTY COMPLETED</div>
                        )}
                        <div className="dt">{item.exam_name || "Exam Duty"}</div>
                        <div className="dc-badges">
                          <span className="badge badge-date">📅 {fmt(item.exam_date)}</span>
                          {item.subject_code && <span className="badge badge-code">📘 {item.subject_code}</span>}
                          <span className={`badge ${item.session === "AN" ? "badge-an" : "badge-fn"}`}>
                            {sessionBadge(item.session)}
                          </span>
                        </div>
                      </div>

                      <div className="dc-body">
                        {/* Staff name row always shown */}
                        <div className="info-row">
                          <div className="info-icon ic-p">👤</div>
                          <div>
                            <div className="info-label">Staff</div>
                            <div className="info-value">{item.full_name}</div>
                          </div>
                        </div>
                        <div className="info-row">
                          <div className="info-icon ic-b">📘</div>
                          <div>
                            <div className="info-label">Subject</div>
                            <div className="info-value">{item.exam_name}{item.subject_code ? ` · ${item.subject_code}` : ""}</div>
                          </div>
                        </div>

                        {done ? (
                          <div style={{textAlign:"center",padding:"12px 8px"}}>
                            <div style={{fontSize:36,marginBottom:8}}>✅</div>
                            <div style={{fontSize:14,fontWeight:800,color:"#059669",marginBottom:4}}>Duty Completed</div>
                            <div style={{fontSize:12,color:"#64748b",fontWeight:500}}>Conducted on {fmt(item.exam_date)}</div>
                            {item.room_no && (
                              <div style={{marginTop:8,fontSize:13,color:"#475569",fontWeight:600}}>
                                Room <span style={{fontFamily:"monospace",color:"#b45309",fontWeight:800}}>{item.room_no}</span>
                              </div>
                            )}
                          </div>
                        ) : visible ? (
                          <>
                            <div className="info-row">
                              <div className="info-icon ic-b">🏢</div>
                              <div>
                                <div className="info-label">Building</div>
                                <div className="info-value">{item.building_name}</div>
                              </div>
                            </div>
                            <div className="info-row">
                              <div className="info-icon ic-a">📍</div>
                              <div>
                                <div className="info-label">Floor</div>
                                <div className="info-value">{item.floor_name}</div>
                              </div>
                            </div>
                            <div className="info-row">
                              <div className="info-icon ic-g">🚪</div>
                              <div>
                                <div className="info-label">Duty Room</div>
                                <div className="room-badge">
                                  <span className="rn">{item.room_no}</span>
                                  <span className="rl">Your Room</span>
                                </div>
                              </div>
                            </div>
                            <div className="info-row">
                              <div className="info-icon" style={{background:"#f0fdfa"}}>⏰</div>
                              <div>
                                <div className="info-label">Session</div>
                                <div className="info-value" style={{fontSize:12}}>{sessionFull(item.session)}</div>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div style={{textAlign:"center",padding:"8px 0"}}>
                            <div style={{fontSize:36,marginBottom:6}}>🔒</div>
                            <div style={{fontSize:12,color:"#64748b",fontWeight:500}}>Room details revealed 1 day before your exam</div>
                            <CountdownTimer targetDate={item.exam_date} startTime={item.start_time}/>
                          </div>
                        )}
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

export default StaffDashboard;