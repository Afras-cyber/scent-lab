import type { Metadata } from "next";

import { LegalPage } from "@/components/legal/legal-page";
import { legalConfig } from "@/config";

const page = legalConfig.terms;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <LegalPage page={page} />;
}
