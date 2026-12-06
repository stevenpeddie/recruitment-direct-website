import { NextResponse } from "next/server";
import { clean, isEmail, sendFormEmail } from "@/lib/mailer";

// Supplier / subcontractor verification form. Emails the submission to the
// office inbox for the compliance team to review. Previously this only logged
// the data (including bank details) to the server console and returned a
// made-up score.
const FIELDS: Array<[string, string]> = [
  ["supplier_company_name", "Company name"],
  ["company_registration_number", "Company registration no."],
  ["vat_number", "VAT number"],
  ["address_line_1", "Address line 1"],
  ["address_line_2", "Address line 2"],
  ["postal_code", "Postcode"],
  ["country", "Country"],
  ["contact_name", "Contact name"],
  ["job_title", "Job title"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["supplier_services", "Services supplied"],
  ["utr_number", "UTR number"],
  ["cis_registered", "CIS registered"],
  ["insurance_provider", "Insurance provider"],
  ["public_liability", "Public liability cover"],
  ["employers_liability", "Employers' liability cover"],
  ["insurance_expiry", "Insurance expiry"],
  ["bank_name", "Bank name"],
  ["account_name", "Account name"],
  ["sort_code", "Sort code"],
  ["account_number", "Account number"],
  ["digital_signature", "Signed by"],
];

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Bad request." }, { status: 400 });
  }

  const values = FIELDS.map(([key, label]) => [label, clean(body[key], 1000)] as [string, string]);
  const get = (key: string) => clean(body[key], 1000);

  if (!get("supplier_company_name") || !get("contact_name") || !isEmail(get("email"))) {
    return NextResponse.json(
      { message: "Please complete the required fields and try again." },
      { status: 422 },
    );
  }

  try {
    await sendFormEmail({
      subject: `Supplier verification: ${get("supplier_company_name")}`,
      heading: "New Supplier Verification Form",
      replyTo: get("email"),
      fields: values,
    });
    return NextResponse.json(
      {
        message:
          "Thank you. Your supplier verification form has been received. Our team will review your details shortly.",
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("Supplier verification email failed:", err);
    return NextResponse.json(
      { message: "There was a problem submitting the form. Please call 01324 613198 or try again." },
      { status: 500 },
    );
  }
}
