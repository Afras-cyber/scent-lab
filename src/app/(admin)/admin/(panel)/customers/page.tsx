import type { Metadata } from "next";
import { Suspense } from "react";

import { CustomersFilters } from "@/components/admin/customers/customers-filters";
import { customersHref } from "@/components/admin/customers/customers-href";
import { CustomersTable } from "@/components/admin/customers/customers-table";
import { PageHeader } from "@/components/admin/page-header";
import { AdminPagination } from "@/components/admin/pagination";
import { adminConfig } from "@/config";
import {
  CUSTOMERS_PER_PAGE,
  listCustomers,
  listCustomerTags,
} from "@/features/customers/admin-queries";
import { parseCustomerListParams } from "@/features/customers/schemas";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.customers;

export const metadata: Metadata = { title: copy.title };

export default function AdminCustomersPage({
  searchParams,
}: PageProps<"/admin/customers">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={copy.title} text={copy.text} />
      <Suspense fallback={<CustomersSkeleton />}>
        <Customers searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Customers({
  searchParams,
}: {
  searchParams: PageProps<"/admin/customers">["searchParams"];
}) {
  await requireAdmin("customers");
  const params = parseCustomerListParams(await searchParams);
  const [{ rows, total }, tags] = await Promise.all([
    listCustomers(params),
    listCustomerTags(),
  ]);
  const filtered = Boolean(params.q || params.tag);

  return (
    <>
      <CustomersFilters params={params} tags={tags} />
      {rows.length > 0 ? (
        <CustomersTable rows={rows} />
      ) : (
        <p className="rounded-[20px] border border-dashed bg-card px-6 py-12 text-center text-muted-foreground">
          {filtered ? copy.emptyFiltered : copy.empty}
        </p>
      )}
      <AdminPagination
        page={params.page}
        total={total}
        perPage={CUSTOMERS_PER_PAGE}
        hrefFor={(page) => customersHref(params, { page })}
      />
    </>
  );
}

function CustomersSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-12 w-full max-w-md animate-pulse rounded-full bg-muted" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-10 w-28 animate-pulse rounded-full bg-muted"
          />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
    </div>
  );
}
