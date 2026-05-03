import { useState, useEffect } from "react";

const API = "http://localhost:5000";
const LIMIT = 50;
const DEPTS = ["CSE","IT","EEE","ECE","CIVIL","MECH","AUTO","BIOTECH","PHARMA","PETRO"];
const DEPT_COLORS = {
  CSE:"#3b82f6",IT:"#16a34a",EEE:"#d97706",ECE:"#7c3aed",
  CIVIL:"#dc2626",MECH:"#0891b2",AUTO:"#db2777",BIOTECH:"#65a30d",
  PHARMA:"#ea580c",PETRO:"#9333ea"
};
const dc = d => DEPT_COLORS[d] || "#6b7280";

export default function DatabaseView() {
  const [tab, setTab] = useState("students");

  /* ── Students state ── */
  const [students,   setStudents]   = useState([]);
  const [sTotal,     setSTotal]     = useState(0);
  const [sPage,      setSPage]      = useState(1);
  const [sDept,      setSDept]      = useState("");
  const [sSearch,    setSSearch]    = useState("");
  const [sLoading,   setSLoading]   = useState(false);
  const [sDeptStats, setSDeptStats] = useState({}); // {CSE:120, IT:120, ...}

  /* ── Staff state ── */
  const [staff,    setStaff]    = useState([]);
  const [stTotal,  setStTotal]  = useState(0);
  const [stPage,   setStPage]   = useState(1);
  const [stDept,   setStDept]   = useState("");
  const [stSearch, setStSearch] = useState("");
  const [stLoading,setStLoading]= useState(false);

  /* ── Schema state ── */
  const [schema,   setSchema]   = useState([]);
  const [schLoading,setSchLoading]=useState(false);
  const [expanded, setExpanded] = useState(null);

  /* ── Load students ── */
  const loadStudents = async (page, dept, search) => {
    setSLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: LIMIT });
      if (dept)   params.append("dept",   dept);
      if (search) params.append("search", search);
      const r = await fetch(`${API}/data/students?${params}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      setStudents(d.rows || []);
      setSTotal(d.total || 0);
      setSPage(page);
    } catch(e) { console.error("Students load error:", e); setStudents([]); setSTotal(0); }
    finally { setSLoading(false); }
  };

  /* ── Load dept stats (single query per dept) ── */
  const loadDeptStats = async () => {
    try {
      // Use admin-data which already returns all students with dept
      const r = await fetch(`${API}/admin-data`);
      const d = await r.json();
      const counts = {};
      (d.students || []).forEach(s => {
        counts[s.dept] = (counts[s.dept] || 0) + 1;
      });
      setSDeptStats(counts);
    } catch(e) { console.error("Dept stats error:", e); }
  };

  /* ── Load staff ── */
  const loadStaff = async (page, dept, search) => {
    setStLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: LIMIT });
      if (dept)   params.append("dept",   dept);
      if (search) params.append("search", search);
      const r = await fetch(`${API}/data/staff?${params}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      setStaff(d.rows || []);
      setStTotal(d.total || 0);
      setStPage(page);
    } catch(e) { console.error("Staff load error:", e); setStaff([]); setStTotal(0); }
    finally { setStLoading(false); }
  };

  /* ── Load schema ── */
  const loadSchema = async () => {
    setSchLoading(true);
    try {
      const r = await fetch(`${API}/db-schema`);
      const d = await r.json();
      setSchema(d.schema || []);
    } catch(e) { console.error("Schema error:", e); }
    finally { setSchLoading(false); }
  };

  useEffect(() => {
    if (tab === "students") {
      loadStudents(1, "", "");
      loadDeptStats();
    }
    if (tab === "staff")  loadStaff(1, "", "");
    if (tab === "schema") loadSchema();
  }, [tab]);

  const sTotalPages  = Math.ceil(sTotal  / LIMIT);
  const stTotalPages = Math.ceil(stTotal / LIMIT);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        .db-root{font-family:'Outfit',sans-serif;min-height:100vh;background:#f8fafc;color:#1f2937;padding:26px 22px 60px;}
        .db-header{margin-bottom:20px;}
        .db-header h1{font-size:28px;font-weight:700;color:#1f2937;margin-bottom:5px;}
        .db-header p{color:#4b5563;font-size:15px;}
        /* Tabs */
        .db-tabs{display:flex;gap:6px;margin-bottom:18px;border-bottom:1px solid #1f2330;padding-bottom:1px;}
        .db-tab{padding:9px 18px;background:transparent;border:none;color:#4b5563;font-family:'Outfit',sans-serif;
          font-size:15px;font-weight:600;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-2px;transition:all .15s;}
        .db-tab.active{color:#60a5fa;border-bottom-color:#3b82f6;}
        .db-tab:hover:not(.active){color:#9ca3af;}
        /* Stats */
        .db-stats{display:flex;gap:9px;margin-bottom:16px;flex-wrap:wrap;}
        .db-stat{flex:1;min-width:90px;background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:10px 13px;text-align:center;}
        .db-stat .sv{font-size:24px;font-weight:700;font-family:'JetBrains Mono',monospace;color:#1f2937;}
        .db-stat .sk{font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.05em;margin-top:2px;}
        /* Dept chips */
        .dept-grid{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:14px;}
        .dept-chip{padding:7px 14px;border-radius:9px;border:1px solid #d1d5db;background:#fff;
          cursor:pointer;transition:all .15s;min-width:70px;text-align:center;}
        .dept-chip:hover{border-color:#374151;}
        .dept-chip.active{border-color:var(--dc)!important;background:color-mix(in srgb,var(--dc) 12%,transparent);}
        .dept-chip-name{font-size:14px;font-weight:700;color:#9ca3af;display:block;}
        .dept-chip.active .dept-chip-name{color:var(--dc);}
        .dept-chip-count{font-size:12px;color:#4b5563;font-family:'JetBrains Mono',monospace;display:block;margin-top:2px;}
        .dept-chip.active .dept-chip-count{color:color-mix(in srgb,var(--dc) 60%,transparent);}
        /* Toolbar */
        .db-toolbar{display:flex;gap:8px;align-items:center;margin-bottom:12px;flex-wrap:wrap;}
        .db-search-wrap{position:relative;}
        .db-search-ico{position:absolute;left:10px;top:50%;transform:translateY(-50%);font-size:16px;pointer-events:none;}
        .db-search{background:#fff;border:1px solid #d1d5db;border-radius:7px;
          padding:10px 12px 10px 34px;color:#1f2937;font-family:'Outfit',sans-serif;font-size:15px;
          outline:none;width:220px;transition:border-color .2s;}
        .db-search:focus{border-color:#3b82f6;}
        .db-search::placeholder{color:#3d4251;}
        .db-btn{padding:10px 18px;border-radius:7px;font-family:'Outfit',sans-serif;font-size:15px;font-weight:600;
          cursor:pointer;border:none;transition:all .18s;}
        .db-btn-blue{background:#2563eb;color:#fff;}.db-btn-blue:hover{background:#1d4ed8;}
        .db-btn-ghost{background:transparent;border:1px solid #252836;color:#4b5563;}
        .db-btn-ghost:hover{border-color:#374151;color:#9ca3af;}
        .db-count{margin-left:auto;font-size:14px;color:#4b5563;font-family:'JetBrains Mono',monospace;}
        /* Table */
        .db-table-wrap{background:#fff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;overflow-x:auto;}
        .db-table{width:100%;border-collapse:collapse;font-size:15px;}
        .db-table th{background:#f3f4f6;color:#6b7280;padding:12px 15px;text-align:left;
          font-size:12px;text-transform:uppercase;letter-spacing:.07em;border-bottom:1px solid #1f2330;white-space:nowrap;}
        .db-table td{padding:11px 15px;border-bottom:1px solid #f0f0f0;color:#1f2937;vertical-align:middle;}
        .db-table tr:last-child td{border-bottom:none;}
        .db-table tr:hover td{background:#f9fafb;}
        .db-badge{font-size:12px;font-weight:700;padding:3px 9px;border-radius:20px;display:inline-block;}
        .db-mono{font-family:'JetBrains Mono',monospace;font-size:14px;}
        /* Pagination */
        .db-pager{display:flex;align-items:center;gap:6px;margin-top:10px;justify-content:flex-end;}
        .db-pg-btn{background:#f3f4f6;border:1px solid #d1d5db;color:#6b7280;padding:5px 13px;
          border-radius:6px;font-size:14px;cursor:pointer;font-family:'Outfit',sans-serif;transition:all .15s;}
        .db-pg-btn:hover:not(:disabled){border-color:#3b82f6;color:#60a5fa;}
        .db-pg-btn:disabled{opacity:.35;cursor:not-allowed;}
        .db-pg-info{font-size:14px;color:#4b5563;font-family:'JetBrains Mono',monospace;padding:0 4px;}
        /* Schema cards */
        .schema-card{background:#fff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;margin-bottom:7px;transition:border-color .2s;}
        .schema-card:hover{border-color:#252836;}
        .schema-hdr{display:flex;align-items:center;justify-content:space-between;padding:12px 15px;cursor:pointer;}
        .schema-hdr.open{border-bottom:1px solid #1f2330;}
        .tbl-name{font-family:'JetBrains Mono',monospace;font-size:16px;font-weight:700;color:#60a5fa;}
        .col-table{width:100%;border-collapse:collapse;font-size:14px;}
        .col-table th{background:#f3f4f6;color:#6b7280;padding:6px 14px;text-align:left;
          font-size:12px;text-transform:uppercase;letter-spacing:.07em;border-bottom:1px solid #1a1d26;}
        .col-table td{padding:10px 14px;border-bottom:1px solid #f0f0f0;color:#6b7280;}
        .col-table tr:last-child td{border-bottom:none;}
        .col-table tr:hover td{background:#f9fafb;}
        .col-type{font-family:'JetBrains Mono',monospace;font-size:13px;color:#a78bfa;}
        .fk-section{padding:8px 15px;background:#f9fafb;border-top:1px solid #e5e7eb;}
        .fk-item{font-size:13px;color:#4b5563;padding:3px 0;font-family:'JetBrains Mono',monospace;}
        .loading-msg{text-align:center;padding:36px;color:#4b5563;font-size:16px;}
        .empty-msg{text-align:center;padding:28px;color:#4b5563;font-size:15px;}
        .spinner{width:28px;height:28px;border:3px solid #252836;border-top-color:#3b82f6;
          border-radius:50%;animation:spin .7s linear infinite;margin:0 auto 10px;}
        @keyframes spin{to{transform:rotate(360deg)}}
        .status-dot{display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:5px;}
      `}</style>

      <div className="db-root">
        <div className="db-header">
          <h1>🗄️ Database Explorer</h1>
          <p>Browse students, staff and database schema · BIT Campus, Trichy</p>
        </div>

        {/* Tabs */}
        <div className="db-tabs">
          {[["students","🎓 Students"],["staff","👨‍🏫 Staff"],["schema","🗃️ DB Schema"]].map(([t,l])=>(
            <button key={t} className={`db-tab ${tab===t?"active":""}`} onClick={()=>setTab(t)}>{l}</button>
          ))}
        </div>

        {/* ══ STUDENTS ══ */}
        {tab==="students"&&(
          <div>
            {/* Stats */}
            <div className="db-stats">
              {[
                {val:Object.values(sDeptStats).reduce((a,b)=>a+b,0)||sTotal,key:"Total Students"},
                {val:Object.keys(sDeptStats).length,key:"Departments"},
                {val:Object.values(sDeptStats).filter(v=>v>0).length,key:"Active Depts"},
              ].map(s=>(
                <div className="db-stat" key={s.key}><div className="sv">{s.val}</div><div className="sk">{s.key}</div></div>
              ))}
            </div>

            {/* Dept chips */}
            <div className="dept-grid">
              {DEPTS.map(d=>{
                const isActive = sDept === d;
                const count = sDeptStats[d] ?? "—";
                return (
                  <div key={d} className={`dept-chip ${isActive?"active":""}`}
                    style={{"--dc": dc(d)}}
                    onClick={()=>{
                      const next = isActive ? "" : d;
                      setSDept(next);
                      setSSearch("");
                      loadStudents(1, next, "");
                    }}>
                    <span className="dept-chip-name">{d}</span>
                    <span className="dept-chip-count">{count}</span>
                  </div>
                );
              })}
              {sDept&&(
                <div className="dept-chip" style={{borderColor:"#3b1f1f",background:"#200e0e"}}
                  onClick={()=>{setSDept("");setSSearch("");loadStudents(1,"","");}}>
                  <span className="dept-chip-name" style={{color:"#f87171"}}>✕ Clear</span>
                  <span className="dept-chip-count" style={{color:"#7f1d1d"}}>filter</span>
                </div>
              )}
            </div>

            {/* Toolbar */}
            <div className="db-toolbar">
              <div className="db-search-wrap">
                <span className="db-search-ico">🔍</span>
                <input className="db-search" placeholder="Name or reg no…"
                  value={sSearch}
                  onChange={e=>setSSearch(e.target.value)}
                  onKeyDown={e=>{ if(e.key==="Enter") loadStudents(1, sDept, sSearch); }}/>
              </div>
              <button className="db-btn db-btn-blue"
                onClick={()=>loadStudents(1, sDept, sSearch)}>Search</button>
              {sSearch&&(
                <button className="db-btn db-btn-ghost"
                  onClick={()=>{ setSSearch(""); loadStudents(1, sDept, ""); }}>✕ Clear</button>
              )}
              <span className="db-count">
                {sTotal.toLocaleString()} total{sDept?` · ${sDept}`:""}
              </span>
            </div>

            {sLoading ? (
              <div className="loading-msg"><div className="spinner"/><div>Loading students…</div></div>
            ) : (
              <>
                <div className="db-table-wrap">
                  <table className="db-table">
                    <thead><tr>
                      <th>#</th><th>Reg No</th><th>Full Name</th>
                      <th>Username</th><th>Department</th><th>Password</th><th>Status</th>
                    </tr></thead>
                    <tbody>
                      {students.map((s,i)=>(
                        <tr key={s.id}>
                          <td style={{color:"#374151",fontFamily:"monospace",fontSize:14}}>{(sPage-1)*LIMIT+i+1}</td>
                          <td><span className="db-mono" style={{color:"#60a5fa",fontWeight:700}}>{s.reg_no}</span></td>
                          <td style={{fontWeight:500}}>{s.full_name}</td>
                          <td><span className="db-mono" style={{color:"#6b7280"}}>{s.username}</span></td>
                          <td>
                            <span className="db-badge"
                              style={{background:dc(s.dept)+"22",color:dc(s.dept),border:`1px solid ${dc(s.dept)}44`}}>
                              {s.dept}
                            </span>
                          </td>
                          <td><span className="db-mono" style={{color:"#374151"}}>123</span></td>
                          <td>
                            {s.is_arrear
                              ? <><span className="status-dot" style={{background:"#f59e0b"}}/>
                                  <span style={{fontSize:14,color:"#fbbf24"}}>Arrear</span></>
                              : <><span className="status-dot" style={{background:"#22c55e"}}/>
                                  <span style={{fontSize:14,color:"#4ade80"}}>Regular</span></>}
                          </td>
                        </tr>
                      ))}
                      {!students.length&&(
                        <tr><td colSpan={7} className="empty-msg">No students found</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {sTotalPages>1&&(
                  <div className="db-pager">
                    <button className="db-pg-btn" disabled={sPage<=1}
                      onClick={()=>loadStudents(sPage-1,sDept,sSearch)}>← Prev</button>
                    <span className="db-pg-info">Page {sPage} / {sTotalPages}</span>
                    <button className="db-pg-btn" disabled={sPage>=sTotalPages}
                      onClick={()=>loadStudents(sPage+1,sDept,sSearch)}>Next →</button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ══ STAFF ══ */}
        {tab==="staff"&&(
          <div>
            <div className="db-stats">
              {[
                {val:stTotal,key:"Total Staff"},
                {val:staff.filter(s=>s.external_duty).length,key:"External Duty"},
                {val:staff.filter(s=>!s.external_duty).length,key:"Available"},
              ].map(s=>(
                <div className="db-stat" key={s.key}><div className="sv">{s.val}</div><div className="sk">{s.key}</div></div>
              ))}
            </div>

            {/* Dept chips for staff */}
            <div className="dept-grid">
              {DEPTS.map(d=>{
                const isActive = stDept===d;
                return (
                  <div key={d} className={`dept-chip ${isActive?"active":""}`}
                    style={{"--dc": dc(d)}}
                    onClick={()=>{
                      const next = isActive ? "" : d;
                      setStDept(next);
                      setStSearch("");
                      loadStaff(1, next, "");
                    }}>
                    <span className="dept-chip-name">{d}</span>
                    <span className="dept-chip-count">15</span>
                  </div>
                );
              })}
              {stDept&&(
                <div className="dept-chip" style={{borderColor:"#3b1f1f",background:"#200e0e"}}
                  onClick={()=>{setStDept("");setStSearch("");loadStaff(1,"","");}}>
                  <span className="dept-chip-name" style={{color:"#f87171"}}>✕ Clear</span>
                  <span className="dept-chip-count" style={{color:"#7f1d1d"}}>filter</span>
                </div>
              )}
            </div>

            <div className="db-toolbar">
              <div className="db-search-wrap">
                <span className="db-search-ico">🔍</span>
                <input className="db-search" placeholder="Name or username…"
                  value={stSearch}
                  onChange={e=>setStSearch(e.target.value)}
                  onKeyDown={e=>{ if(e.key==="Enter") loadStaff(1,stDept,stSearch); }}/>
              </div>
              <button className="db-btn db-btn-blue"
                onClick={()=>loadStaff(1,stDept,stSearch)}>Search</button>
              {stSearch&&(
                <button className="db-btn db-btn-ghost"
                  onClick={()=>{ setStSearch(""); loadStaff(1,stDept,""); }}>✕ Clear</button>
              )}
              <span className="db-count">{stTotal} total{stDept?` · ${stDept}`:""}</span>
            </div>

            {stLoading ? (
              <div className="loading-msg"><div className="spinner"/><div>Loading staff…</div></div>
            ) : (
              <>
                <div className="db-table-wrap">
                  <table className="db-table">
                    <thead><tr>
                      <th>#</th><th>Full Name</th><th>Username</th>
                      <th>Department</th><th>Password</th><th>Ext. Duty</th><th>Note</th>
                    </tr></thead>
                    <tbody>
                      {staff.map((s,i)=>(
                        <tr key={s.id}>
                          <td style={{color:"#374151",fontFamily:"monospace",fontSize:14}}>{(stPage-1)*LIMIT+i+1}</td>
                          <td style={{fontWeight:500}}>{s.full_name}</td>
                          <td><span className="db-mono" style={{color:"#6b7280"}}>{s.username}</span></td>
                          <td>
                            <span className="db-badge"
                              style={{background:dc(s.dept)+"22",color:dc(s.dept),border:`1px solid ${dc(s.dept)}44`}}>
                              {s.dept}
                            </span>
                          </td>
                          <td><span className="db-mono" style={{color:"#374151"}}>01012000</span></td>
                          <td>
                            {s.external_duty
                              ? <><span className="status-dot" style={{background:"#ef4444"}}/>
                                  <span style={{fontSize:14,color:"#f87171"}}>External</span></>
                              : <><span className="status-dot" style={{background:"#22c55e"}}/>
                                  <span style={{fontSize:14,color:"#4ade80"}}>Available</span></>}
                          </td>
                          <td style={{fontSize:14,color:"#4b5563"}}>{s.external_duty_note||"—"}</td>
                        </tr>
                      ))}
                      {!staff.length&&(
                        <tr><td colSpan={7} className="empty-msg">No staff found</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {stTotalPages>1&&(
                  <div className="db-pager">
                    <button className="db-pg-btn" disabled={stPage<=1}
                      onClick={()=>loadStaff(stPage-1,stDept,stSearch)}>← Prev</button>
                    <span className="db-pg-info">Page {stPage} / {stTotalPages}</span>
                    <button className="db-pg-btn" disabled={stPage>=stTotalPages}
                      onClick={()=>loadStaff(stPage+1,stDept,stSearch)}>Next →</button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ══ SCHEMA ══ */}
        {tab==="schema"&&(
          <div>
            {schLoading ? (
              <div className="loading-msg"><div className="spinner"/><div>Loading schema…</div></div>
            ) : (
              <>
                <div className="db-stats">
                  {[
                    {val:schema.length,                                             key:"Tables"},
                    {val:schema.reduce((s,t)=>s+t.columns.length,0),               key:"Columns"},
                    {val:schema.reduce((s,t)=>s+t.rowCount,0).toLocaleString(),    key:"Total Rows"},
                    {val:schema.reduce((s,t)=>s+t.foreignKeys.length,0),           key:"FK Relations"},
                  ].map(s=>(
                    <div className="db-stat" key={s.key}><div className="sv">{s.val}</div><div className="sk">{s.key}</div></div>
                  ))}
                </div>

                {schema.map(t=>(
                  <div className="schema-card" key={t.table}>
                    <div className={`schema-hdr ${expanded===t.table?"open":""}`}
                      onClick={()=>setExpanded(expanded===t.table?null:t.table)}>
                      <div style={{display:"flex",alignItems:"center",gap:10}}>
                        <span style={{fontSize:16,color:expanded===t.table?"#3b82f6":"#374151"}}>
                          {expanded===t.table?"▼":"▶"}
                        </span>
                        <span className="tbl-name">{t.table}</span>
                        <span style={{fontSize:13,color:"#374151"}}>{t.columns.length} cols</span>
                      </div>
                      <div style={{display:"flex",gap:6,alignItems:"center"}}>
                        <span style={{fontSize:14,fontFamily:"monospace",color:"#4ade80",background:"#0d2318",
                          padding:"2px 9px",borderRadius:6,border:"1px solid #166534"}}>
                          {t.rowCount.toLocaleString()} rows
                        </span>
                        {t.foreignKeys.length>0&&(
                          <span style={{fontSize:13,color:"#fbbf24",background:"#241a06",
                            padding:"2px 8px",borderRadius:6,border:"1px solid #92400e"}}>
                            {t.foreignKeys.length} FK
                          </span>
                        )}
                      </div>
                    </div>

                    {expanded===t.table&&(
                      <>
                        <table className="col-table">
                          <thead><tr>
                            <th>Column</th><th>Type</th><th>Key</th><th>Nullable</th><th>Default</th><th>Extra</th>
                          </tr></thead>
                          <tbody>
                            {t.columns.map(col=>(
                              <tr key={col.COLUMN_NAME}>
                                <td style={{fontFamily:"monospace",fontWeight:600,
                                  color:col.COLUMN_KEY==="PRI"?"#fbbf24":col.COLUMN_KEY==="MUL"?"#60a5fa":"#e8eaf0"}}>
                                  {col.COLUMN_KEY==="PRI"&&"🔑 "}
                                  {col.COLUMN_KEY==="MUL"&&"🔗 "}
                                  {col.COLUMN_NAME}
                                </td>
                                <td className="col-type">{col.COLUMN_TYPE}</td>
                                <td>
                                  {col.COLUMN_KEY==="PRI"&&<span style={{fontSize:11,background:"#241a06",color:"#fbbf24",padding:"1px 6px",borderRadius:4,border:"1px solid #92400e"}}>PRIMARY</span>}
                                  {col.COLUMN_KEY==="MUL"&&<span style={{fontSize:11,background:"#0d1f3c",color:"#60a5fa",padding:"1px 6px",borderRadius:4,border:"1px solid #1d3a6b"}}>INDEX</span>}
                                  {col.COLUMN_KEY==="UNI"&&<span style={{fontSize:11,background:"#1a0d2e",color:"#c4b5fd",padding:"1px 6px",borderRadius:4,border:"1px solid #4c1d95"}}>UNIQUE</span>}
                                </td>
                                <td style={{fontSize:13}}>
                                  {col.IS_NULLABLE==="NO"
                                    ? <span style={{color:"#4ade80",fontWeight:700}}>NOT NULL</span>
                                    : <span style={{color:"#374151"}}>NULL</span>}
                                </td>
                                <td style={{fontFamily:"monospace",fontSize:13,color:"#374151"}}>
                                  {col.COLUMN_DEFAULT ?? <span style={{color:"#252836"}}>—</span>}
                                </td>
                                <td>
                                  {col.EXTRA&&(
                                    <span style={{fontSize:12,background:"#0d1f3c",color:"#93c5fd",
                                      padding:"1px 7px",borderRadius:4,border:"1px solid #1d3a6b"}}>
                                      {col.EXTRA}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {t.foreignKeys.length>0&&(
                          <div className="fk-section">
                            <div style={{fontSize:12,color:"#374151",textTransform:"uppercase",letterSpacing:".06em",marginBottom:5}}>
                              Foreign Keys
                            </div>
                            {t.foreignKeys.map((fk,i)=>(
                              <div key={i} className="fk-item">
                                🔗 <span style={{color:"#60a5fa"}}>{fk.COLUMN_NAME}</span>
                                <span style={{color:"#252836",margin:"0 5px"}}>→</span>
                                <span style={{color:"#a78bfa"}}>{fk.REFERENCED_TABLE_NAME}</span>
                                <span style={{color:"#252836"}}>.</span>
                                <span style={{color:"#4ade80"}}>{fk.REFERENCED_COLUMN_NAME}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
