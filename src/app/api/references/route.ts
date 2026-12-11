import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

// ---------------------------------------------------------------------------
// REFERENCE FORMS endpoint (/references and /reference-check).
//
// Emails each submission to REFERENCES_TO (default sales@rd1.co.uk). The AI
// CONTACT AGENT reads that mailbox, saves the details to the candidate in
// JobAdder and emails the referees. Uses the same SMTP_* settings as
// /api/find-staff.
// ---------------------------------------------------------------------------

const TO = process.env.REFERENCES_TO || process.env.ENQUIRY_TO || 'sales@rd1.co.uk';

const clean = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const esc = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Bad request' }, { status: 400 });
  }
  if (clean(body.hp)) return NextResponse.json({ ok: true });

  const kind = body.kind === 'referee' ? 'referee' : 'candidate';
  const candidateId = clean(body.candidateId, 20).replace(/[^0-9]/g, '');
  const candidateName = clean(body.candidateName, 120);
  const jobTitle = clean(body.jobTitle, 100);
  const placementType = clean(body.placementType, 30);
  const idTag = candidateId ? ` (JA ${candidateId})` : '';

  let subject: string;
  let lines: [string, string][] = [];

  if (kind === 'candidate') {
    const refs = Array.isArray(body.referees) ? body.referees.slice(0, 2) : [];
    const rows = refs.map((r) => {
      const o = (r || {}) as Record<string, unknown>;
      return {
        name: clean(o.name, 100), company: clean(o.company, 150), email: clean(o.email, 150),
        phone: clean(o.phone, 40), location: clean(o.location, 100), website: clean(o.website, 200),
      };
    });
    if (rows.length < 2 || rows.some((r) => !r.name || !r.company || (!r.email && !r.phone))) {
      return NextResponse.json({ ok: false, error: 'Please complete both referees.' }, { status: 422 });
    }
    subject = `REFERENCES RETURNED - ${candidateName || 'Candidate'}${idTag}`;
    lines.push(['CANDIDATE', candidateName], ['JOB TITLE', jobTitle], ['PLACEMENT TYPE', placementType]);
    rows.forEach((r, i) => {
      const n = i + 1;
      lines.push([`REFEREE ${n} NAME`, r.name], [`REFEREE ${n} COMPANY`, r.company], [`REFEREE ${n} EMAIL`, r.email || 'NONE - NEED A CALL'],
        [`REFEREE ${n} MOBILE/OFFICE`, r.phone], [`REFEREE ${n} LOCATION`, r.location], [`REFEREE ${n} WEBSITE`, r.website]);
    });
    lines.push(['AUTHORISED', 'YES - candidate authorised contact with referees']);
  } else {
    const o = (body.reference || {}) as Record<string, unknown>;
    const r = {
      refereeName: clean(o.refereeName, 100), refereeCompany: clean(o.refereeCompany, 150),
      refereeEmail: clean(o.refereeEmail, 150), refereeJobTitle: clean(o.refereeJobTitle, 100),
      refereePhone: clean(o.refereePhone, 40), candidateJobTitle: clean(o.candidateJobTitle, 100),
      from: clean(o.from, 20), to: clean(o.to, 20), leaving: clean(o.leaving, 30),
      timekeeping: clean(o.timekeeping, 20), reliability: clean(o.reliability, 20), quality: clean(o.quality, 20),
      conduct: clean(o.conduct, 20), reemploy: clean(o.reemploy, 20), comments: clean(o.comments, 2000),
    };
    if (!r.refereeName || !r.from || !r.timekeeping || !r.reliability || !r.quality || !r.conduct || !r.reemploy) {
      return NextResponse.json({ ok: false, error: 'Please complete the required fields.' }, { status: 422 });
    }
    subject = `REFERENCE RECEIVED - ${candidateName || 'Candidate'}${idTag} - from ${r.refereeName}`;
    lines = [
      ['CANDIDATE', candidateName], ['JOB TITLE (PLACEMENT)', jobTitle], ['REFEREE', r.refereeName],
      ['COMPANY', r.refereeCompany], ['REFEREE EMAIL', r.refereeEmail], ['REFEREE JOB TITLE', r.refereeJobTitle],
      ['REFEREE PHONE', r.refereePhone], ['CANDIDATE JOB TITLE', r.candidateJobTitle], ['EMPLOYED FROM', r.from],
      ['EMPLOYED TO', r.to || 'STILL EMPLOYED / NOT GIVEN'], ['REASON FOR LEAVING', r.leaving],
      ['ATTENDANCE AND TIMEKEEPING', r.timekeeping], ['RELIABILITY', r.reliability], ['QUALITY OF WORK', r.quality],
      ['CONDUCT OR DISCIPLINARY ISSUES', r.conduct], ['WOULD RE-EMPLOY', r.reemploy],
      ['COMMENTS', r.comments], ['CONFIRMED ACCURATE', 'YES'],
    ];
  }

  const wa = (body.whatsapp || {}) as Record<string, unknown>;
  lines.push(['WHATSAPP OK', wa.ok === true ? `YES - ${clean(wa.mobile, 40)}` : 'NO']);
  lines.push(['RECEIVED', new Date().toLocaleString('en-GB', { timeZone: 'Europe/London' })]);
  const text = [subject, '', ...lines.map(([k, v]) => `${k}: ${v}`)].join('\n');
  const html = `<h2 style="font-family:system-ui,sans-serif;margin:0 0 14px">${esc(subject)}</h2>
<table style="font-family:system-ui,sans-serif;font-size:15px;border-collapse:collapse">${lines
    .map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#666;white-space:nowrap">${esc(k)}</td><td style="padding:4px 0"><strong>${esc(v)}</strong></td></tr>`)
    .join('')}</table>`;

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transporter.sendMail({ from: process.env.ENQUIRY_FROM || process.env.SMTP_USER, to: TO, subject, text, html });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Reference form send failed:', err);
    return NextResponse.json({ ok: false, error: 'Could not send. Please call 01324 613198.' }, { status: 500 });
  }
}
