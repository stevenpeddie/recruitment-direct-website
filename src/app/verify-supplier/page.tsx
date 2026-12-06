import type { Metadata } from "next";
import PageClient from "./page-client";

export const metadata: Metadata = {
  title: "Verify a Supplier or Subcontractor | Recruitment Direct UK",
  description: "Subcontractors and suppliers working with Recruitment Direct UK can verify VAT, Companies House and insurance details online in a few minutes.",
  alternates: {
    canonical: "https://rd1.co.uk/verify-supplier",
  },
};

export default function Page() {
  return <PageClient />;
}
