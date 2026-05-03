import React, { useState, useEffect, useRef } from "react";

const fmt      = (d) => d ? new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}) : "-";
const fmtTime  = (t) => { if(!t)return""; const[h,m]=t.split(":"); const hr=parseInt(h); return `${hr%12||12}:${m} ${hr>=12?"PM":"AM"}`; };
const sessLabel= (s) => s==="FN"?"Forenoon (FN)":s==="AN"?"Afternoon (AN)":s||"";
const DEPT_COLORS=["#2563eb","#16a34a","#d97706","#7c3aed","#dc2626","#0891b2","#db2777","#65a30d","#ea580c","#0284c7"];

/* ══ ChipPicker ══ */
function ChipPicker({label,options,selected,onChange,colorScheme="blue"}) {
  const toggle=v=>onChange(selected.includes(v)?selected.filter(x=>x!==v):[...selected,v]);
  const c={blue:{bg:"#eff6ff",text:"#2563eb",border:"#93c5fd"},green:{bg:"#f0fdf4",text:"#15803d",border:"#86efac"},amber:{bg:"#fffbeb",text:"#b45309",border:"#fde68a"}}[colorScheme];
  return (
    <div style={{marginBottom:14}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:7}}>
        <span className="adm-label" style={{marginBottom:0}}>{label}</span>
        <div style={{display:"flex",gap:5}}>
          <button className="mini-btn" onClick={()=>onChange(options.map(o=>o.value))}>All</button>
          <button className="mini-btn" onClick={()=>onChange([])}>Clear</button>
        </div>
      </div>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
        {options.map(opt=>{const a=selected.includes(opt.value);return(
          <button key={opt.value} onClick={()=>toggle(opt.value)} style={{
            padding:"5px 14px",borderRadius:20,border:a?`2px solid ${c.border}`:"2px solid #e2e8f0",
            background:a?c.bg:"#f8fafc",color:a?c.text:"#64748b",
            fontSize:12,fontWeight:700,fontFamily:"'Plus Jakarta Sans',sans-serif",cursor:"pointer",transition:"all .15s",
          }}>{a&&"✓ "}{opt.label}</button>
        );})}
        {!options.length&&<span style={{color:"#94a3b8",fontSize:13}}>Loading…</span>}
      </div>
      {selected.length>0&&<div style={{marginTop:5,fontSize:11,color:"#64748b",fontWeight:600}}>{selected.length} selected</div>}
    </div>
  );
}

/* ══ SufficiencyBar ══ */
function SufficiencyBar({data,type}) {
  if(!data)return null;
  const {enough,shortfall}=data;
  const pct=type==="seats"?Math.min(100,Math.round((data.totalStudents/Math.max(data.totalSeats,1))*100)):Math.min(100,Math.round((data.availableStaff/Math.max(data.requiredRooms,1))*100));
  const fill=enough?"#16a34a":pct>70?"#d97706":"#dc2626";
  return (
    <div style={{background:enough?"#f0fdf4":"#fef2f2",border:`2px solid ${enough?"#86efac":"#fecaca"}`,borderRadius:10,padding:"11px 14px",marginBottom:12}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:7}}>
        <span style={{fontSize:13,fontWeight:800,color:enough?"#15803d":"#dc2626"}}>{enough?"✅ Sufficient":"⚠️ Insufficient"}</span>
        <span style={{fontSize:11,color:"#64748b",fontFamily:"'DM Mono',monospace",fontWeight:600}}>
          {type==="seats"?`${data.totalStudents} students / ${data.totalSeats} seats`:`${data.availableStaff} staff / ${data.requiredRooms} rooms`}
        </span>
      </div>
      <div style={{background:"#e2e8f0",borderRadius:4,height:6,overflow:"hidden"}}>
        <div style={{width:`${pct}%`,height:"100%",background:fill,borderRadius:4,transition:"width .5s"}}/>
      </div>
      {!enough&&<div style={{marginTop:7,fontSize:13,color:"#d97706",fontWeight:700}}>Need {shortfall} more {type==="seats"?"seats":"staff"}</div>}
      {data.sameRoomWarning&&<div style={{marginTop:6,fontSize:12,color:"#ea580c",fontWeight:600}}>⚠️ These buildings used yesterday — system avoids same rooms.</div>}
      {type==="staff"&&data.deptBreakdown?.length>0&&(
        <div style={{marginTop:9,display:"flex",flexWrap:"wrap",gap:6}}>
          {data.deptBreakdown.map(d=>(
            <div key={d.dept} style={{background:"#fff",border:"1.5px solid #e2e8f0",borderRadius:7,padding:"3px 10px",fontSize:11,fontWeight:700}}>
              <span style={{color:"#64748b"}}>{d.dept}: </span>
              <span style={{color:d.available>0?"#15803d":"#dc2626"}}>{d.available}</span>
              {d.external>0&&<span style={{color:"#dc2626"}}> /{d.external}ext</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ══ PDF — Proforma 1 format (2-column) ══ */
function buildRoomHTML(examInfo, buildingName, floorName, roomNo, seats, type) {
  const fmtD = (d) => d ? new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}) : "-";
  const makeSubjectLine = (rows=[]) => {
    const labels = [...new Set(rows.map(r => {
      const code = r?.subject_code || "";
      const name = r?.exam_name || "";
      return code && name ? `${code} - ${name}` : (code || name);
    }).filter(Boolean))];
    if (!labels.length && examInfo?.subject_code) labels.push(examInfo.subject_code);
    return labels.length ? `<div style="border:1px solid #000;padding:5px 10px;margin:-2px 0 8px;font-size:12px;font-weight:700;text-align:center;">SUBJECT: ${labels.join(" | ")}</div>` : "";
  };
  const makeHdr = (title) => `
    <div style="font-family:Arial,sans-serif;text-align:center;margin-bottom:10px;line-height:1.7;">
      <div style="font-weight:700;font-size:13px;text-decoration:underline;">PROFORMA 1</div>
      <div style="font-weight:700;font-size:12px;">ANNA UNIVERSITY EXAMINATIONS - ${title}</div>
      <div style="font-weight:700;font-size:11px;">CENTER CODE-NAME: 8100 UNIVERSITY COLLEGE OF ENGG, BIT CAMPUS, TRICHY.</div>
    </div>
    <div style="display:flex;justify-content:space-between;font-weight:700;font-size:13px;margin-bottom:8px;">
      <span>DATE: ${fmtD(examInfo?.exam_date)}</span>
      <span>SESSION: ${examInfo?.session||"FN"}</span>
    </div>`;
  if (type === "students") {
    if (!seats || seats.length === 0)
      return makeHdr("SEATING ARRANGEMENT") + makeSubjectLine(seats) + `<p style="text-align:center;color:#999;padding:20px;">No students in this room.</p>`;
    const sorted = [...seats].sort((a,b)=>parseInt(a.seat_no.replace("S",""))-parseInt(b.seat_no.replace("S","")));
    const maxSeat=Math.max(...sorted.map(s=>parseInt(s.seat_no.replace("S",""))));
    const colSplit=Math.floor(maxSeat/2)||25;
    const L=sorted.filter(s=>parseInt(s.seat_no.replace("S",""))<=colSplit);
    const R=sorted.filter(s=>parseInt(s.seat_no.replace("S",""))>colSplit);
    const runMap=(col)=>{const r=new Array(col.length).fill(0);let i=0;while(i<col.length){let j=i;while(j<col.length&&col[j].dept===col[i].dept)j++;r[i]=j-i;i=j;}return r;};
    const Lr=runMap(L),Rr=runMap(R);
    const maxRows=Math.max(L.length,R.length);
    const leftPrimary=L[0]?.dept||"";
    const rightPrimary=R[0]?.dept||"";
    const rows=Array.from({length:maxRows},(_,i)=>{
      const ls=L[i],rs=R[i];
      const lCode=examInfo?.subject_code||ls?.subject_code||"";
      const rCode=examInfo?.subject_code||rs?.subject_code||"";
      const leftTD=ls?`<td style="text-align:center;font-weight:700;border:1px solid #000;padding:5px 4px;font-size:12px;">${parseInt(ls.seat_no.replace("S",""))}</td><td style="border:1px solid #000;padding:5px 8px;font-size:11px;">${ls.reg_no}</td>${Lr[i]>0?`<td rowspan="${Lr[i]}" style="text-align:center;vertical-align:middle;font-weight:700;border:1px solid #000;padding:4px 6px;background:#f0f4ff;font-size:12px;">${ls.dept}${lCode?`<br/><small style="font-weight:400;color:#555;font-size:10px;">${lCode}</small>`:""}</td>`:""}`:
        `<td style="border:1px solid #e0e0e0;background:#fafafa;"></td><td style="border:1px solid #e0e0e0;background:#fafafa;"></td><td style="border:1px solid #e0e0e0;background:#fafafa;"></td>`;
      const rightTD=rs?`<td style="text-align:center;font-weight:700;border:1px solid #000;padding:5px 4px;font-size:12px;">${parseInt(rs.seat_no.replace("S",""))}</td><td style="border:1px solid #000;padding:5px 8px;font-size:11px;">${rs.reg_no}</td>${Rr[i]>0?`<td rowspan="${Rr[i]}" style="text-align:center;vertical-align:middle;font-weight:700;border:1px solid #000;padding:4px 6px;background:#fff4f0;font-size:12px;">${rs.dept}${rCode?`<br/><small style="font-weight:400;color:#555;font-size:10px;">${rCode}</small>`:""}</td>`:""}`:
        `<td style="border:1px solid #e0e0e0;background:#fafafa;"></td><td style="border:1px solid #e0e0e0;background:#fafafa;"></td><td style="border:1px solid #e0e0e0;background:#fafafa;"></td>`;
      return `<tr style="background:${i%2===0?"#fff":"#f9f9ff"}">${leftTD}${rightTD}</tr>`;
    }).join("");
    return `${makeHdr("SEATING ARRANGEMENT")}${makeSubjectLine(sorted)}
      <div style="text-align:center;border:2px solid #000;padding:6px 12px;font-weight:700;font-size:13px;margin-bottom:8px;background:#e8f0fe;letter-spacing:.03em;">
        Hall No: ${roomNo} &nbsp;(${floorName?.toUpperCase()} — ${buildingName?.toUpperCase()})
        &nbsp;&nbsp;<span style="font-size:11px;font-weight:400;color:#444;">Total: ${sorted.length} students</span>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed;">
        <colgroup><col style="width:9%;"/><col style="width:28%;"/><col style="width:13%;"/><col style="width:9%;"/><col style="width:28%;"/><col style="width:13%;"/></colgroup>
        <thead>
          <tr><th colspan="3" style="background:#b8cef0;border:1px solid #000;padding:5px;text-align:center;font-size:12px;">Seat No 1 – ${colSplit} &nbsp;·&nbsp; <span style="font-size:11px;font-weight:600;color:#1a1a6e;">${leftPrimary}</span></th>
          <th colspan="3" style="background:#f0c8b8;border:1px solid #000;padding:5px;text-align:center;font-size:12px;">Seat No ${colSplit+1} – ${maxSeat} &nbsp;·&nbsp; <span style="font-size:11px;font-weight:600;color:#6e1a1a;">${rightPrimary}</span></th></tr>
          <tr><th style="background:#dde6f0;border:1px solid #000;padding:5px;">SEAT NO</th><th style="background:#dde6f0;border:1px solid #000;padding:5px;">REGISTER NO</th><th style="background:#dde6f0;border:1px solid #000;padding:5px;">DEPT</th>
          <th style="background:#f0ddd5;border:1px solid #000;padding:5px;">SEAT NO</th><th style="background:#f0ddd5;border:1px solid #000;padding:5px;">REGISTER NO</th><th style="background:#f0ddd5;border:1px solid #000;padding:5px;">DEPT</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="display:flex;justify-content:space-between;margin-top:28px;font-size:12px;font-weight:700;border-top:1px solid #ccc;padding-top:10px;">
        <span>Invigilator Signature: _______________________</span>
        <span>Chief Superintendent: _______________________</span>
      </div>`;
  } else {
    if (!seats || seats.length === 0)
      return makeHdr("STAFF DUTY ALLOTMENT") + makeSubjectLine(seats) + `<p style="text-align:center;color:#999;padding:20px;">No staff assigned to this room.</p>`;
    const rows=seats.map((s,i)=>`<tr style="background:${i%2===0?"#fff":"#fffdf0"}"><td style="border:1px solid #000;padding:5px 8px;text-align:center;font-weight:700;">${i+1}</td><td style="border:1px solid #000;padding:5px 12px;">${s.staff_name}</td><td style="border:1px solid #000;padding:5px 8px;text-align:center;">${s.staff_dept}</td><td style="border:1px solid #000;padding:5px 8px;text-align:center;">${roomNo}</td><td style="border:1px solid #000;padding:5px;text-align:center;width:130px;">__________________</td></tr>`).join("");
    return `${makeHdr("STAFF DUTY ALLOTMENT")}${makeSubjectLine(seats)}
      <div style="text-align:center;border:2px solid #000;padding:6px 12px;font-weight:700;font-size:13px;margin-bottom:8px;background:#fffbe8;">
        Hall No: ${roomNo} — Staff Duty &nbsp;(${floorName?.toUpperCase()} — ${buildingName?.toUpperCase()})
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;">
        <thead><tr><th style="background:#fde68a;border:1px solid #000;padding:5px;width:6%;">#</th><th style="background:#fde68a;border:1px solid #000;padding:5px;">STAFF NAME</th><th style="background:#fde68a;border:1px solid #000;padding:5px;width:12%;">DEPT</th><th style="background:#fde68a;border:1px solid #000;padding:5px;width:10%;">ROOM</th><th style="background:#fde68a;border:1px solid #000;padding:5px;width:22%;">SIGNATURE</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="text-align:right;margin-top:28px;font-size:12px;font-weight:700;border-top:1px solid #ccc;padding-top:10px;">
        Chief Superintendent: _______________________
      </div>`;
  }
}

const A4_CSS = `@page{size:A4;margin:15mm;}body{font-family:Arial,sans-serif;margin:0;padding:16px;color:#000;max-width:210mm;}@media print{.np{display:none;}*{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}`;
const openPDFWindow = (title, bodyContent, btnColor="#1e293b") => {
  const win = window.open("","_blank");
  if(!win){alert("Popup blocked! Please allow popups.");return;}
  win.document.write(`<!DOCTYPE html><html><head><title>${title}</title><style>${A4_CSS}</style></head><body>${bodyContent}
    <div class="np" style="text-align:center;margin-top:24px;display:flex;gap:12px;justify-content:center;">
      <button onclick="window.print()" style="padding:11px 32px;background:${btnColor};color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:700;">🖨️ Print</button>
      <button onclick="window.print()" style="padding:11px 32px;background:#166534;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:700;">📄 Save as PDF</button>
    </div></body></html>`);
  win.document.close();
};

/* ══ External Duty Modal ══ */
function ExternalDutyModal({staffList,onClose,onUpdate}) {
  const [search,setSearch]=useState("");
  const [saving,setSaving]=useState(null);
  const [local,setLocal]=useState(staffList);
  const [notes,setNotes]=useState({});
  const [selectedDate,setSelectedDate]=useState(new Date().toISOString().slice(0,10));
  const [filterDept,setFilterDept]=useState("ALL");
  const [tab,setTab]=useState("all");
  const ref=useRef(null);
  useEffect(()=>{ref.current?.focus();},[]);

  const dateOnly=d=>d?String(d).slice(0,10):"";
  const externalDates=s=>Array.isArray(s.external_dates)?s.external_dates:[];
  const isExternalOnDate=s=>externalDates(s).some(x=>dateOnly(x.duty_date)===selectedDate);
  const isAnyExternal=s=>externalDates(s).length>0||s.external_duty;

  const depts=["ALL",...[...new Set(local.map(s=>s.dept))].sort()];
  const extCount=local.filter(isExternalOnDate).length;
  const deptSummary=[...new Set(local.map(s=>s.dept))].sort().map(d=>({
    dept:d,
    total:local.filter(s=>s.dept===d).length,
    ext:local.filter(s=>s.dept===d&&isExternalOnDate(s)).length
  }));

  const baseList=tab==="external"?local.filter(isAnyExternal):local;
  const filtered=baseList.filter(s=>{
    const ms=s.full_name.toLowerCase().includes(search.toLowerCase())||
              s.dept.toLowerCase().includes(search.toLowerCase())||
              (s.staff_id||"").toLowerCase().includes(search.toLowerCase());
    return ms&&(filterDept==="ALL"||s.dept===filterDept);
  });

  const toggle=async(staff)=>{
    if(!selectedDate){alert("Select external duty date first");return;}
    const nv=!isExternalOnDate(staff);
    const note=notes[staff.id]||"";
    setSaving(staff.id);
    try{
      await fetch(`http://localhost:5000/staff/${staff.id}/external-duty`,{
        method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({external_duty:nv,duty_date:selectedDate,external_duty_note:nv?note:null})
      });
      setLocal(p=>p.map(s=>{
        if(s.id!==staff.id)return s;
        const kept=externalDates(s).filter(x=>dateOnly(x.duty_date)!==selectedDate);
        const nextDates=nv?[...kept,{duty_date:selectedDate,note}]:kept;
        return {...s,external_dates:nextDates,external_duty:nextDates.length>0,external_duty_note:nextDates[0]?.note||null};
      }));
      onUpdate();
    }catch(_){}finally{setSaving(null);}
  };

  const removeSingleDate=async(staff,dutyDate)=>{
    const key=`${staff.id}-${dutyDate}`;
    setSaving(key);
    try{
      await fetch(`http://localhost:5000/staff/${staff.id}/external-duty`,{
        method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({external_duty:false,duty_date:dateOnly(dutyDate)})
      });
      setLocal(p=>p.map(s=>{
        if(s.id!==staff.id)return s;
        const nextDates=externalDates(s).filter(x=>dateOnly(x.duty_date)!==dateOnly(dutyDate));
        return {...s,external_dates:nextDates,external_duty:nextDates.length>0};
      }));
      onUpdate();
    }catch(_){}finally{setSaving(null);}
  };

  const removeAllExternal=async(staff)=>{
    setSaving(staff.id);
    try{
      for(const ed of externalDates(staff)){
        await fetch(`http://localhost:5000/staff/${staff.id}/external-duty`,{
          method:"PATCH",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({external_duty:false,duty_date:dateOnly(ed.duty_date)})
        });
      }
      setLocal(p=>p.map(s=>s.id!==staff.id?s:{...s,external_dates:[],external_duty:false,external_duty_note:null}));
      onUpdate();
    }catch(_){}finally{setSaving(null);}
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:"#fff",border:"2px solid #e2e8f0",borderRadius:20,width:"100%",maxWidth:720,maxHeight:"90vh",display:"flex",flexDirection:"column",overflow:"hidden",boxShadow:"0 24px 64px rgba(0,0,0,0.20)"}}>
        <div style={{padding:"18px 22px 14px",borderBottom:"2px solid #f1f5f9"}}>
          <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:12}}>
            <div>
              <div style={{fontSize:16,fontWeight:800,color:"#0f172a"}}>🚫 External Duty Manager</div>
              <div style={{fontSize:13,color:"#64748b",marginTop:3,fontWeight:500}}>Marked staff are excluded from allotments on that date</div>
            </div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              {extCount>0&&<div style={{fontSize:12,color:"#dc2626",fontWeight:800,background:"#fef2f2",border:"1.5px solid #fecaca",padding:"3px 10px",borderRadius:8}}>{extCount} external on date</div>}
              <button onClick={onClose} style={{background:"#f1f5f9",border:"none",color:"#475569",borderRadius:8,padding:"7px 14px",cursor:"pointer",fontSize:13,fontFamily:"'Plus Jakarta Sans',sans-serif",fontWeight:700}}>✕ Close</button>
            </div>
          </div>
          <div style={{display:"flex",gap:8,marginBottom:14}}>
            <button onClick={()=>{setTab("all");setSearch("");}} style={{padding:"7px 18px",borderRadius:9,border:`2px solid ${tab==="all"?"#93c5fd":"#e2e8f0"}`,background:tab==="all"?"#eff6ff":"#f8fafc",color:tab==="all"?"#2563eb":"#64748b",fontSize:12,fontWeight:800,cursor:"pointer",fontFamily:"'Plus Jakarta Sans',sans-serif",transition:"all .15s"}}>
              All Staff ({local.length})
            </button>
            <button onClick={()=>{setTab("external");setSearch("");}} style={{padding:"7px 18px",borderRadius:9,border:`2px solid ${tab==="external"?"#fecaca":"#e2e8f0"}`,background:tab==="external"?"#fef2f2":"#f8fafc",color:tab==="external"?"#dc2626":"#64748b",fontSize:12,fontWeight:800,cursor:"pointer",fontFamily:"'Plus Jakarta Sans',sans-serif",transition:"all .15s"}}>
              🚫 On External Duty ({local.filter(isAnyExternal).length})
            </button>
          </div>
          {tab==="all"&&(
            <>
              <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:12}}>
                {deptSummary.map(d=>(
                  <div key={d.dept} onClick={()=>setFilterDept(filterDept===d.dept?"ALL":d.dept)} style={{background:filterDept===d.dept?"#eff6ff":"#f8fafc",border:`2px solid ${filterDept===d.dept?"#93c5fd":"#e2e8f0"}`,borderRadius:8,padding:"5px 11px",cursor:"pointer",fontSize:11,fontWeight:700}}>
                    <span style={{color:"#2563eb"}}>{d.dept}</span>
                    <span style={{color:"#94a3b8",margin:"0 4px"}}>·</span>
                    <span style={{color:"#15803d"}}>{d.total-d.ext}</span>
                    {d.ext>0&&<span style={{color:"#dc2626",marginLeft:3}}>/{d.ext}ext</span>}
                  </div>
                ))}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"170px 1fr",gap:8,marginBottom:10}}>
                <input type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}
                  style={{background:"#f8fafc",border:"2px solid #e2e8f0",borderRadius:9,padding:"9px 12px",color:"#0f172a",fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:13,outline:"none"}}/>
                <div style={{background:"#fff7ed",border:"2px solid #fed7aa",borderRadius:9,padding:"9px 12px",fontSize:12,color:"#9a3412",fontWeight:700}}>
                  Staff marked here will be skipped only for this date.
                </div>
              </div>
            </>
          )}
          {tab==="external"&&local.filter(isAnyExternal).length===0&&(
            <div style={{background:"#f0fdf4",border:"2px solid #86efac",borderRadius:10,padding:"12px 16px",marginBottom:10,fontSize:13,color:"#15803d",fontWeight:700,textAlign:"center"}}>
              ✅ No staff are currently on external duty
            </div>
          )}
          <div style={{position:"relative"}}>
            <span style={{position:"absolute",left:11,top:"50%",transform:"translateY(-50%)",color:"#94a3b8",fontSize:14}}>🔍</span>
            <input ref={tab==="all"?ref:undefined}
              placeholder={tab==="external"?"Search external staff…":"Search by name, dept or ID…"}
              value={search} onChange={e=>setSearch(e.target.value)}
              style={{width:"100%",background:"#f8fafc",border:"2px solid #e2e8f0",borderRadius:9,padding:"9px 14px 9px 32px",color:"#0f172a",fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:13,outline:"none"}}/>
          </div>
          <div style={{marginTop:6,fontSize:11,color:"#94a3b8",fontWeight:600}}>{filtered.length}/{tab==="external"?local.filter(isAnyExternal).length:local.length} shown</div>
        </div>
        <div style={{overflowY:"auto",padding:"10px 14px",flex:1}}>
          {tab==="external"&&filtered.map(s=>(
            <div key={s.id} style={{background:"#fef2f2",border:"2px solid #fecaca",borderRadius:10,padding:"12px 14px",marginBottom:8}}>
              <div style={{display:"flex",alignItems:"flex-start",gap:10}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap",marginBottom:8}}>
                    <span style={{fontSize:14,fontWeight:800,color:"#0f172a"}}>{s.full_name}</span>
                    <span style={{fontSize:10,color:"#94a3b8",fontFamily:"monospace"}}>{s.staff_id}</span>
                    <span style={{fontSize:10,background:"#eff6ff",color:"#2563eb",padding:"2px 7px",borderRadius:8,fontWeight:700,border:"1px solid #bfdbfe"}}>{s.dept}</span>
                    <span style={{fontSize:10,background:"#fef2f2",color:"#dc2626",padding:"2px 7px",borderRadius:8,fontWeight:800,border:"1px solid #fecaca"}}>EXTERNAL DUTY</span>
                  </div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                    {externalDates(s).map((ed,i)=>{
                      const key=`${s.id}-${dateOnly(ed.duty_date)}`;
                      return(
                        <div key={i} style={{display:"flex",alignItems:"center",gap:5,background:"#fff",border:"1.5px solid #fecaca",borderRadius:7,padding:"4px 10px",fontSize:11}}>
                          <span style={{fontWeight:700,color:"#dc2626",fontFamily:"monospace"}}>{dateOnly(ed.duty_date)}</span>
                          {ed.note&&<span style={{color:"#64748b",fontWeight:500}}>({ed.note})</span>}
                          <button onClick={()=>removeSingleDate(s,ed.duty_date)} disabled={saving===key}
                            style={{background:"#dc2626",border:"none",color:"#fff",borderRadius:5,padding:"2px 8px",cursor:"pointer",fontSize:10,fontWeight:800,fontFamily:"'Plus Jakarta Sans',sans-serif",marginLeft:2}}>
                            {saving===key?"…":"✕"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <button onClick={()=>removeAllExternal(s)} disabled={saving===s.id}
                  style={{padding:"8px 14px",borderRadius:8,border:"2px solid #fecaca",cursor:"pointer",background:"#dc2626",color:"#fff",fontSize:12,fontWeight:800,fontFamily:"'Plus Jakarta Sans',sans-serif",flexShrink:0,opacity:saving===s.id?.5:1,whiteSpace:"nowrap"}}>
                  {saving===s.id?"…":"🗑 Remove All"}
                </button>
              </div>
            </div>
          ))}
          {tab==="all"&&filtered.map(s=>{const active=isExternalOnDate(s);return(
            <div key={s.id} style={{background:"#f8fafc",border:`2px solid ${active?"#fecaca":"#e2e8f0"}`,borderRadius:10,padding:"10px 14px",marginBottom:7}}>
              <div style={{display:"flex",alignItems:"flex-start",gap:10}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap",marginBottom:4}}>
                    <span style={{fontSize:14,fontWeight:800,color:"#0f172a"}}>{s.full_name}</span>
                    <span style={{fontSize:10,color:"#94a3b8",fontFamily:"monospace"}}>{s.staff_id}</span>
                    <span style={{fontSize:10,background:"#eff6ff",color:"#2563eb",padding:"2px 7px",borderRadius:8,fontWeight:700,border:"1px solid #bfdbfe"}}>{s.dept}</span>
                    {active&&<span style={{fontSize:10,background:"#fef2f2",color:"#dc2626",padding:"2px 7px",borderRadius:8,fontWeight:800,border:"1px solid #fecaca"}}>EXTERNAL ON DATE</span>}
                  </div>
                  {externalDates(s).length>0&&<div style={{fontSize:12,color:"#dc2626",marginBottom:4,fontWeight:600}}>Dates: {externalDates(s).map(x=>`${dateOnly(x.duty_date)}${x.note?` (${x.note})`:""}`).join(", ")}</div>}
                  {!active&&<input placeholder="Note e.g. Anna Univ Chennai…" value={notes[s.id]||""} onChange={e=>setNotes(n=>({...n,[s.id]:e.target.value}))}
                    style={{width:"100%",background:"#fff",border:"1.5px solid #e2e8f0",borderRadius:7,padding:"6px 10px",color:"#475569",fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:12,outline:"none",marginTop:3}}/>}
                </div>
                <button onClick={()=>toggle(s)} disabled={saving===s.id}
                  style={{padding:"7px 13px",borderRadius:8,border:`2px solid ${active?"#86efac":"#fecaca"}`,cursor:"pointer",background:active?"#f0fdf4":"#fef2f2",color:active?"#15803d":"#dc2626",fontSize:12,fontWeight:800,fontFamily:"'Plus Jakarta Sans',sans-serif",flexShrink:0,opacity:saving===s.id?.5:1,whiteSpace:"nowrap"}}>
                  {saving===s.id?"…":active?"✓ Remove Date":"Mark Date"}
                </button>
              </div>
            </div>
          );})}
          {!filtered.length&&(
            <div style={{textAlign:"center",padding:"36px",color:"#94a3b8",fontSize:14,fontWeight:500}}>
              {tab==="external"?"No staff on external duty":"No staff match"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══ Arrear Modal — FIXED: paginated to prevent browser freeze with 1800+ students ══ */
function ArrearModal({students,exams,onClose,onUpdate,showToast}) {
  const [search,setSearch]=useState("");
  const [dept,setDept]=useState("ALL");
  const [examId,setExamId]=useState("");
  const [saving,setSaving]=useState(null);
  const [local,setLocal]=useState(students);
  const [tab,setTab]=useState("all");

  /* ── PAGINATION STATE (prevents rendering 1800 rows at once = browser freeze) ── */
  const PAGE_SIZE = 50;
  const [page,setPage]=useState(0);

  /* ── Reset page whenever filters change ── */
  useEffect(()=>{ setPage(0); },[search,dept,tab,examId]);

  const getArrearExams=s=>Array.isArray(s.arrear_exams)?s.arrear_exams.filter(Boolean):[];
  const hasArrearExam=s=>examId?getArrearExams(s).some(e=>String(e.exam_id)===String(examId)):false;
  const hasAnyArrear=s=>getArrearExams(s).length>0;

  const depts=["ALL",...[...new Set(students.map(s=>s.dept))].sort()];
  const arrearCount=local.filter(hasAnyArrear).length;

  const baseList=tab==="arrear"?local.filter(hasAnyArrear):local;

  /* ── Full filtered list (for count display) ── */
  const filtered=baseList.filter(s=>
    (s.full_name?.toLowerCase().includes(search.toLowerCase())||s.reg_no?.toLowerCase().includes(search.toLowerCase()))&&
    (dept==="ALL"||s.dept===dept)
  );

  /* ── Paginated slice (only these rows get rendered) ── */
  const totalPages=Math.ceil(filtered.length/PAGE_SIZE);
  const paginated=filtered.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);

  const toggle=async(student)=>{
    if(!examId){showToast("Select arrear exam first","error");return;}
    const nv=!hasArrearExam(student);
    setSaving(student.id);
    try{
      await fetch("http://localhost:5000/mark-arrear",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({reg_nos:[student.reg_no],exam_id:examId,is_arrear:nv})
      });
      setLocal(p=>p.map(s=>{
        if(s.id!==student.id)return s;
        const kept=getArrearExams(s).filter(e=>String(e.exam_id)!==String(examId));
        const exam=exams.find(e=>String(e.id)===String(examId));
        const next=nv?[...kept,{exam_id:examId,exam_name:exam?.exam_name,exam_date:exam?.exam_date}]:kept;
        return {...s,arrear_exams:next,is_arrear:next.length>0};
      }));
      onUpdate();
    }catch(_){showToast("Failed","error");}finally{setSaving(null);}
  };

  const removeFromArrear=async(student,specificExamId)=>{
    const key=`${student.id}-${specificExamId}`;
    setSaving(key);
    try{
      await fetch("http://localhost:5000/mark-arrear",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({reg_nos:[student.reg_no],exam_id:specificExamId,is_arrear:false})
      });
      setLocal(p=>p.map(s=>{
        if(s.id!==student.id)return s;
        const next=getArrearExams(s).filter(e=>String(e.exam_id)!==String(specificExamId));
        return {...s,arrear_exams:next,is_arrear:next.length>0};
      }));
      onUpdate();
      showToast("Removed from arrear ✅");
    }catch(_){showToast("Failed","error");}finally{setSaving(null);}
  };

  /* ── Pagination Controls UI ── */
  const PaginationBar = () => {
    if(totalPages<=1) return null;
    return (
      <div style={{
        display:"flex",alignItems:"center",justifyContent:"space-between",
        padding:"12px 14px",borderTop:"2px solid #f1f5f9",background:"#fafafa",
        position:"sticky",bottom:0,
      }}>
        <button
          onClick={()=>setPage(p=>Math.max(0,p-1))}
          disabled={page===0}
          style={{
            padding:"7px 16px",borderRadius:8,border:"2px solid #e2e8f0",
            background:"#fff",color:"#475569",fontWeight:800,fontSize:12,
            cursor:page===0?"not-allowed":"pointer",
            opacity:page===0?0.4:1,
            fontFamily:"'Plus Jakarta Sans',sans-serif",transition:"all .15s",
          }}>← Prev</button>

        <div style={{textAlign:"center"}}>
          <div style={{fontSize:12,fontWeight:800,color:"#0f172a"}}>
            Page {page+1} of {totalPages}
          </div>
          <div style={{fontSize:11,color:"#94a3b8",fontWeight:600,marginTop:2}}>
            Showing {page*PAGE_SIZE+1}–{Math.min((page+1)*PAGE_SIZE,filtered.length)} of {filtered.length} students
          </div>
        </div>

        <button
          onClick={()=>setPage(p=>Math.min(totalPages-1,p+1))}
          disabled={page===totalPages-1}
          style={{
            padding:"7px 16px",borderRadius:8,border:"2px solid #e2e8f0",
            background:"#fff",color:"#475569",fontWeight:800,fontSize:12,
            cursor:page===totalPages-1?"not-allowed":"pointer",
            opacity:page===totalPages-1?0.4:1,
            fontFamily:"'Plus Jakarta Sans',sans-serif",transition:"all .15s",
          }}>Next →</button>
      </div>
    );
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:"#fff",border:"2px solid #e2e8f0",borderRadius:20,width:"100%",maxWidth:700,maxHeight:"90vh",display:"flex",flexDirection:"column",overflow:"hidden",boxShadow:"0 24px 64px rgba(0,0,0,0.20)"}}>

        {/* ── Header ── */}
        <div style={{padding:"18px 22px 14px",borderBottom:"2px solid #f1f5f9",flexShrink:0}}>
          <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:12}}>
            <div>
              <div style={{fontSize:16,fontWeight:800,color:"#0f172a"}}>📋 Arrear Student Manager</div>
              <div style={{fontSize:13,color:"#64748b",marginTop:3,fontWeight:500}}>Mark students writing arrear exams</div>
            </div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              {arrearCount>0&&<div style={{fontSize:12,color:"#b45309",fontWeight:800,background:"#fffbeb",border:"1.5px solid #fde68a",padding:"3px 10px",borderRadius:8}}>{arrearCount} arrear</div>}
              <button onClick={onClose} style={{background:"#f1f5f9",border:"none",color:"#475569",borderRadius:8,padding:"7px 14px",cursor:"pointer",fontSize:13,fontFamily:"'Plus Jakarta Sans',sans-serif",fontWeight:700}}>✕ Close</button>
            </div>
          </div>

          {/* Tabs */}
          <div style={{display:"flex",gap:8,marginBottom:14}}>
            <button onClick={()=>{setTab("all");setSearch("");}} style={{padding:"7px 18px",borderRadius:9,border:`2px solid ${tab==="all"?"#93c5fd":"#e2e8f0"}`,background:tab==="all"?"#eff6ff":"#f8fafc",color:tab==="all"?"#2563eb":"#64748b",fontSize:12,fontWeight:800,cursor:"pointer",fontFamily:"'Plus Jakarta Sans',sans-serif",transition:"all .15s"}}>
              All Students ({local.length})
            </button>
            <button onClick={()=>{setTab("arrear");setSearch("");}} style={{padding:"7px 18px",borderRadius:9,border:`2px solid ${tab==="arrear"?"#fde68a":"#e2e8f0"}`,background:tab==="arrear"?"#fffbeb":"#f8fafc",color:tab==="arrear"?"#b45309":"#64748b",fontSize:12,fontWeight:800,cursor:"pointer",fontFamily:"'Plus Jakarta Sans',sans-serif",transition:"all .15s"}}>
              📋 Currently Arrear ({arrearCount})
            </button>
          </div>

          {tab==="arrear"&&arrearCount===0&&(
            <div style={{background:"#f0fdf4",border:"2px solid #86efac",borderRadius:10,padding:"12px 16px",marginBottom:10,fontSize:13,color:"#15803d",fontWeight:700,textAlign:"center"}}>
              ✅ No students are currently marked as arrear
            </div>
          )}

          {tab==="all"&&(
            <>
              <select value={examId} onChange={e=>setExamId(e.target.value)}
                style={{width:"100%",background:"#f8fafc",border:"2px solid #e2e8f0",borderRadius:9,padding:"9px 13px",color:"#0f172a",fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:13,outline:"none",marginBottom:10,cursor:"pointer",appearance:"none",backgroundImage:"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 12 12'%3E%3Cpath fill='%2364748b' d='M6 8L1 3h10z'/%3E%3C/svg%3E\")",backgroundRepeat:"no-repeat",backgroundPosition:"right 13px center"}}>
                <option value="">— Select arrear exam first —</option>
                {exams.map(e=><option key={e.id} value={e.id}>{e.exam_name} — {fmt(e.exam_date)} [{e.subject_code||"—"}]</option>)}
              </select>
              {!examId&&<div style={{background:"#fff7ed",border:"2px solid #fed7aa",borderRadius:9,padding:"9px 12px",marginBottom:10,fontSize:12,color:"#9a3412",fontWeight:700}}>
                ⚠️ Select an exam above to mark/unmark arrear students for it.
              </div>}
              {/* Dept filter chips */}
              <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:10}}>
                {depts.map(d=>(
                  <button key={d} onClick={()=>setDept(d)} style={{padding:"4px 12px",borderRadius:20,border:`2px solid ${dept===d?"#93c5fd":"#e2e8f0"}`,background:dept===d?"#eff6ff":"#f8fafc",color:dept===d?"#2563eb":"#64748b",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"'Plus Jakarta Sans',sans-serif"}}>
                    {d==="ALL"?"All":d}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Search */}
          <div style={{position:"relative"}}>
            <span style={{position:"absolute",left:11,top:"50%",transform:"translateY(-50%)",color:"#94a3b8",fontSize:14}}>🔍</span>
            <input placeholder={tab==="arrear"?"Search arrear students…":"Search name or reg no…"}
              value={search} onChange={e=>setSearch(e.target.value)}
              style={{width:"100%",background:"#f8fafc",border:"2px solid #e2e8f0",borderRadius:9,padding:"9px 14px 9px 32px",color:"#0f172a",fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:13,outline:"none"}}/>
          </div>
          <div style={{marginTop:5,fontSize:11,color:"#94a3b8",fontWeight:600}}>
            {filtered.length} students
            {totalPages>1&&<span style={{marginLeft:6,color:"#4f46e5",fontWeight:700}}>· Page {page+1}/{totalPages} · Showing {PAGE_SIZE} at a time</span>}
          </div>
        </div>

        {/* ── Scrollable list ── */}
        <div style={{overflowY:"auto",padding:"10px 14px",flex:1}}>

          {/* ARREAR TAB */}
          {tab==="arrear"&&paginated.map(s=>(
            <div key={s.id} style={{background:"#fffbeb",border:"2px solid #fde68a",borderRadius:9,padding:"12px 13px",marginBottom:8}}>
              <div style={{display:"flex",alignItems:"flex-start",gap:10}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap",marginBottom:8}}>
                    <span style={{fontSize:14,fontWeight:800,color:"#0f172a"}}>{s.full_name}</span>
                    <span style={{fontSize:10,color:"#94a3b8",fontFamily:"monospace"}}>{s.reg_no}</span>
                    <span style={{fontSize:10,background:"#eff6ff",color:"#2563eb",padding:"2px 7px",borderRadius:8,fontWeight:700,border:"1px solid #bfdbfe"}}>{s.dept}</span>
                    <span style={{fontSize:10,background:"#fffbeb",color:"#b45309",padding:"2px 7px",borderRadius:8,fontWeight:800,border:"1px solid #fde68a"}}>ARREAR</span>
                  </div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                    {getArrearExams(s).map((ae,i)=>{
                      const key=`${s.id}-${ae.exam_id}`;
                      return(
                        <div key={i} style={{display:"flex",alignItems:"center",gap:6,background:"#fff",border:"1.5px solid #fde68a",borderRadius:7,padding:"5px 10px",fontSize:11}}>
                          <div>
                            <span style={{fontWeight:700,color:"#b45309"}}>{ae.exam_name||`Exam ${ae.exam_id}`}</span>
                            {ae.exam_date&&<span style={{color:"#94a3b8",fontFamily:"monospace",fontSize:10,marginLeft:6}}>{fmt(ae.exam_date)}</span>}
                          </div>
                          <button onClick={()=>removeFromArrear(s,ae.exam_id)} disabled={saving===key}
                            style={{background:"#dc2626",border:"none",color:"#fff",borderRadius:5,padding:"2px 8px",cursor:"pointer",fontSize:10,fontWeight:800,fontFamily:"'Plus Jakarta Sans',sans-serif",marginLeft:2}}>
                            {saving===key?"…":"✕ Remove"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* ALL TAB */}
          {tab==="all"&&paginated.map(s=>{const active=hasArrearExam(s);return(
            <div key={s.id} style={{background:"#f8fafc",border:`2px solid ${active?"#fde68a":"#e2e8f0"}`,borderRadius:9,padding:"9px 13px",marginBottom:6,display:"flex",alignItems:"center",gap:10}}>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap"}}>
                  <span style={{fontSize:14,fontWeight:800,color:"#0f172a"}}>{s.full_name}</span>
                  <span style={{fontSize:10,color:"#94a3b8",fontFamily:"monospace"}}>{s.reg_no}</span>
                  <span style={{fontSize:10,background:"#eff6ff",color:"#2563eb",padding:"2px 7px",borderRadius:8,fontWeight:700,border:"1px solid #bfdbfe"}}>{s.dept}</span>
                  {active&&<span style={{fontSize:10,background:"#fffbeb",color:"#b45309",padding:"2px 7px",borderRadius:8,fontWeight:800,border:"1px solid #fde68a"}}>ARREAR FOR THIS EXAM</span>}
                </div>
                {getArrearExams(s).length>0&&<div style={{fontSize:11,color:"#b45309",marginTop:4,fontWeight:700}}>
                  Arrear exams: {getArrearExams(s).map(e=>e.exam_name||`Exam ${e.exam_id}`).join(", ")}
                </div>}
              </div>
              <button onClick={()=>toggle(s)} disabled={saving===s.id||!examId}
                style={{padding:"6px 12px",borderRadius:7,border:`2px solid ${active?"#86efac":"#fde68a"}`,cursor:examId?"pointer":"not-allowed",background:active?"#f0fdf4":"#fffbeb",color:active?"#15803d":"#b45309",fontSize:12,fontWeight:800,fontFamily:"'Plus Jakarta Sans',sans-serif",flexShrink:0,opacity:(saving===s.id||!examId)?.5:1}}>
                {saving===s.id?"…":active?"✓ Remove Exam":"Mark Exam"}
              </button>
            </div>
          );})}

          {!paginated.length&&(
            <div style={{textAlign:"center",padding:"36px",color:"#94a3b8",fontSize:14,fontWeight:500}}>
              {tab==="arrear"?"No arrear students":"No students match"}
            </div>
          )}
        </div>

        {/* ── Pagination bar (sticky at bottom) ── */}
        <PaginationBar/>
      </div>
    </div>
  );
}

/* ══ DetailTabs ══ */
function DetailTabs({ byBuilding, deptColorMap, roomList }) {
  const [tab, setTab] = useState("students");
  return (
    <div>
      <div style={{display:"flex",gap:9,marginBottom:12}}>
        <button onClick={()=>setTab("students")} style={{padding:"8px 22px",borderRadius:8,border:`2px solid ${tab==="students"?"#93c5fd":"#e2e8f0"}`,background:tab==="students"?"#eff6ff":"#f8fafc",color:tab==="students"?"#2563eb":"#64748b",fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:14,fontWeight:800,cursor:"pointer",transition:"all .15s"}}>🎓 Student Seating</button>
        <button onClick={()=>setTab("staff")} style={{padding:"8px 22px",borderRadius:8,border:`2px solid ${tab==="staff"?"#fde68a":"#e2e8f0"}`,background:tab==="staff"?"#fffbeb":"#f8fafc",color:tab==="staff"?"#b45309":"#64748b",fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:14,fontWeight:800,cursor:"pointer",transition:"all .15s"}}>👨‍🏫 Staff Assignment</button>
      </div>
      {tab==="students"&&(
        <div className="scroll-area" style={{maxHeight:490}}>
          {Object.entries(byBuilding).map(([bldg,floors])=>(
            <div className="building-block" key={bldg}>
              <div className="building-title">🏢 {bldg}</div>
              {Object.entries(floors).map(([floor,rooms])=>(
                <div className="floor-block" key={floor}>
                  <div className="floor-title">📍 {floor}</div>
                  {rooms.map((r,ri)=>{
                    const sorted=[...r.seats].sort((a,b)=>parseInt(a.seat_no.replace("S",""))-parseInt(b.seat_no.replace("S","")));
                    const sNums=sorted.map(s=>parseInt(s.seat_no.replace("S","")));
                    const colSplit=sNums.length?Math.floor(Math.max(...sNums)/2)||25:25;
                    const L=sorted.filter(s=>parseInt(s.seat_no.replace("S",""))<=colSplit);
                    const R=sorted.filter(s=>parseInt(s.seat_no.replace("S",""))>colSplit);
                    const maxRows=Math.max(L.length,R.length,1);
                    const buildRuns=(arr)=>{const rv=new Array(arr.length).fill(0);let i=0;while(i<arr.length){let j=i;while(j<arr.length&&arr[j].dept===arr[i].dept)j++;rv[i]=j-i;i=j;}return rv;};
                    const Lr=buildRuns(L),Rr=buildRuns(R);
                    return(
                      <div className="room-block" key={ri}>
                        <div className="room-header">
                          <div><span className="room-label">Room {r.room}</span>{r.duty[0]&&<span style={{marginLeft:9,fontSize:11,color:"#b45309",fontWeight:700}}>👤 {r.duty[0].staff_name}</span>}</div>
                          <span className="room-count">{r.seats.length} students</span>
                        </div>
                        {r.seats.length>0?(
                          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
                            <thead><tr>
                              {["SEAT","REG NO","DEPT","SEAT","REG NO","DEPT"].map((h,i)=><th key={i} style={{background:"#f1f5f9",color:"#64748b",padding:"4px 6px",textAlign:i===0||i===3?"center":"left",fontSize:10,border:"1px solid #e2e8f0",fontWeight:700}}>{h}</th>)}
                            </tr></thead>
                            <tbody>
                              {Array.from({length:maxRows},(_,i)=>{
                                const ls=L[i],rs=R[i];
                                return(
                                  <tr key={i} style={{background:i%2===0?"#fff":"#f8fafc"}}>
                                    {ls?<><td style={{padding:"3px 6px",textAlign:"center",fontWeight:800,color:"#2563eb",fontFamily:"monospace",fontSize:11,border:"1px solid #e2e8f0"}}>{parseInt(ls.seat_no.replace("S",""))}</td><td style={{padding:"3px 7px",color:"#0f172a",fontSize:11,border:"1px solid #e2e8f0",fontWeight:600}}>{ls.reg_no}</td>{Lr[i]>0?<td rowSpan={Lr[i]} style={{padding:"3px 6px",textAlign:"center",verticalAlign:"middle",border:"1px solid #e2e8f0",background:"#eff6ff"}}><span style={{fontSize:10,fontWeight:800,color:deptColorMap[ls.dept]||"#2563eb"}}>{ls.dept}</span></td>:null}</>:<><td style={{border:"1px solid #e2e8f0"}}></td><td style={{border:"1px solid #e2e8f0"}}></td><td style={{border:"1px solid #e2e8f0"}}></td></>}
                                    {rs?<><td style={{padding:"3px 6px",textAlign:"center",fontWeight:800,color:"#2563eb",fontFamily:"monospace",fontSize:11,border:"1px solid #e2e8f0"}}>{parseInt(rs.seat_no.replace("S",""))}</td><td style={{padding:"3px 7px",color:"#0f172a",fontSize:11,border:"1px solid #e2e8f0",fontWeight:600}}>{rs.reg_no}</td>{Rr[i]>0?<td rowSpan={Rr[i]} style={{padding:"3px 6px",textAlign:"center",verticalAlign:"middle",border:"1px solid #e2e8f0",background:"#f5f3ff"}}><span style={{fontSize:10,fontWeight:800,color:deptColorMap[rs.dept]||"#7c3aed"}}>{rs.dept}</span></td>:null}</>:<><td style={{border:"1px solid #e2e8f0"}}></td><td style={{border:"1px solid #e2e8f0"}}></td><td style={{border:"1px solid #e2e8f0"}}></td></>}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        ):(
                          <div style={{fontSize:12,color:"#94a3b8",textAlign:"center",padding:"10px",fontWeight:500}}>No students allotted</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      {tab==="staff"&&(
        <div className="scroll-area" style={{maxHeight:490}}>
          {(()=>{const noStaff=roomList.filter(r=>r.seats.length>0&&r.duty.length===0);if(!noStaff.length)return null;return(<div style={{background:"#fef2f2",border:"2px solid #fecaca",borderRadius:9,padding:"9px 14px",marginBottom:12,fontSize:13,color:"#dc2626",fontWeight:700}}>⚠️ {noStaff.length} room{noStaff.length>1?"s":""} with students but no staff: <span style={{fontFamily:"monospace",fontWeight:800}}>{noStaff.map(r=>r.room).join(", ")}</span></div>);})()}
          {Object.entries(byBuilding).map(([bldg,floors])=>(
            <div className="building-block" key={bldg}>
              <div className="building-title">🏢 {bldg}</div>
              {Object.entries(floors).map(([floor,rooms])=>(
                <div className="floor-block" key={floor}>
                  <div className="floor-title">📍 {floor}</div>
                  {rooms.map((r,ri)=>(
                    <div className="room-block" key={ri} style={{borderLeft:r.duty.length>0?"3px solid #d97706":"3px solid #e2e8f0"}}>
                      <div style={{display:"flex",alignItems:"center",gap:12}}>
                        <div style={{background:"#fffbeb",border:"2px solid #fde68a",borderRadius:9,padding:"9px 16px",textAlign:"center",minWidth:72,flexShrink:0}}>
                          <div style={{fontFamily:"monospace",fontSize:14,fontWeight:800,color:"#b45309"}}>Room</div>
                          <div style={{fontFamily:"monospace",fontSize:16,fontWeight:800,color:"#0f172a"}}>{r.room}</div>
                        </div>
                        {r.duty.length>0?(
                          <div style={{flex:1}}>
                            {r.duty.map((d,di)=>(
                              <div key={di} style={{display:"flex",alignItems:"center",gap:12,background:"#f8fafc",borderRadius:9,padding:"10px 14px",marginBottom:di<r.duty.length-1?6:0,border:"1.5px solid #e2e8f0"}}>
                                <div style={{width:40,height:40,borderRadius:9,background:"#fffbeb",border:"2px solid #fde68a",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>👤</div>
                                <div style={{flex:1}}>
                                  <div style={{fontSize:14,fontWeight:800,color:"#0f172a"}}>{d.staff_name}</div>
                                  <div style={{fontSize:12,color:"#64748b",marginTop:2,fontWeight:600}}><span style={{background:"#eff6ff",color:"#2563eb",padding:"1px 7px",borderRadius:6,fontSize:11,fontWeight:700,marginRight:7,border:"1px solid #bfdbfe"}}>{d.staff_dept}</span>Dept</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ):(
                          <div style={{flex:1,background:"#fef2f2",borderRadius:9,padding:"14px",display:"flex",alignItems:"center",gap:10,border:"1.5px solid #fecaca"}}>
                            <span style={{fontSize:22}}>⚠️</span>
                            <div><div style={{fontSize:13,fontWeight:800,color:"#dc2626"}}>No Staff Assigned</div><div style={{fontSize:12,color:"#64748b",marginTop:2,fontWeight:500}}>{r.seats.length} students need an invigilator</div></div>
                          </div>
                        )}
                        <div style={{textAlign:"center",flexShrink:0}}>
                          <div style={{fontSize:16,fontWeight:800,color:"#2563eb",fontFamily:"monospace"}}>{r.seats.length}</div>
                          <div style={{fontSize:10,color:"#94a3b8",fontWeight:600}}>students</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════
   MAIN ADMIN DASHBOARD
══════════════════════════════════════════ */
export default function AdminDashboard() {
  const [students,setStudents]=useState([]);
  const [exams,setExams]=useState([]);
  const [buildings,setBuildings]=useState([]);
  const [allStaff,setAllStaff]=useState([]);
  const [examAllotments,setExamAllotments]=useState([{exam_id:"",departments:[]}]);
  const [allotBuildings,setAllotBuildings]=useState([]);
  const [isArrear,setIsArrear]=useState(false);
  const [capInfo,setCapInfo]=useState(null);
  const [capLoading,setCapLoading]=useState(false);
  const [sExamId,setSExamId]=useState("");
  const [sBuildings,setSBuildings]=useState([]);
  const [sDepts,setSDepts]=useState([]);
  const [staffInfo,setStaffInfo]=useState(null);
  const [staffLoading,setStaffLoading]=useState(false);
  const [autoLink,setAutoLink]=useState(true);
  const [sameSessionExams,setSameSessionExams]=useState(null);
  const [selectedStaffExams,setSelectedStaffExams]=useState([]);
  const [examName,setExamName]=useState("");
  const [examDate,setExamDate]=useState("");
  const [subCode,setSubCode]=useState("");
  const [session,setSession]=useState("FN");
  const [startTime,setStartTime]=useState("10:00");
  const [examDepts,setExamDepts]=useState([]);
  const [viewExamId,setViewExamId]=useState("");
  const [allotData,setAllotData]=useState(null);
  const [viewLoading,setViewLoading]=useState(false);
  const [pdfDate,setPdfDate]=useState("");
  const [dateData,setDateData]=useState(null);
  const [dateLoading,setDateLoading]=useState(false);
  const [showExtModal,setShowExtModal]=useState(false);
  const [showArrearModal,setShowArrearModal]=useState(false);
  const [toast,setToast]=useState({show:false,message:"",type:"success"});
  const [loading,setLoading]=useState(false);

  const showToast=(msg,type="success")=>{setToast({show:true,message:msg,type});setTimeout(()=>setToast({show:false,message:"",type:"success"}),4000);};
  const fetchAdmin=()=>fetch("http://localhost:5000/admin-data").then(r=>r.json()).then(d=>{setStudents(d.students||[]);setAllStaff(d.staff||[]);}).catch(()=>showToast("Failed to load data","error"));
  const fetchSetup=()=>fetch("http://localhost:5000/setup-data").then(r=>r.json()).then(d=>{setExams(d.exams||[]);setBuildings(d.buildings||[]);}).catch(()=>showToast("Failed to load setup","error"));
  useEffect(()=>{fetchAdmin();fetchSetup();},[]);

  const depts=[...new Set(students.map(s=>s.dept))].filter(Boolean).sort();
  const deptOpts=depts.map(d=>({value:d,label:d}));
  const bldgOpts=buildings.map(b=>({value:String(b.id),label:b.building_name}));

  const extCount=allStaff.filter(s=>(Array.isArray(s.external_dates)?s.external_dates:s.external_duty)?s.external_duty||s.external_dates?.length>0:false).length;
  const arrearCount=students.filter(s=>Array.isArray(s.arrear_exams)&&s.arrear_exams.filter(Boolean).length>0).length;

  const allSelectedDepts=[...new Set(examAllotments.flatMap(ea=>ea.departments))];

  const checkCap=async()=>{
    if(!allSelectedDepts.length||!allotBuildings.length){setCapInfo(null);return;}
    const firstExamId=examAllotments.find(e=>e.exam_id)?.exam_id||null;
    setCapLoading(true);
    try{const r=await fetch("http://localhost:5000/check-capacity",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({departments:allSelectedDepts,building_ids:allotBuildings,exam_id:firstExamId})});setCapInfo(await r.json());}catch(_){}finally{setCapLoading(false);}
  };
  useEffect(()=>{checkCap();},[JSON.stringify(allSelectedDepts),JSON.stringify(allotBuildings)]);

  const checkStaff=async()=>{
    if(autoLink){
      if(!sExamId){setStaffInfo(null);return;}
      setStaffLoading(true);
      try{const res=await fetch(`http://localhost:5000/allotment-buildings/${sExamId}`);const{building_ids}=await res.json();
        if(!building_ids?.length){setStaffInfo(null);setStaffLoading(false);return;}
        const exam_ids=selectedStaffExams.length?selectedStaffExams:[sExamId];
        const r=await fetch("http://localhost:5000/check-staff",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({building_ids,departments:sDepts,exam_ids})});setStaffInfo(await r.json());
      }catch(_){setStaffInfo(null);}finally{setStaffLoading(false);}
      return;
    }
    if(!sBuildings.length){setStaffInfo(null);return;}
    setStaffLoading(true);
    try{const exam_ids=selectedStaffExams.length?selectedStaffExams:[sExamId];const r=await fetch("http://localhost:5000/check-staff",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({building_ids:sBuildings,departments:sDepts,exam_ids})});setStaffInfo(await r.json());}catch(_){setStaffInfo(null);}finally{setStaffLoading(false);}
  };
  useEffect(()=>{checkStaff();},[sBuildings,sDepts,sExamId,autoLink,JSON.stringify(selectedStaffExams)]);

  const updateAllotRow=(idx,field,val)=>setExamAllotments(prev=>prev.map((r,i)=>i===idx?{...r,[field]:val}:r));
  const addAllotRow=()=>setExamAllotments(prev=>[...prev,{exam_id:"",departments:[]}]);
  const removeAllotRow=(idx)=>setExamAllotments(prev=>prev.filter((_,i)=>i!==idx));
  const usedDeptsInOtherRows=(rowIdx)=>examAllotments.flatMap((r,i)=>i!==rowIdx?r.departments:[]);
  const getExamDepts=(examId)=>exams.find(e=>String(e.id)===String(examId))?.depts||[];

  const addExam=async()=>{
    if(!examName.trim()||!examDate){showToast("Fill exam name and date","error");return;}
    setLoading(true);
    try{const r=await fetch("http://localhost:5000/add-exam",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({exam_name:examName,exam_date:examDate,subject_code:subCode,session,start_time:startTime,departments:examDepts})});const d=await r.json();showToast(d.message||"Added ✅");setExamName("");setExamDate("");setSubCode("");setSession("FN");setStartTime("10:00");setExamDepts([]);fetchSetup();}
    catch{showToast("Failed","error");}finally{setLoading(false);}
  };

  const deleteExam=async(id,name)=>{
    if(!window.confirm(`Delete "${name}"?\nAll allotments will be removed.`))return;
    setLoading(true);
    try{const r=await fetch(`http://localhost:5000/delete-exam/${id}`,{method:"DELETE"});const d=await r.json();if(!r.ok)throw new Error(d.error);showToast(d.message||"Deleted ✅");fetchSetup();if(viewExamId===String(id)){setViewExamId("");setAllotData(null);}}
    catch(e){showToast(e.message||"Failed","error");}finally{setLoading(false);}
  };

  const handleAllot=async()=>{
    const valid=examAllotments.filter(ea=>ea.exam_id&&ea.departments.length>0);
    if(!valid.length){showToast("Add at least one exam with departments","error");return;}
    if(!allotBuildings.length){showToast("Select buildings","error");return;}
    if(capInfo&&!capInfo.enough&&!window.confirm(`Seats insufficient (${capInfo.shortfall} short). Continue?`))return;
    setLoading(true);
    try{const r=await fetch("http://localhost:5000/allot-smart",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({exam_allotments:valid,building_ids:allotBuildings,is_arrear:isArrear})});const d=await r.json();if(!r.ok)throw new Error(d.error);showToast(d.message||"Allotted ✅");}
    catch(e){showToast(e.message||"Allotment failed","error");}finally{setLoading(false);}
  };

  const loadSameSessionExams=async(examId)=>{
    if(!examId){setSameSessionExams(null);setSelectedStaffExams([]);return;}
    try{const r=await fetch(`http://localhost:5000/exams-same-session/${examId}`);const d=await r.json();setSameSessionExams(d);setSelectedStaffExams((d.exams||[]).filter(e=>e.roomCount>0).map(e=>String(e.id)));}catch(_){setSameSessionExams(null);}
  };

  const allotStaff=async()=>{
    const examIds=selectedStaffExams.length?selectedStaffExams:[sExamId];
    if(!examIds.filter(Boolean).length){showToast("Select exam","error");return;}
    setLoading(true);
    try{const body={exam_ids:examIds,departments:sDepts};if(!autoLink&&sBuildings.length)body.building_ids=sBuildings;const r=await fetch("http://localhost:5000/allot-staff",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw new Error(d.error);showToast(d.message||"Allotted ✅");}catch(e){showToast(e.message||"Failed","error");}finally{setLoading(false);}
  };

  const loadDateAllotment=async()=>{
    if(!pdfDate){showToast("Select a date","error");return;}
    setDateLoading(true);setDateData(null);
    try{const r=await fetch(`http://localhost:5000/allotment-by-date/${pdfDate}`);const d=await r.json();setDateData(d);}
    catch{showToast("Failed to load","error");}finally{setDateLoading(false);}
  };

  const deptColorMap={};depts.forEach((d,i)=>{deptColorMap[d]=DEPT_COLORS[i%DEPT_COLORS.length];});

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        .adm-bg { position: fixed; inset: 0; z-index: 0; background: linear-gradient(155deg, #eef2ff 0%, #e0f2fe 18%, #f0fdf4 36%, #fffbeb 54%, #fdf4ff 72%, #ecfeff 90%, #eef2ff 100%); }
        .adm-blob { position: fixed; border-radius: 50%; filter: blur(100px); opacity: 0.40; z-index: 0; pointer-events: none; }
        .adm-blob-1 { width:600px;height:600px; background:radial-gradient(circle,#818cf8,#6366f1); top:-180px;left:-120px; }
        .adm-blob-2 { width:450px;height:450px; background:radial-gradient(circle,#34d399,#0891b2); bottom:40px;right:-100px; }
        .adm-blob-3 { width:300px;height:300px; background:radial-gradient(circle,#fbbf24,#f472b6); top:35%;left:50%; }
        .adm-hero { position: relative; z-index: 1; background: linear-gradient(135deg, #1e3a8a 0%, #312e81 40%, #4f46e5 75%, #7c3aed 100%); padding: 40px 32px 88px; overflow: hidden; }
        .adm-hero::before { content:''; position:absolute; inset:0; background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='0.04'%3E%3Cpath d='M0 0h60v60H0z'/%3E%3Cpath fill='none' stroke='%23fff' stroke-opacity='.04' d='M0 30h60M30 0v60'/%3E%3C/g%3E%3C/svg%3E"); }
        .adm-hero-inner { max-width:1200px; margin:0 auto; display:flex; align-items:center; justify-content:space-between; gap:20px; flex-wrap:wrap; }
        .adm-hero-tag { display:inline-flex; align-items:center; gap:7px; background:rgba(255,255,255,0.16); border:1px solid rgba(255,255,255,0.28); border-radius:50px; padding:5px 14px; margin-bottom:12px; font-size:11px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; backdrop-filter:blur(8px); color:rgba(255,255,255,.9); }
        .adm-hero h1 { font-size:clamp(22px,3.2vw,36px); font-weight:800; color:#fff; letter-spacing:-.02em; margin-bottom:5px; line-height:1.15; }
        .adm-hero p  { font-size:14px; color:rgba(255,255,255,.7); font-weight:500; }
        .adm-hero-stats { display:flex; gap:18px; flex-wrap:wrap; }
        .adm-hero-stat { background:rgba(255,255,255,0.14); border:1px solid rgba(255,255,255,.22); border-radius:14px; padding:14px 20px; text-align:center; backdrop-filter:blur(10px); min-width:80px; }
        .adm-hero-stat .v { font-size:26px; font-weight:800; color:#fff; font-variant-numeric:tabular-nums; line-height:1; }
        .adm-hero-stat .k { font-size:10px; color:rgba(255,255,255,.65); text-transform:uppercase; letter-spacing:.07em; margin-top:5px; font-weight:700; }
        .adm-root { font-family:'Plus Jakarta Sans',sans-serif; min-height:100vh; color:#0f172a; position:relative; padding-bottom:60px; }
        .adm-content { position: relative; z-index: 1; max-width: 1200px; margin: -36px auto 0; padding: 0 24px 40px; }
        .toast{position:fixed;top:24px;right:24px;z-index:9999;padding:13px 18px;border-radius:11px;font-size:14px;font-weight:700;display:flex;align-items:center;gap:9px;box-shadow:0 8px 32px rgba(0,0,0,.15);animation:slideIn .3s ease;max-width:440px;}
        .toast.success{background:#f0fdf4;border:2px solid #86efac;color:#15803d;}
        .toast.error{background:#fef2f2;border:2px solid #fecaca;color:#dc2626;}
        @keyframes slideIn{from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:translateX(0)}}
        .adm-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;}
        @media(max-width:860px){.adm-grid{grid-template-columns:1fr;}}
        .span-full{grid-column:1/-1;}
        .adm-card{ background:#ffffff; border:1.5px solid #e2e8f0; border-radius:16px; padding:22px 24px; box-shadow:0 2px 12px rgba(0,0,0,.05); transition:box-shadow .2s; }
        .adm-card:hover { box-shadow:0 6px 28px rgba(0,0,0,.09); }
        .adm-card-header{display:flex;align-items:center;gap:10px;margin-bottom:16px;}
        .adm-card-icon{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0;}
        .icon-blue{background:#eff6ff;}.icon-green{background:#f0fdf4;}.icon-amber{background:#fffbeb;}.icon-purple{background:#f5f3ff;}.icon-cyan{background:#ecfeff;}.icon-red{background:#fef2f2;}
        .adm-card-header h2{font-size:15px;font-weight:800;color:#0f172a;}
        .adm-card-header span{font-size:11px;color:#64748b;font-weight:500;}
        .adm-input{width:100%;background:#f8fafc;border:2px solid #e2e8f0;border-radius:9px;padding:9px 13px;color:#0f172a;font-family:'Plus Jakarta Sans',sans-serif;font-size:13px;outline:none;transition:border-color .2s;margin-bottom:10px;}
        .adm-input:focus{border-color:#4f46e5;}
        .adm-input::placeholder{color:#94a3b8;}
        .adm-select{width:100%;background:#f8fafc;border:2px solid #e2e8f0;border-radius:9px;padding:9px 13px;color:#0f172a;font-family:'Plus Jakarta Sans',sans-serif;font-size:13px;outline:none;transition:border-color .2s;margin-bottom:10px;cursor:pointer;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 12 12'%3E%3Cpath fill='%2364748b' d='M6 8L1 3h10z'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 13px center;}
        .adm-select:focus{border-color:#4f46e5;}
        .adm-label{display:block;font-size:11px;font-weight:700;color:#64748b;margin-bottom:5px;text-transform:uppercase;letter-spacing:.05em;}
        .mini-btn{background:#f1f5f9;border:1.5px solid #e2e8f0;color:#475569;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;font-family:'Plus Jakarta Sans',sans-serif;transition:all .15s;}
        .mini-btn:hover{border-color:#4f46e5;color:#4f46e5;background:#eff6ff;}
        .adm-btn{width:100%;padding:11px;border:none;border-radius:9px;font-family:'Plus Jakarta Sans',sans-serif;font-size:14px;font-weight:800;cursor:pointer;transition:all .2s;display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:8px;}
        .adm-btn:disabled{opacity:.5;cursor:not-allowed;}
        .btn-blue{background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;box-shadow:0 3px 10px rgba(79,70,229,.3);}.btn-blue:hover:not(:disabled){filter:brightness(1.08);transform:translateY(-1px);}
        .btn-green{background:linear-gradient(135deg,#16a34a,#059669);color:#fff;box-shadow:0 3px 10px rgba(5,150,105,.3);}.btn-green:hover:not(:disabled){filter:brightness(1.08);transform:translateY(-1px);}
        .btn-amber{background:linear-gradient(135deg,#d97706,#ea580c);color:#fff;box-shadow:0 3px 10px rgba(234,88,12,.3);}.btn-amber:hover:not(:disabled){filter:brightness(1.08);transform:translateY(-1px);}
        .btn-red{background:linear-gradient(135deg,#dc2626,#b91c1c);color:#fff;box-shadow:0 3px 10px rgba(220,38,38,.3);}.btn-red:hover:not(:disabled){filter:brightness(1.08);transform:translateY(-1px);}
        .btn-purple{background:linear-gradient(135deg,#7c3aed,#6d28d9);color:#fff;box-shadow:0 3px 10px rgba(124,58,237,.3);}.btn-purple:hover:not(:disabled){filter:brightness(1.08);transform:translateY(-1px);}
        .btn-delete{background:#fef2f2;border:2px solid #fecaca;color:#dc2626;padding:5px 9px;border-radius:6px;font-size:12px;cursor:pointer;font-family:'Plus Jakarta Sans',sans-serif;transition:all .2s;flex-shrink:0;font-weight:700;}
        .btn-delete:hover{background:#fee2e2;border-color:#f87171;}
        .exams-list{display:flex;flex-direction:column;gap:6px;max-height:290px;overflow-y:auto;padding-right:2px;}
        .exams-list::-webkit-scrollbar{width:3px;}.exams-list::-webkit-scrollbar-thumb{background:#e2e8f0;border-radius:3px;}
        .exam-item{display:flex;align-items:center;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:10px;padding:9px 13px;gap:8px;transition:border-color .2s;}
        .exam-item:hover{border-color:#a5b4fc;}
        .exam-dot{width:7px;height:7px;border-radius:50%;flex-shrink:0;}
        .dot-upcoming{background:#4f46e5;}.dot-finished{background:#16a34a;}
        .exam-name{font-size:13px;font-weight:700;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
        .exam-meta{font-size:10px;color:#64748b;margin-top:2px;font-family:'DM Mono',monospace;font-weight:500;}
        .scroll-area{max-height:460px;overflow-y:auto;padding-right:2px;}
        .scroll-area::-webkit-scrollbar{width:3px;}.scroll-area::-webkit-scrollbar-thumb{background:#e2e8f0;border-radius:3px;}
        .building-block{margin-bottom:18px;}
        .building-title{font-size:14px;font-weight:800;color:#0f172a;margin-bottom:9px;display:flex;align-items:center;gap:7px;}
        .building-title::before{content:'';display:inline-block;width:3px;height:14px;background:#4f46e5;border-radius:2px;}
        .floor-block{margin-left:9px;margin-bottom:11px;}
        .floor-title{font-size:10px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px;}
        .room-block{background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:10px;padding:11px 14px;margin-bottom:6px;}
        .room-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:7px;gap:7px;flex-wrap:wrap;}
        .room-label{font-family:'DM Mono',monospace;font-size:12px;font-weight:500;color:#0f172a;}
        .room-count{font-size:10px;color:#64748b;background:#fff;padding:2px 7px;border-radius:6px;border:1.5px solid #e2e8f0;font-weight:700;}
        .adm-divider{height:2px;background:#f1f5f9;margin:12px 0;}
        .row-2{display:grid;grid-template-columns:1fr 1fr;gap:9px;}
        .toggle-row{display:flex;align-items:center;gap:9px;margin-bottom:10px;padding:9px 11px;background:#f8fafc;border:2px solid #e2e8f0;border-radius:9px;cursor:pointer;transition:border-color .2s;}
        .toggle-row:hover{border-color:#4f46e5;}
        .toggle-row input[type=checkbox]{accent-color:#4f46e5;width:16px;height:16px;cursor:pointer;}
        .info-box{background:#eff6ff;border:2px solid #bfdbfe;border-radius:9px;padding:9px 12px;margin-bottom:12px;font-size:13px;color:#1e40af;font-weight:600;}
        .allot-row{background:#f8fafc;border:2px solid #e2e8f0;border-radius:11px;padding:14px;margin-bottom:10px;position:relative;}
        .allot-row-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}
        .exam-tag{font-size:11px;font-weight:800;color:#4f46e5;background:#eff6ff;padding:3px 10px;border-radius:12px;border:1.5px solid #c7d2fe;}
        .fetch-btn{padding:9px 16px;background:linear-gradient(135deg,#0891b2,#0e7490);color:#fff;border:none;border-radius:8px;font-family:'Plus Jakarta Sans',sans-serif;font-size:13px;font-weight:700;cursor:pointer;transition:all .2s;white-space:nowrap;box-shadow:0 2px 8px rgba(8,145,178,.25);}
        .fetch-btn:hover{filter:brightness(1.08);}.fetch-btn:disabled{opacity:.5;cursor:not-allowed;}
        @media(max-width:700px){.adm-hero{padding:32px 20px 76px;}.adm-content{padding:0 16px 40px;}}
      `}</style>

      {toast.show&&<div className={`toast ${toast.type}`}><span>{toast.type==="success"?"✓":"✕"}</span>{toast.message}</div>}
      {showExtModal&&<ExternalDutyModal staffList={allStaff} onClose={()=>setShowExtModal(false)} onUpdate={fetchAdmin}/>}
      {showArrearModal&&<ArrearModal students={students} exams={exams} onClose={()=>setShowArrearModal(false)} onUpdate={fetchAdmin} showToast={showToast}/>}

      <div className="adm-root">
        <div className="adm-bg"/>
        <div className="adm-blob adm-blob-1"/>
        <div className="adm-blob adm-blob-2"/>
        <div className="adm-blob adm-blob-3"/>

        <div className="adm-hero">
          <div className="adm-hero-inner">
            <div className="adm-hero-left">
              <div className="adm-hero-tag">🛡️ Admin Portal</div>
              <h1>Admin Dashboard</h1>
              <p>Manage exams · Smart allotment · Per-dept exam assignment</p>
            </div>
            <div className="adm-hero-stats">
              {[{val:students.length,key:"Students"},{val:exams.length,key:"Exams"},{val:buildings.length,key:"Buildings"},{val:depts.length,key:"Depts"}].map(s=>(
                <div className="adm-hero-stat" key={s.key}>
                  <div className="v">{s.val}</div>
                  <div className="k">{s.key}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="adm-content">
          <div style={{display:"flex",gap:10,marginBottom:18,flexWrap:"wrap"}}>
            <div style={{background:"#fef2f2",border:"2px solid #fecaca",borderRadius:10,padding:"8px 16px",display:"flex",alignItems:"center",gap:10,cursor:"pointer"}} onClick={()=>setShowExtModal(true)}>
              <span style={{fontSize:20,fontWeight:800,fontFamily:"'DM Mono',monospace",color:"#dc2626"}}>{extCount}</span>
              <span style={{fontSize:11,color:"#dc2626",fontWeight:700,textTransform:"uppercase",letterSpacing:".05em"}}>Ext. Duty</span>
            </div>
            <div style={{background:"#fffbeb",border:"2px solid #fde68a",borderRadius:10,padding:"8px 16px",display:"flex",alignItems:"center",gap:10,cursor:"pointer"}} onClick={()=>setShowArrearModal(true)}>
              <span style={{fontSize:20,fontWeight:800,fontFamily:"'DM Mono',monospace",color:"#d97706"}}>{arrearCount}</span>
              <span style={{fontSize:11,color:"#d97706",fontWeight:700,textTransform:"uppercase",letterSpacing:".05em"}}>Arrear Students</span>
            </div>
          </div>

          <div className="adm-grid">

            {/* ADD EXAM */}
            <div className="adm-card">
              <div className="adm-card-header"><div className="adm-card-icon icon-blue">📅</div><div><h2>Add Exam</h2><span>With subject code, session, depts</span></div></div>
              <label className="adm-label">Exam Name</label>
              <input className="adm-input" placeholder="e.g. Engineering Mathematics II" value={examName} onChange={e=>setExamName(e.target.value)}/>
              <div className="row-2">
                <div><label className="adm-label">Subject Code</label><input className="adm-input" placeholder="MA8251" value={subCode} onChange={e=>setSubCode(e.target.value)}/></div>
                <div><label className="adm-label">Date</label><input type="date" className="adm-input" value={examDate} onChange={e=>setExamDate(e.target.value)}/></div>
              </div>
              <div className="row-2">
                <div><label className="adm-label">Session</label>
                  <select className="adm-select" value={session} onChange={e=>setSession(e.target.value)}>
                    <option value="FN">Forenoon (FN)</option><option value="AN">Afternoon (AN)</option>
                  </select>
                </div>
                <div><label className="adm-label">Time</label><input type="time" className="adm-input" value={startTime} onChange={e=>setStartTime(e.target.value)}/></div>
              </div>
              <ChipPicker label="Departments writing this exam (optional)" options={deptOpts} selected={examDepts} onChange={setExamDepts} colorScheme="blue"/>
              <button className="adm-btn btn-blue" onClick={addExam} disabled={loading}>＋ Add Exam</button>
            </div>

            {/* EXAMS LIST */}
            <div className="adm-card">
              <div className="adm-card-header"><div className="adm-card-icon icon-purple">📋</div><div><h2>Scheduled Exams</h2><span>{exams.length} exam{exams.length!==1?"s":""}</span></div></div>
              {!exams.length?<div style={{textAlign:"center",padding:"24px",color:"#94a3b8",fontSize:14}}>No exams yet.</div>:(
                <div className="exams-list">
                  {exams.map(e=>{const fin=e.status==="finished";return(
                    <div className="exam-item" key={e.id}>
                      <div className={`exam-dot ${fin?"dot-finished":"dot-upcoming"}`}/>
                      <div style={{flex:1,minWidth:0}}>
                        <div className="exam-name">{e.exam_name}</div>
                        <div className="exam-meta">{e.subject_code||"—"} · {sessLabel(e.session)} · {fmtTime(e.start_time)}</div>
                        {e.depts?.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:3,marginTop:4}}>
                          {e.depts.map(d=><span key={d} style={{fontSize:9,background:"#eff6ff",color:"#4f46e5",padding:"1px 6px",borderRadius:8,fontWeight:800,border:"1px solid #c7d2fe"}}>{d}</span>)}
                        </div>}
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:6,flexShrink:0}}>
                        <span style={{fontFamily:"'DM Mono',monospace",fontSize:10,color:"#4f46e5",background:"#eff6ff",padding:"2px 8px",borderRadius:10,fontWeight:600,border:"1px solid #c7d2fe"}}>{fmt(e.exam_date)}</span>
                        <span style={{fontSize:9,fontWeight:800,padding:"2px 6px",borderRadius:10,background:fin?"#f0fdf4":"#eff6ff",color:fin?"#15803d":"#4f46e5",border:`1.5px solid ${fin?"#86efac":"#c7d2fe"}`}}>{fin?"✓ Done":"Live"}</span>
                        <button className="btn-delete" disabled={loading} onClick={()=>deleteExam(e.id,e.exam_name)}>🗑</button>
                      </div>
                    </div>
                  );})}
                </div>
              )}
            </div>

            {/* ALLOT STUDENTS */}
            <div className="adm-card">
              <div className="adm-card-header"><div className="adm-card-icon icon-green">🏫</div><div><h2>Allot Students</h2><span>Different depts can have different exams on same date</span></div></div>
              <div className="info-box">ℹ️ Add one row per exam. If CSE writes Tamil and ECE writes Maths on the same day — add both rows.</div>
              {examAllotments.map((row,idx)=>{
                const takenDepts=usedDeptsInOtherRows(idx);
                const availDepts=deptOpts.filter(o=>!takenDepts.includes(o.value));
                const autoFill=getExamDepts(row.exam_id);
                return (
                  <div className="allot-row" key={idx}>
                    <div className="allot-row-header">
                      <span className="exam-tag">Exam {idx+1}</span>
                      <div style={{display:"flex",gap:7,alignItems:"center"}}>
                        {autoFill.length>0&&row.departments.length===0&&(
                          <button onClick={()=>updateAllotRow(idx,"departments",autoFill)} style={{fontSize:10,background:"#f0fdf4",border:"1.5px solid #86efac",color:"#15803d",padding:"3px 9px",borderRadius:8,cursor:"pointer",fontFamily:"'Plus Jakarta Sans',sans-serif",fontWeight:800}}>Use saved depts ({autoFill.join(", ")})</button>
                        )}
                        {examAllotments.length>1&&<button onClick={()=>removeAllotRow(idx)} style={{background:"#fef2f2",border:"1.5px solid #fecaca",color:"#dc2626",borderRadius:6,padding:"3px 9px",cursor:"pointer",fontSize:11,fontFamily:"'Plus Jakarta Sans',sans-serif",fontWeight:700}}>✕</button>}
                      </div>
                    </div>
                    <label className="adm-label">Select Exam</label>
                    <select className="adm-select" value={row.exam_id} onChange={e=>updateAllotRow(idx,"exam_id",e.target.value)}>
                      <option value="">— Choose Exam —</option>
                      {exams.map(e=><option key={e.id} value={e.id}>{e.exam_name} · {fmt(e.exam_date)} [{e.subject_code||"—"}]</option>)}
                    </select>
                    <ChipPicker label="Departments writing this exam" options={availDepts} selected={row.departments} onChange={v=>updateAllotRow(idx,"departments",v)} colorScheme="blue"/>
                  </div>
                );
              })}
              <button onClick={addAllotRow} style={{width:"100%",padding:"9px",border:"2px dashed #cbd5e1",borderRadius:9,background:"transparent",color:"#64748b",fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:13,cursor:"pointer",marginBottom:12,fontWeight:700,transition:"all .2s"}} onMouseEnter={e=>e.target.style.borderColor="#4f46e5"} onMouseLeave={e=>e.target.style.borderColor="#cbd5e1"}>
                ＋ Add another exam (different dept, same date)
              </button>
              <ChipPicker label="Select Buildings" options={bldgOpts} selected={allotBuildings} onChange={setAllotBuildings} colorScheme="green"/>
              {capLoading&&<div style={{fontSize:13,color:"#64748b",marginBottom:7,fontWeight:600}}>Checking capacity…</div>}
              {capInfo&&<SufficiencyBar data={capInfo} type="seats"/>}
              <label className="toggle-row" onClick={()=>setIsArrear(!isArrear)}>
                <input type="checkbox" checked={isArrear} onChange={()=>{}} style={{pointerEvents:"none"}}/>
                <div><div style={{fontSize:14,fontWeight:700,color:"#0f172a"}}>Arrear Students Only</div><div style={{fontSize:12,color:"#64748b",fontWeight:500}}>Only allot arrear-marked students ({arrearCount} marked)</div></div>
              </label>
              <button className="adm-btn btn-green" onClick={handleAllot} disabled={loading}>🚀 {isArrear?"Allot Arrear":"Allot Students"}</button>
            </div>

            {/* ALLOT STAFF */}
            <div className="adm-card">
              <div className="adm-card-header"><div className="adm-card-icon icon-amber">👨‍🏫</div><div><h2>Allot Staff</h2><span>1 staff per room · No collision across same-session exams</span></div></div>
              {extCount>0&&<div style={{background:"#fef2f2",border:"2px solid #fecaca",borderRadius:9,padding:"8px 12px",marginBottom:11,fontSize:13,color:"#dc2626",display:"flex",alignItems:"center",justifyContent:"space-between",gap:7,fontWeight:700}}>
                <span>🚫 {extCount} staff on external duty — excluded</span>
                <button onClick={()=>setShowExtModal(true)} style={{background:"#dc2626",border:"none",color:"#fff",borderRadius:6,padding:"3px 10px",cursor:"pointer",fontSize:12,fontWeight:800,fontFamily:"'Plus Jakarta Sans',sans-serif"}}>Manage</button>
              </div>}
              <label className="adm-label">Step 1 — Pick any exam on the date you want to allot</label>
              <select className="adm-select" value={sExamId} onChange={e=>{setSExamId(e.target.value);loadSameSessionExams(e.target.value);}}>
                <option value="">— Choose Exam —</option>
                {exams.map(e=><option key={e.id} value={e.id}>{e.exam_name} · {fmt(e.exam_date)} [{e.status==="finished"?"✓":"Live"}]</option>)}
              </select>
              {sameSessionExams&&(
                <div style={{background:"#f8fafc",border:"2px solid #e2e8f0",borderRadius:11,padding:"12px 14px",marginBottom:12}}>
                  <div style={{fontSize:11,fontWeight:800,color:"#64748b",textTransform:"uppercase",letterSpacing:".06em",marginBottom:10}}>
                    📅 {fmt(sameSessionExams.date)} · {sameSessionExams.session==="FN"?"Forenoon":"Afternoon"} — All exams:
                  </div>
                  {(sameSessionExams.exams||[]).map(e=>{
                    const sel=selectedStaffExams.includes(String(e.id));
                    const hasRooms=e.roomCount>0;
                    return(
                      <div key={e.id} onClick={()=>hasRooms&&setSelectedStaffExams(prev=>sel?prev.filter(x=>x!==String(e.id)):[...prev,String(e.id)])}
                        style={{display:"flex",alignItems:"center",gap:11,background:sel?"#f0fdf4":"#fff",border:`2px solid ${sel?"#86efac":"#e2e8f0"}`,borderRadius:9,padding:"9px 13px",marginBottom:7,cursor:hasRooms?"pointer":"default",opacity:hasRooms?1:0.5,transition:"all .15s"}}>
                        <div style={{width:18,height:18,borderRadius:5,border:`2px solid ${sel?"#16a34a":"#cbd5e1"}`,background:sel?"#16a34a":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                          {sel&&<span style={{color:"#fff",fontSize:11,fontWeight:800}}>✓</span>}
                        </div>
                        <div style={{flex:1}}>
                          <div style={{fontSize:13,fontWeight:800,color:"#0f172a"}}>{e.exam_name}{e.subject_code&&<span style={{marginLeft:7,fontSize:11,color:"#94a3b8",fontFamily:"'DM Mono',monospace",fontWeight:500}}>[{e.subject_code}]</span>}</div>
                          <div style={{fontSize:12,color:"#64748b",marginTop:2,fontWeight:600}}>{hasRooms?<span style={{color:"#15803d"}}>✅ {e.roomCount} rooms · {e.studentCount} students</span>:<span style={{color:"#dc2626"}}>⚠️ No students allotted yet</span>}</div>
                        </div>
                        {sel&&<span style={{fontSize:11,fontWeight:800,color:"#15803d",background:"#f0fdf4",padding:"2px 9px",borderRadius:7,border:"1.5px solid #86efac"}}>Selected</span>}
                      </div>
                    );
                  })}
                  {selectedStaffExams.length>0&&(()=>{
                    const selExams=(sameSessionExams.exams||[]).filter(e=>selectedStaffExams.includes(String(e.id)));
                    const totalRooms=selExams.reduce((s,e)=>s+e.roomCount,0);
                    const totalStudents=selExams.reduce((s,e)=>s+e.studentCount,0);
                    return(<div style={{background:"#ecfeff",border:"2px solid #a5f3fc",borderRadius:9,padding:"9px 13px",marginTop:9}}>
                      <div style={{fontSize:13,color:"#0e7490",fontWeight:800}}>📊 {selectedStaffExams.length} exam{selectedStaffExams.length>1?"s":""} selected · {totalRooms} total rooms · {totalStudents} students</div>
                      <div style={{fontSize:12,color:"#0891b2",marginTop:3,fontWeight:600}}>Staff assigned collision-free: 1 per room across all selected exams</div>
                    </div>);
                  })()}
                </div>
              )}
              <ChipPicker label="Step 2 — Filter Staff by Department (optional)" options={deptOpts} selected={sDepts} onChange={setSDepts} colorScheme="blue"/>
              {staffLoading&&<div style={{fontSize:13,color:"#64748b",marginBottom:7,fontWeight:600}}>Checking…</div>}
              {staffInfo&&<SufficiencyBar data={staffInfo} type="staff"/>}
              <button className="adm-btn btn-amber" onClick={allotStaff} disabled={loading||!selectedStaffExams.length}>
                {(()=>{const n=selectedStaffExams.length;let lbl=`👨‍🏫 Allot Staff — ${n} Exam${n>1?"s":""}`;if(sameSessionExams&&n>0){const sel=(sameSessionExams.exams||[]).filter(e=>selectedStaffExams.includes(String(e.id)));const tr=sel.reduce((s,e)=>s+e.roomCount,0);if(tr>0)lbl+=` · ${tr} Rooms`;}return lbl;})()}
              </button>
              <div className="adm-divider"/>
              <div style={{display:"flex",gap:7}}>
                <button className="adm-btn btn-red" onClick={()=>setShowExtModal(true)} style={{marginBottom:0}}>🚫 External Duty</button>
                <button className="adm-btn btn-purple" onClick={()=>setShowArrearModal(true)} style={{marginBottom:0}}>📋 Arrear Manager</button>
              </div>
            </div>

            {/* VIEW + PDF — Date Based */}
            <div className="adm-card span-full">
              <div className="adm-card-header"><div className="adm-card-icon icon-cyan">🔍</div><div><h2>View Allotment & Download PDF</h2><span>Select a date → see all rooms across all exams on that day</span></div></div>
              <div style={{display:"flex",gap:12,alignItems:"flex-end",marginBottom:16,flexWrap:"wrap"}}>
                <div style={{flex:1,minWidth:180}}>
                  <label className="adm-label">Select Date</label>
                  <input type="date" className="adm-input" style={{marginBottom:0}} value={pdfDate} onChange={e=>{setPdfDate(e.target.value);setDateData(null);}}/>
                </div>
                <button className="fetch-btn" onClick={loadDateAllotment} disabled={dateLoading||!pdfDate} style={{height:40,padding:"0 24px"}}>
                  {dateLoading?"Loading…":"🔍 Load"}
                </button>
              </div>
              {dateLoading&&<div style={{textAlign:"center",padding:"32px",color:"#64748b",fontSize:15,fontWeight:600}}>Loading allotment for {pdfDate}…</div>}
              {!dateData&&!dateLoading&&(
                <div style={{textAlign:"center",padding:"36px",color:"#94a3b8"}}>
                  <div style={{fontSize:36,marginBottom:10}}>📅</div>
                  <p style={{fontSize:14,fontWeight:500}}>Select a date and click Load to view all rooms and download PDFs.</p>
                </div>
              )}
              {dateData&&(()=>{
                const seatByRoom=(dateData.seating||[]).reduce((acc,row)=>{const k=`${row.building_name}||${row.floor_name}||${row.room_no}`;if(!acc[k])acc[k]={building:row.building_name,floor:row.floor_name,room:row.room_no,seats:[],duty:[]};acc[k].seats.push(row);return acc;},{});
                (dateData.duty||[]).forEach(row=>{const k=`${row.building_name}||${row.floor_name}||${row.room_no}`;if(!seatByRoom[k])seatByRoom[k]={building:row.building_name,floor:row.floor_name,room:row.room_no,seats:[],duty:[]};if(seatByRoom[k].duty.length===0)seatByRoom[k].duty.push(row);});
                const roomList=Object.values(seatByRoom).sort((a,b)=>a.building.localeCompare(b.building)||a.floor.localeCompare(b.floor)||a.room.localeCompare(b.room));
                const examNames=[...new Set((dateData.seating||[]).map(s=>s.exam_name))];
                const examInfo={exam_date:dateData.seating?.[0]?.exam_date||pdfDate,session:dateData.seating?.[0]?.session||"FN",subject_code:null};
                const byBuilding=roomList.reduce((acc,r)=>{if(!acc[r.building])acc[r.building]={};if(!acc[r.building][r.floor])acc[r.building][r.floor]=[];acc[r.building][r.floor].push(r);return acc;},{});
                return (
                  <div>
                    <div style={{display:"flex",gap:12,marginBottom:14,flexWrap:"wrap"}}>
                      {[{val:roomList.length,key:"Rooms",color:"#0f172a"},{val:dateData.seating?.length||0,key:"Students",color:"#4f46e5"},{val:dateData.duty?.length||0,key:"Staff",color:"#b45309"},{val:examNames.length,key:"Exams",color:"#15803d"}].map(s=>(
                        <div key={s.key} style={{flex:1,minWidth:72,background:"#f8fafc",border:"2px solid #e2e8f0",borderRadius:10,padding:"10px 12px",textAlign:"center"}}>
                          <div style={{fontSize:22,fontWeight:800,fontFamily:"'DM Mono',monospace",color:s.color}}>{s.val}</div>
                          <div style={{fontSize:10,color:"#64748b",textTransform:"uppercase",marginTop:3,fontWeight:700}}>{s.key}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:7,marginBottom:14}}>
                      {examNames.map(en=>{const depts=[...new Set((dateData.seating||[]).filter(s=>s.exam_name===en).map(s=>s.dept))];return(<div key={en} style={{background:"#f0fdf4",border:"2px solid #86efac",borderRadius:9,padding:"7px 12px",fontSize:13,fontWeight:700}}><span style={{color:"#15803d"}}>📋 {en}</span><span style={{color:"#64748b",marginLeft:8,fontSize:11,fontWeight:600}}>{depts.join(", ")}</span></div>);})}
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"270px 1fr",gap:16}}>
                      <div>
                        <div style={{fontSize:11,fontWeight:800,color:"#64748b",textTransform:"uppercase",letterSpacing:".06em",marginBottom:9}}>📥 Rooms — Click to Download</div>
                        <div style={{maxHeight:520,overflowY:"auto",paddingRight:3}}>
                          {Object.entries(byBuilding).map(([bldg,floors])=>(
                            <div key={bldg} style={{marginBottom:14}}>
                              <div style={{fontSize:13,fontWeight:800,color:"#0f172a",marginBottom:7,display:"flex",alignItems:"center",gap:7}}><span style={{display:"inline-block",width:3,height:14,background:"#4f46e5",borderRadius:2}}/>🏢 {bldg}</div>
                              {Object.entries(floors).map(([floor,rooms])=>(
                                <div key={floor} style={{marginLeft:9,marginBottom:9}}>
                                  <div style={{fontSize:10,fontWeight:800,color:"#64748b",textTransform:"uppercase",marginBottom:6}}>📍 {floor}</div>
                                  {rooms.map((r,i)=>{
                                    const depts=[...new Set(r.seats.map(s=>s.dept))];
                                    return(
                                      <div key={i} style={{background:"#f8fafc",border:"1.5px solid #e2e8f0",borderRadius:9,padding:"9px 12px",marginBottom:6}}>
                                        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:5}}>
                                          <span style={{fontFamily:"'DM Mono',monospace",fontSize:13,fontWeight:500,color:"#0f172a"}}>Room {r.room}</span>
                                          <span style={{fontSize:10,color:"#64748b",fontWeight:700}}>
                                            {r.seats.length>0&&<span style={{color:"#4f46e5",marginRight:5}}>{r.seats.length}👨‍🎓</span>}
                                            {r.duty.length>0&&<span style={{color:"#b45309"}}>{r.duty.length}👤</span>}
                                          </span>
                                        </div>
                                        <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:7}}>
                                          {depts.map(d=><span key={d} style={{fontSize:9,fontWeight:800,background:deptColorMap[d]+"22",color:deptColorMap[d]||"#4f46e5",padding:"1px 6px",borderRadius:4,border:`1px solid ${deptColorMap[d]}44`}}>{d}</span>)}
                                          {r.duty[0]&&<span style={{fontSize:9,color:"#b45309",background:"#fffbeb",padding:"1px 6px",borderRadius:4,border:"1px solid #fde68a",fontWeight:700}}>Staff: {r.duty[0].staff_name?.split(" ").slice(0,2).join(" ")}</span>}
                                        </div>
                                        <div style={{display:"flex",gap:5}}>
                                          {r.seats.length>0&&<button onClick={()=>openPDFWindow(`Seating - Room ${r.room}`,buildRoomHTML(examInfo,r.building,r.floor,r.room,r.seats,"students"),"#1e293b")} style={{flex:1,padding:"5px 0",border:"2px solid #c7d2fe",borderRadius:6,background:"#eff6ff",color:"#4f46e5",fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:11,fontWeight:800,cursor:"pointer"}}>📄 Seating</button>}
                                          {r.duty.length>0&&<button onClick={()=>openPDFWindow(`Staff - Room ${r.room}`,buildRoomHTML(examInfo,r.building,r.floor,r.room,r.duty,"staff"),"#92400e")} style={{flex:1,padding:"5px 0",border:"2px solid #fde68a",borderRadius:6,background:"#fffbeb",color:"#b45309",fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:11,fontWeight:800,cursor:"pointer"}}>📄 Staff</button>}
                                          {r.seats.length>0&&r.duty.length>0&&<button onClick={()=>openPDFWindow(`Room ${r.room}`,buildRoomHTML(examInfo,r.building,r.floor,r.room,r.seats,"students")+`<div style="margin-top:36px;border-top:3px solid #000;padding-top:20px;">${buildRoomHTML(examInfo,r.building,r.floor,r.room,r.duty,"staff")}</div>`,"#166534")} style={{flex:1,padding:"5px 0",border:"2px solid #86efac",borderRadius:6,background:"#f0fdf4",color:"#15803d",fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:11,fontWeight:800,cursor:"pointer"}}>📄 Both</button>}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                      <DetailTabs byBuilding={byBuilding} deptColorMap={deptColorMap} roomList={roomList}/>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}