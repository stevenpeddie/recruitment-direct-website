import { NextResponse } from "next/server";
import { clean, isEmail, sendFormEmail } from "@/lib/mailer";

// CIS subcontractor verification request. Emails the details to the office
// inbox so the team can run the HMRC check. Previously this only logged.
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  const f = {
    subcontractorName: clean(body.subcontractorName, 200),
    tradingName: clean(body.tradingName, 200),
    businessType: clean(body.businessType, 100),
    utrNumber: clean(body.utrNumber, 30),
    nino: clean(body.nino, 20),
    companyNumber: clean(body.companyNumber, 30),
    contactName: clean(body.contactName, 200),
    phoneNumber: clean(body.phoneNumber, 40),
    emailAddress: clean(body.emailAddress, 200),
    additionalNotes: clean(body.additionalNotes, 3000),
  };

  if (!f.subcontractorName || !f.contactName || !isEmail(f.emailAddress)) {
    return NextResponse.json(
      { success: false, error: "Please complete the required fields." },
      { status: 422 },
    );
  }

  try {
    await sendFormEmail({
      subject: `CIS verification request: ${f.subcontractorName}`,
      heading: "New CIS Subcontractor Verification Request",
      replyTo: f.emailAddress,
      fields: [
        ["Subcontractor name", f.subcontractorName],
        ["Trading name", f.tradingName],
        ["Business type", f.businessType],
        ["UTR number", f.utrNumber],
        ["National Insurance no.", f.nino],
        ["Company registration no.", f.companyNumber],
        ["Main contact", f.contactName],
        ["Phone", f.phoneNumber],
        ["Email", f.emailAddress],
        ["Notes", f.additionalNotes],
      ],
    });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("CIS verification email failed:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
