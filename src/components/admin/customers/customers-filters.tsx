import { Download } from "lucide-react";
import Link from "next/link";

import { ListSearchBox } from "@/components/admin/list-search-box";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import {
  CUSTOMER_SORTS,
  type CustomerListParams,
} from "@/features/customers/schemas";
import { cn } from "@/lib/utils";

import { customersHref } from "./customers-href";

const copy = adminConfig.customers;

const pill =
  "inline-flex h-10 shrink-0 items-center rounded-full px-4 text-sm whitespace-nowrap transition-colors";
const on = "bg-brand-deep font-semibold text-brand-foreground";
const off = "border bg-card text-heading hover:bg-muted";

/** Search, sort, tag filter and the CSV export. All in the URL. */
export function CustomersFilters({
  params,
  tags,
}: {
  params: CustomerListParams;
  tags: string[];
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <ListSearchBox
          id="customers-q"
          q={params.q}
          href={customersHref(params, { q: undefined })}
          label={copy.search.label}
          placeholder={copy.search.placeholder}
          clearLabel={copy.search.clear}
        />
        <Button asChild variant="outline" className="h-11 sm:ml-auto">
          {/* A file download, not a page: skip client navigation. */}
          <a href="/admin/customers/export" download>
            <Download aria-hidden />
            {copy.export}
          </a>
        </Button>
      </div>

      <nav aria-label={copy.sort.label}>
        <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto max-sm:-mx-4 max-sm:px-4 sm:flex-wrap">
          {CUSTOMER_SORTS.map((sort) => {
            const active = params.sort === sort;
            return (
              <li key={sort}>
                <Link
                  href={customersHref(params, { sort })}
                  aria-current={active ? "page" : undefined}
                  className={cn(pill, active ? on : off)}
                >
                  {copy.sort.options[sort]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {tags.length > 0 && (
        <nav aria-label={copy.tags.label}>
          <ul className="flex flex-wrap items-center gap-2">
            <li className="mr-1 text-sm font-semibold text-heading">
              {copy.tags.label}
            </li>
            {[undefined, ...tags].map((tag) => {
              const active = params.tag === tag;
              return (
                <li key={tag ?? ""}>
                  <Link
                    href={customersHref(params, { tag })}
                    aria-current={active ? "page" : undefined}
                    className={cn(pill, "h-8 px-3 text-xs", active ? on : off)}
                  >
                    {tag ?? copy.tags.all}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
