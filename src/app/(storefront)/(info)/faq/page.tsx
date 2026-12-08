import type { Metadata } from "next";

import { JsonLd } from "@/components/common/json-ld";
import { FaqList, faqJsonLd } from "@/components/info/faq-list";
import { InfoHeader } from "@/components/info/info-header";
import { WhatsappCta } from "@/components/info/whatsapp-cta";
import { infoConfig } from "@/config";

const page = infoConfig.faq;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <div className="container-page flex flex-col gap-6 pt-4 pb-16 lg:gap-10 lg:pt-6 lg:pb-24">
      <JsonLd data={faqJsonLd()} />
      <InfoHeader
        eyebrow={infoConfig.eyebrow}
        title={page.title}
        intro={page.intro}
      />
      <FaqList />
      <WhatsappCta />
    </div>
  );
}
