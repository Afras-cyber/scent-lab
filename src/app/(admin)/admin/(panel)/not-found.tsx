import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";

const copy = adminConfig.notFound;

export const metadata: Metadata = { title: copy.title };

// notFound() from a panel page (a deleted product, offer, order…); the menu stays.
export default function AdminNotFound() {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[20px] border bg-card p-6 lg:p-8">
      <h1 className="admin-page-title">{copy.heading}</h1>
      <p className="text-muted-foreground">{copy.text}</p>
      <Button asChild variant="gold">
        <Link href="/admin">
          <ArrowLeft aria-hidden />
          {copy.back}
        </Link>
      </Button>
    </div>
  );
}
