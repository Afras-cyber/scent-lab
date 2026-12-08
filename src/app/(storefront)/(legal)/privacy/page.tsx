import type { Metadata } from "next";

import { LegalPage } from "@/components/legal/legal-page";
import { legalConfig } from "@/config";

const page = legalConfig.privacy;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <LegalPage page={page} />;
}
