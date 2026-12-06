import type { Metadata } from "next";
import PageClient from "./page-client";

export const metadata: Metadata = {
  title: "CIS Verification for Subcontractors | Recruitment Direct UK",
  description: "Check Construction Industry Scheme (CIS) status for subcontractors securely online before they start work. A free service from Recruitment Direct UK.",
  alternates: {
    canonical: "https://rd1.co.uk/verify-cis",
  },
};

export default function Page() {
  return <PageClient />;
}
