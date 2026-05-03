import React, { useEffect, useState } from "react";
import axios from "axios";

const CATS = [
  { key: "water_facility",  label: "Water Facility",   icon: "💧" },
  { key: "air_facility",    label: "Air / Ventilation", icon: "🌬️" },
  { key: "seating_comfort", label: "Seating Comfort",   icon: "🪑" },
  { key: "cleanliness",     label: "Cleanliness",       icon: "🧹" },
];

const RATINGS = ["excellent","good","average","poor"];
const RATING_COLOR = { excellent:"#16a34a", good:"#2563eb", average:"#d97706", poor:"#dc2626" };
const RATING_BG    = { excellent:"#dcfce7", good:"#dbeafe",  average:"#fef3c7", poor:"#fee2e2"  };
const RATING_EMOJI = { excellent:"😍",       good:"😊",        average:"😐",      poor:"😟"       };

const FeedbackAnalytics = () => {
  const [exams, setExams]       = useState([]);
  const [examId, setExamId]     = useState("");
  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    axios.get("http://localhost:5000/setup-data")
      .then((r) => setExams(r.data.exams || []));
  }, []);

  const load = async () => {
    if (!examId) return;
    setLoading(true); setData(null);
    try {
      const res = await axios.get(`http://localhost:5000/api/feedback/analytics/${examId}`);
      setData(res.data);
    } catch { setData({ error: true }); }
    finally { setLoading(false); }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}) : "";

  // score: excellent=4, good=3, average=2, poor=1
  const getScore = (counts, total) => {
    if (!total) return 0;
    const s = (counts.excellent||0)*4 + (counts.good||0)*3 + (counts.average||0)*2 + (counts.poor||0)*1;
    return ((s / (total * 4)) * 100).toFixed(0);
  };

  const overallScore = data && !data.error
    ? Math.round(CATS.reduce((sum, c) => sum + parseFloat(getScore(data.counts[c.key] || {}, data.total)), 0) / CATS.length)
    : 0;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        .fa-root { font-family:'Inter',sans-serif; min-height:100vh; background:#f8fafc; color:#1f2937; padding:40px 24px 60px; }
        .fa-header { margin-bottom:28px; }
        .fa-header h1 { font-size:24px; font-weight:800; color:#1f2937; }
        .fa-header p  { font-size:13px; color:#6b7280; margin-top:4px; }

        .fa-picker { display:flex; gap:12px; align-items:flex-end; margin-bottom:28px; flex-wrap:wrap; }
        .fa-picker select {
          flex:1; min-width:220px; background:#fff; border:1px solid #d1d5db; border-radius:9px;
          padding:11px 14px; color:#111827; font-family:'Inter',sans-serif; font-size:14px;
          outline:none; appearance:none; cursor:pointer;
        }
        .fa-picker select:focus { border-color:#3b82f6; }
        .fa-picker select option { color:#111827; }
        .fa-load-btn {
          padding:11px 24px; background:#2563eb; color:#fff; border:none; border-radius:9px;
          font-family:'Inter',sans-serif; font-size:14px; font-weight:700; cursor:pointer; transition:all .2s;
          white-space:nowrap;
        }
        .fa-load-btn:hover { background:#1d4ed8; }
        .fa-load-btn:disabled { opacity:.5; cursor:not-allowed; }

        /* summary strip */
        .fa-summary { display:flex; gap:16px; margin-bottom:24px; flex-wrap:wrap; }
        .fa-chip { background:#f3f4f6; border:1px solid #e5e7eb; border-radius:14px; padding:18px 22px; flex:1; min-width:140px; }
        .fa-chip .cv { font-size:30px; font-weight:800; color:#111827; font-family:'JetBrains Mono',monospace; }
        .fa-chip .ck { font-size:11px; color:#6b7280; text-transform:uppercase; letter-spacing:.06em; margin-top:4px; }

        /* score ring color */
        .score-ring { position:relative; display:inline-flex; align-items:center; justify-content:center; }
        .score-val   { position:absolute; font-size:22px; font-weight:800; color:#fff; font-family:'JetBrains Mono',monospace; }

        /* category cards */
        .fa-cats { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:16px; margin-bottom:24px; }
        .fa-cat-card { background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:20px 22px; }
        .fa-cat-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:16px; }
        .fa-cat-info { display:flex; align-items:center; gap:10px; }
        .fa-cat-icon { width:36px; height:36px; border-radius:8px; background:#f3f4f6; display:flex; align-items:center; justify-content:center; font-size:18px; }
        .fa-cat-name { font-size:15px; font-weight:700; color:#374151; }
        .fa-cat-score { font-family:'JetBrains Mono',monospace; font-size:22px; font-weight:800; }

        .bar-row { display:flex; align-items:center; gap:10px; margin-bottom:8px; }
        .bar-label { width:80px; font-size:12px; color:#9ca3af; display:flex; align-items:center; gap:5px; flex-shrink:0; }
        .bar-track { flex:1; background:#1f2330; border-radius:4px; height:8px; overflow:hidden; }
        .bar-fill  { height:100%; border-radius:4px; transition:width .6s ease; }
        .bar-count { width:32px; text-align:right; font-size:12px; font-family:'JetBrains Mono',monospace; color:#6b7280; }
        .bar-pct   { width:36px; text-align:right; font-size:11px; color:#4b5563; }

        /* comments */
        .fa-comments { background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:22px; }
        .fa-comments h3 { font-size:16px; font-weight:800; color:#111827; margin-bottom:16px; }
        .comment-item { background:#f8fafc; border:1px solid #dbe4ee; border-radius:10px; padding:14px 16px; margin-bottom:10px; }
        .comment-item .cm-anon { font-size:11px; color:#6b7280; font-family:'JetBrains Mono',monospace; margin-bottom:6px; text-transform:uppercase; letter-spacing:.04em; }
        .comment-item .cm-txt { font-size:14px; color:#1f2937; line-height:1.7; }

        .empty-state { text-align:center; padding:40px; color:#3d4251; }
        .empty-state .ei { font-size:40px; margin-bottom:12px; }

        .loading-msg { text-align:center; padding:60px; color:#4b5563; font-size:14px; }
      `}</style>

      <div className="fa-root">
        <div className="fa-header">
          <h1>📊 Feedback Analytics</h1>
          <p>Analyse student feedback per exam across all facility categories</p>
        </div>

        <div className="fa-picker">
          <select value={examId} onChange={(e) => { setExamId(e.target.value); setData(null); }}>
            <option value="">— Select an exam to analyse —</option>
            {exams.map((e) => (
              <option key={e.id} value={e.id}>{e.exam_name} · {formatDate(e.exam_date)}</option>
            ))}
          </select>
          <button className="fa-load-btn" onClick={load} disabled={!examId || loading}>
            {loading ? "Loading…" : "📊 Load Analytics"}
          </button>
        </div>

        {loading && <div className="loading-msg">Crunching feedback data…</div>}

        {data && data.error && (
          <div className="empty-state"><div className="ei">⚠️</div><p>Failed to load analytics.</p></div>
        )}

        {data && !data.error && (
          <>
            {/* Summary */}
            <div className="fa-summary">
              <div className="fa-chip">
                <div className="cv">{data.total}</div>
                <div className="ck">Total Responses</div>
              </div>
              <div className="fa-chip">
                <div className="cv" style={{ color: overallScore >= 75 ? "#4ade80" : overallScore >= 50 ? "#fbbf24" : "#f87171" }}>
                  {overallScore}%
                </div>
                <div className="ck">Overall Score</div>
              </div>
              <div className="fa-chip">
                <div className="cv" style={{ color:"#4ade80" }}>{data.counts.water_facility?.excellent || 0}</div>
                <div className="ck">Excellent Water</div>
              </div>
              <div className="fa-chip">
                <div className="cv" style={{ color:"#f87171" }}>
                  {CATS.reduce((s, c) => s + (data.counts[c.key]?.poor || 0), 0)}
                </div>
                <div className="ck">Poor Ratings</div>
              </div>
            </div>

            {/* Category breakdown */}
            <div className="fa-cats">
              {CATS.map((cat) => {
                const counts = data.counts[cat.key] || {};
                const total  = data.total || 1;
                const score  = getScore(counts, total);
                const scoreNum = parseFloat(score);
                const scoreColor = scoreNum >= 75 ? "#4ade80" : scoreNum >= 50 ? "#fbbf24" : "#f87171";

                return (
                  <div className="fa-cat-card" key={cat.key}>
                    <div className="fa-cat-head">
                      <div className="fa-cat-info">
                        <div className="fa-cat-icon">{cat.icon}</div>
                        <div className="fa-cat-name">{cat.label}</div>
                      </div>
                      <div className="fa-cat-score" style={{ color: scoreColor }}>{score}%</div>
                    </div>

                    {RATINGS.map((r) => {
                      const cnt = counts[r] || 0;
                      const pct = total ? Math.round((cnt / total) * 100) : 0;
                      return (
                        <div className="bar-row" key={r}>
                          <div className="bar-label">
                            <span>{RATING_EMOJI[r]}</span>
                            <span style={{ color: RATING_COLOR[r], textTransform:"capitalize", fontWeight:600 }}>{r}</span>
                          </div>
                          <div className="bar-track">
                            <div className="bar-fill" style={{ width:`${pct}%`, background: RATING_COLOR[r] }} />
                          </div>
                          <div className="bar-count">{cnt}</div>
                          <div className="bar-pct">{pct}%</div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Comments */}
            <div className="fa-comments">
              <h3>💬 Anonymous Comments ({data.comments?.length || 0})</h3>
              {(!data.comments || data.comments.length === 0) ? (
                <div className="empty-state" style={{ padding:"24px" }}>
                  <div style={{ fontSize:28, marginBottom:8 }}>💬</div>
                  <p style={{ fontSize:13 }}>No comments submitted for this exam.</p>
                </div>
              ) : (
                data.comments.map((c, i) => (
                  <div className="comment-item" key={i}>
                    <div className="cm-anon">Anonymous Student</div>
                    <div className="cm-txt">{c.comments}</div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {!data && !loading && (
          <div className="empty-state">
            <div className="ei">📊</div>
            <p style={{ fontSize:13 }}>Select an exam above and click Load Analytics to see feedback results.</p>
          </div>
        )}
      </div>
    </>
  );
};

export default FeedbackAnalytics;