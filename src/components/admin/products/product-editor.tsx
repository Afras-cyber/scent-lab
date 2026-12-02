"use client";

import { CheckCircle2 } from "lucide-react";
import { useState } from "react";

import { adminConfig } from "@/config";
import type { ProductFormOptions } from "@/features/products/admin-queries";
import type { ProductFormValues } from "@/features/products/schemas";

import { ProductForm } from "./product-form";

/**
 * Holds the "Saved" note across the form's remount: after a save the page
 * refreshes with a new `version`, which gives the form fresh stock values.
 */
export function ProductEditor({
  productId,
  version,
  values,
  options,
}: {
  productId: string;
  version: string;
  values: ProductFormValues;
  options: ProductFormOptions;
}) {
  const [savedVersion, setSavedVersion] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // Shown once the refreshed product (a new version) has arrived.
  const showSaved = saved && savedVersion !== version;

  return (
    <div className="flex flex-col gap-4">
      {showSaved && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-whatsapp/15 px-4 py-3 text-sm font-medium text-whatsapp"
        >
          <CheckCircle2 className="size-4" aria-hidden />
          {adminConfig.products.form.saved}
        </p>
      )}
      <ProductForm
        key={version}
        productId={productId}
        defaultValues={values}
        options={options}
        onSaved={() => {
          setSaved(true);
          setSavedVersion(version);
        }}
      />
    </div>
  );
}
