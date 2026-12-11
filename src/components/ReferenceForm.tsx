"use client";

import { useMemo, useState } from "react";

/*
 * REFERENCE FORMS (candidate + referee).
 *
 * Links are sent by the AI CONTACT AGENT. Pre-filled details travel in the
 * `d` query parameter as base64url JSON:
 *   candidate: { id, n, r: [{ name, company, email, phone, location, website }] }
 *   referee:   { id, n, rn, rc, re }   (candidate id + name, referee name/company/email)
 * Submissions POST to /api/references, which emails the office.
 */

type Referee = { name: string; company: string; email: string; phone: string; location: string; website: string };
const blank = (): Referee => ({ name: "", company: "", email: "", phone: "", location: "", website: "" });

function decode(d: string | undefined): Record<string, unknown> {
  if (!d) return {};
  try {
    const b64 = d.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(escape(atob(b64)));
    const v = JSON.parse(json);
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
const s = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");

const css = `
.rf{max-width:760px;margin:0 auto;background:#fff;color:#141414;border-radius:20px;overflow:hidden;box-shadow:0 30px 80px #00000066;font-family:Inter,system-ui,sans-serif}
.rf-top{background:#0a0a0a;color:#fff;padding:28px 32px;display:flex;align-items:center;gap:18px}
.rf-top img{width:64px;height:64px;object-fit:contain;background:#fff;border-radius:14px;padding:4px}
.rf-top h1{font:800 26px/1.1 Poppins,Inter,sans-serif;margin:0;text-transform:uppercase;letter-spacing:.01em}
.rf-top p{margin:6px 0 0;color:#bdbdbd;font-size:15px}
.rf-bar{height:5px;background:linear-gradient(90deg,#1f6feb 0 62%,#5eebb4 62% 86%,#f5a524 86% 95%,#e5484d 95% 100%)}
.rf-body{padding:28px 32px 32px}
.rf-note{background:#f1f7ff;border-left:4px solid #1f6feb;border-radius:10px;padding:12px 16px;font-size:15px;margin-bottom:22px}
.rf h2{font:800 18px Poppins,Inter,sans-serif;text-transform:uppercase;margin:26px 0 12px;display:flex;align-items:center;gap:10px}
.rf h2 span{background:#0a0a0a;color:#fff;border-radius:999px;width:30px;height:30px;display:inline-grid;place-items:center;font-size:15px}
.rf-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
@media(max-width:620px){.rf-grid{grid-template-columns:1fr}.rf-top,.rf-body{padding-inline:20px}}
.rf label{display:grid;gap:6px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:#333}
.rf label em{font-style:normal;font-weight:500;text-transform:none;color:#777}
.rf input,.rf textarea,.rf select{font:16px Inter,system-ui,sans-serif;border:1.5px solid #d9d9d9;border-radius:10px;padding:11px 12px;min-height:46px;background:#fff;color:#141414}
.rf input:focus,.rf textarea:focus,.rf select:focus{outline:none;border-color:#1f6feb;box-shadow:0 0 0 3px #1f6feb33}
.rf .pre{background:#fffbe8;border-color:#f5d36b}
.rf .full{grid-column:1/-1}
.rf-consent{display:flex!important;grid-template-columns:none;gap:10px;align-items:flex-start;text-transform:none!important;font-weight:500!important;font-size:15px!important;margin-top:20px}
.rf-consent input{min-height:0;width:22px;height:22px;margin-top:2px}
.rf-btn{margin-top:22px;width:100%;background:#0a0a0a;color:#fff;border:2px solid #1f6feb;border-radius:999px;padding:15px;font:800 17px Poppins,Inter,sans-serif;text-transform:uppercase;cursor:pointer}
.rf-btn:disabled{opacity:.5}
.rf-err{color:#c22;font-weight:600;margin-top:12px}
.rf-done{text-align:center;padding:40px 10px}
.rf-done h2{justify-content:center;font-size:24px}
.rf-foot{text-align:center;color:#9a9a9a;font-size:13px;margin-top:18px}
`;

export default function ReferenceForm({ kind, d }: { kind: "candidate" | "referee"; d?: string }) {
  const data = useMemo(() => decode(d), [d]);
  const candidateName = s(data.n, 120);
  const candidateId = s(String(data.id ?? ""), 20);
  const pre = Array.isArray(data.r) ? (data.r as Record<string, unknown>[]) : [];

  const [refs, setRefs] = useState<Referee[]>(() =>
    [0, 1].map((i) => {
      const p = pre[i] || {};
      return { name: s(p.name), company: s(p.company), email: s(p.email), phone: s(p.phone), location: s(p.location), website: s(p.website) };
    }),
  );
  const prefilled = useMemo(() => refs.map((r) => ({ ...r })), []); // eslint-disable-line react-hooks/exhaustive-deps

  const [ref, setRef] = useState({
    refereeName: s(data.rn), refereeCompany: s(data.rc), refereeEmail: s(data.re), refereeJobTitle: "", refereePhone: "",
    candidateJobTitle: "", from: "", to: "", reemploy: "", timekeeping: "", quality: "", comments: "",
  });
  const [consent, setConsent] = useState(false);
  const [hp, setHp] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  const setR = (i: number, k: keyof Referee, v: string) => setRefs((a) => a.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (kind === "candidate") {
      for (const [i, r] of refs.entries()) {
        if (!r.name || !r.company || !r.email || !r.phone) return setErr(`REFEREE ${i + 1}: please add NAME, COMPANY, EMAIL and a MOBILE or OFFICE number.`);
      }
    } else if (!ref.refereeName || !ref.from || !ref.reemploy) {
      return setErr("Please add YOUR NAME, DATES EMPLOYED and WOULD YOU RE-EMPLOY.");
    }
    if (!consent) return setErr("Please tick the box to confirm.");
    setBusy(true);
    try {
      const res = await fetch("/api/references", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(kind === "candidate"
          ? { kind, candidateId, candidateName, referees: refs, hp }
          : { kind, candidateId, candidateName, reference: ref, hp }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) throw new Error(j.error || "Could not send. Please call 01324 613198.");
      setDone(true);
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const field = (i: number, k: keyof Referee, label: string, opts: { type?: string; optional?: boolean; full?: boolean } = {}) => (
    <label className={opts.full ? "full" : ""}>
      {label} {opts.optional && <em>(optional)</em>}
      <input
        type={opts.type || "text"}
        value={refs[i][k]}
        className={prefilled[i][k] ? "pre" : ""}
        onChange={(e) => setR(i, k, e.target.value)}
        autoComplete="off"
      />
    </label>
  );

  const title = kind === "candidate" ? "YOUR REFERENCES" : "REFERENCE REQUEST";
  const sub = kind === "candidate"
    ? `${candidateName ? candidateName + " · " : ""}Recruitment Direct UK`
    : `${candidateName ? "For " + candidateName + " · " : ""}Recruitment Direct UK`;

  return (
    <div className="rf">
      <style>{css}</style>
      <div className="rf-top">
        <img src="/logo.png" alt="Recruitment Direct UK" />
        <div><h1>{title}</h1><p>{sub}</p></div>
      </div>
      <div className="rf-bar" />
      <div className="rf-body">
        {done ? (
          <div className="rf-done">
            <h2>THANK YOU</h2>
            <p>{kind === "candidate" ? "Your REFERENCES have been sent to Recruitment Direct." : "Your REFERENCE has been sent to Recruitment Direct."}</p>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            {kind === "candidate" ? (
              <>
                <div className="rf-note">
                  We need <strong>2 REFERENCES</strong>. Anything we already hold from your CV is <strong>PRE-FILLED</strong> in yellow. Please CHECK, CORRECT and COMPLETE.
                </div>
                {[0, 1].map((i) => (
                  <div key={i}>
                    <h2><span>{i + 1}</span>REFEREE {i + 1}</h2>
                    <div className="rf-grid">
                      {field(i, "name", "NAME")}
                      {field(i, "company", "COMPANY")}
                      {field(i, "email", "EMAIL", { type: "email" })}
                      {field(i, "phone", "MOBILE or OFFICE", { type: "tel" })}
                      {field(i, "location", "LOCATION", { optional: true })}
                      {field(i, "website", "WEBSITE", { optional: true })}
                    </div>
                  </div>
                ))}
                <label className="rf-consent">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  I AUTHORISE Recruitment Direct UK to contact my referees.
                </label>
              </>
            ) : (
              <>
                <div className="rf-note">
                  <strong>{candidateName || "Our candidate"}</strong> has given your name as a REFERENCE. It takes 1 MINUTE.
                </div>
                <h2><span>1</span>YOUR DETAILS</h2>
                <div className="rf-grid">
                  <label>YOUR NAME<input className={data.rn ? "pre" : ""} value={ref.refereeName} onChange={(e) => setRef({ ...ref, refereeName: e.target.value })} /></label>
                  <label>COMPANY<input className={data.rc ? "pre" : ""} value={ref.refereeCompany} onChange={(e) => setRef({ ...ref, refereeCompany: e.target.value })} /></label>
                  <label>YOUR JOB TITLE<input value={ref.refereeJobTitle} onChange={(e) => setRef({ ...ref, refereeJobTitle: e.target.value })} /></label>
                  <label>MOBILE or OFFICE<input type="tel" value={ref.refereePhone} onChange={(e) => setRef({ ...ref, refereePhone: e.target.value })} /></label>
                </div>
                <h2><span>2</span>EMPLOYMENT</h2>
                <div className="rf-grid">
                  <label className="full">THEIR JOB TITLE<input value={ref.candidateJobTitle} onChange={(e) => setRef({ ...ref, candidateJobTitle: e.target.value })} /></label>
                  <label>EMPLOYED FROM<input type="month" value={ref.from} onChange={(e) => setRef({ ...ref, from: e.target.value })} /></label>
                  <label>EMPLOYED TO<input type="month" value={ref.to} onChange={(e) => setRef({ ...ref, to: e.target.value })} /></label>
                  <label>TIMEKEEPING<select value={ref.timekeeping} onChange={(e) => setRef({ ...ref, timekeeping: e.target.value })}><option value="">Select</option><option>EXCELLENT</option><option>GOOD</option><option>FAIR</option><option>POOR</option></select></label>
                  <label>QUALITY OF WORK<select value={ref.quality} onChange={(e) => setRef({ ...ref, quality: e.target.value })}><option value="">Select</option><option>EXCELLENT</option><option>GOOD</option><option>FAIR</option><option>POOR</option></select></label>
                  <label className="full">WOULD YOU RE-EMPLOY?<select value={ref.reemploy} onChange={(e) => setRef({ ...ref, reemploy: e.target.value })}><option value="">Select</option><option>YES</option><option>NO</option></select></label>
                  <label className="full">COMMENTS <em>(optional)</em><textarea rows={3} value={ref.comments} onChange={(e) => setRef({ ...ref, comments: e.target.value })} /></label>
                </div>
                <label className="rf-consent">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  I confirm this REFERENCE is accurate to the best of my knowledge.
                </label>
              </>
            )}
            <input type="text" value={hp} onChange={(e) => setHp(e.target.value)} tabIndex={-1} aria-hidden="true" style={{ position: "absolute", left: "-9999px" }} />
            {err && <div className="rf-err">{err}</div>}
            <button className="rf-btn" disabled={busy}>{busy ? "SENDING…" : kind === "candidate" ? "SEND MY REFERENCES" : "SEND REFERENCE"}</button>
          </form>
        )}
        <div className="rf-foot">Recruitment Direct UK Ltd · 01324 613198 · rd1.co.uk</div>
      </div>
    </div>
  );
}
