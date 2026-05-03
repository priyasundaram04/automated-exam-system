import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import campusBg from "../assets/campus.jpg";

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ username: "", password: "", role: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const r = searchParams.get("role");
    if (r) setForm((f) => ({ ...f, role: r }));
  }, []);

  const roles = [
    { key: "student", label: "Student", icon: "🎓", color: "#2563eb", bg: "#eff6ff" },
    { key: "staff",   label: "Staff",   icon: "👨‍🏫", color: "#059669", bg: "#ecfdf5" },
    { key: "admin",   label: "Admin",   icon: "🛡️",  color: "#7c3aed", bg: "#f5f3ff" },
  ];

  const active = roles.find((r) => r.key === form.role);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.role) { setError("Please select your role first"); return; }
    setLoading(true);
    try {
      const res = await axios.post("http://localhost:5000/api/auth/login", {
        username: form.username,
        password: form.password,
        role:     form.role,
      });
      localStorage.setItem("token",  res.data.token);
      localStorage.setItem("role",   res.data.role);
      localStorage.setItem("userId", res.data.userId);
      localStorage.setItem("name",   res.data.name || form.username);
      navigate(`/${res.data.role}`);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || "Cannot connect to server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { overflow: hidden; }

        .lp-root {
          font-family: 'Inter', sans-serif;
          width: 100vw; height: 100vh;
          display: flex; position: relative;
        }

        /* ── BACKGROUND — bright ── */
        .lp-bg {
          position: absolute; inset: 0; z-index: 0;
          background-image: url(${campusBg});
          background-size: cover;
          background-position: center 35%;
          filter: brightness(0.90) saturate(1.1);
        }
        .lp-bg::after {
          content: '';
          position: absolute; inset: 0;
          background: linear-gradient(
            95deg,
            rgba(0,0,0,0.0)  0%,
            rgba(0,0,0,0.06) 40%,
            rgba(0,0,0,0.52) 62%,
            rgba(0,0,0,0.70) 100%
          );
        }

        /* ── LEFT ── */
        .lp-left {
          position: relative; z-index: 1;
          flex: 1; display: flex;
          flex-direction: column; justify-content: space-between;
          padding: 44px 52px;
          color: #fff;
        }

        .lp-back {
          display: inline-flex; align-items: center; gap: 6px;
          font-size: 15px; color: rgba(255,255,255,0.85);
          text-decoration: none; font-weight: 600;
          transition: color .15s;
        }
        .lp-back:hover { color: #fff; }

        .lp-left-body { margin-top: auto; margin-bottom: 70px; }
        .lp-univ {
          font-size: 13px; font-weight: 700; letter-spacing: .1em;
          text-transform: uppercase; color: rgba(255,255,255,0.80);
          margin-bottom: 16px;
          text-shadow: 0 1px 6px rgba(0,0,0,0.4);
        }
        .lp-left h1 {
          font-size: clamp(30px, 3.6vw, 48px); font-weight: 800;
          line-height: 1.18; color: #fff;
          text-shadow: 0 2px 24px rgba(0,0,0,0.55);
          margin-bottom: 16px;
        }
        .lp-left h1 span { color: #93c5fd; }
        .lp-left p { font-size: 16px; color: rgba(255,255,255,0.80); line-height: 1.7; max-width: 360px; font-weight: 500; }

        .lp-footer { font-size: 13px; color: rgba(255,255,255,0.50); font-weight: 500; }

        /* ── RIGHT — glass card ── */
        .lp-right {
          position: relative; z-index: 1;
          width: 440px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          padding: 32px 38px;
        }

        .lp-card {
          width: 100%;
          background: rgba(255,255,255,0.97);
          border-radius: 22px;
          padding: 42px 36px 36px;
          box-shadow: 0 32px 80px rgba(0,0,0,0.55), 0 8px 24px rgba(0,0,0,0.25);
        }

        .lp-card h2 { font-size: 26px; font-weight: 800; color: #0f172a; margin-bottom: 5px; }
        .lp-card .sub { font-size: 15px; color: #64748b; margin-bottom: 26px; font-weight: 500; }

        /* role pills */
        .role-lbl { font-size: 13px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: .07em; margin-bottom: 12px; }
        .role-pills { display: flex; gap: 10px; margin-bottom: 26px; }
        .rpill {
          flex: 1; border-radius: 14px; border: 2px solid #e2e8f0;
          background: #f8fafc; cursor: pointer; text-align: center;
          padding: 12px 4px; font-family: 'Inter', sans-serif;
          transition: all .18s; position: relative;
        }
        .rpill:hover { transform: translateY(-2px); border-color: #cbd5e1; }
        .rpill .ri { font-size: 26px; display: block; margin-bottom: 6px; }
        .rpill .rl { font-size: 13px; font-weight: 800; color: #475569; }
        .rpill.sel { border-width: 2.5px; }

        /* field */
        .fc-f { margin-bottom: 16px; }
        .fc-f label { display: block; font-size: 14px; font-weight: 700; color: #374151; margin-bottom: 7px; }
        .fc-fw { position: relative; }
        .fc-fw input {
          width: 100%; padding: 13px 16px; border: 2px solid #e2e8f0;
          border-radius: 11px; font-size: 15px; font-family: 'Inter', sans-serif;
          color: #0f172a; background: #f8fafc; outline: none;
          transition: border-color .18s, box-shadow .18s;
        }
        .fc-fw input:focus {
          border-color: var(--ac, #2563eb);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--ac, #2563eb) 15%, transparent);
          background: #fff;
        }
        .fc-fw input::placeholder { color: #cbd5e1; }
        .eye { position: absolute; right: 13px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; font-size: 17px; color: #94a3b8; }

        /* error */
        .fc-err { background: #fef2f2; border: 1.5px solid #fecaca; border-radius: 9px; padding: 11px 14px; font-size: 14px; color: #dc2626; margin-bottom: 16px; display: flex; gap: 7px; font-weight: 500; }

        /* submit */
        .fc-sub {
          width: 100%; padding: 15px; border: none; border-radius: 12px;
          font-family: 'Inter', sans-serif; font-size: 16px; font-weight: 800;
          cursor: pointer; transition: all .2s; margin-top: 8px;
          display: flex; align-items: center; justify-content: center; gap: 8px;
          color: #fff;
        }
        .fc-sub:hover:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
        .fc-sub:disabled { opacity: .6; cursor: not-allowed; transform: none; }
        .spin { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,.35); border-top-color: #fff; border-radius: 50%; animation: spin .65s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .fc-note { text-align: center; margin-top: 18px; font-size: 13px; color: #94a3b8; line-height: 1.6; font-weight: 500; }

        @media (max-width: 700px) {
          body { overflow: auto; }
          .lp-root { flex-direction: column; height: auto; min-height: 100vh; }
          .lp-left { min-height: 200px; padding: 28px 24px 20px; }
          .lp-right { width: 100%; padding: 16px 16px 40px; }
        }
      `}</style>

      <div className="lp-root">
        <div className="lp-bg" />

        {/* LEFT */}
        <div className="lp-left">
          <Link to="/" className="lp-back">← Back to home</Link>

          <div className="lp-left-body">
            <div className="lp-univ">Anna University · BIT Campus, Tiruchirappalli</div>
            <h1>Welcome<br />to <span>Exam</span><br />Management</h1>
            <p>Sign in to access your personalised dashboard for seating, duties and feedback.</p>
          </div>

          <div className="lp-footer">© {new Date().getFullYear()} UCE, BIT Campus · All rights reserved</div>
        </div>

        {/* RIGHT */}
        <div className="lp-right">
          <div className="lp-card" style={{ "--ac": active?.color || "#2563eb" }}>
            <h2>Sign In</h2>
            <p className="sub">Select your role and enter credentials</p>

            <div className="role-lbl">I am a —</div>
            <div className="role-pills">
              {roles.map((r) => (
                <button
                  key={r.key} type="button"
                  className={`rpill ${form.role === r.key ? "sel" : ""}`}
                  style={form.role === r.key ? {
                    borderColor: r.color, background: r.bg,
                  } : {}}
                  onClick={() => { setForm({ ...form, role: r.key }); setError(""); }}
                >
                  <span className="ri">{r.icon}</span>
                  <span className="rl" style={form.role === r.key ? { color: r.color } : {}}>{r.label}</span>
                  {form.role === r.key && <span style={{ position:"absolute", top:6, right:9, fontSize:10, fontWeight:800, color: r.color }}>✓</span>}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit}>
              <div className="fc-f">
                <label>Username</label>
                <div className="fc-fw">
                  <input type="text" required
                    placeholder={form.role === "student" ? "e.g. cs001" : form.role === "staff" ? "e.g. cse_staff1" : "admin"}
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })} />
                </div>
              </div>
              <div className="fc-f">
                <label>Password</label>
                <div className="fc-fw">
                  <input type={showPassword ? "text" : "password"} required
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })} />
                  <button type="button" className="eye" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? "🙈" : "👁️"}
                  </button>
                </div>
              </div>

              {error && <div className="fc-err"><span>⚠️</span><span>{error}</span></div>}

              <button type="submit" className="fc-sub" disabled={loading || !form.role}
                style={{ background: active?.color || "#1e293b", boxShadow: `0 4px 18px ${active?.color || "#000"}55` }}>
                {loading ? <><div className="spin" /> Signing in…</> : `Sign in as ${active?.label || "…"} →`}
              </button>
            </form>

            <div className="fc-note">Use credentials provided by your institution.</div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Login;