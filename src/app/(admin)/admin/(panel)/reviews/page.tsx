import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/admin/page-header";
import { AdminPagination } from "@/components/admin/pagination";
import { ReviewList, ReviewTabs } from "@/components/admin/reviews/review-list";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import {
  getReviewCounts,
  listReviews,
  REVIEWS_PER_PAGE,
} from "@/features/reviews/admin-queries";
import { parseReviewListParams } from "@/features/reviews/schemas";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.reviews;

export const metadata: Metadata = { title: copy.title };

export default function AdminReviewsPage({
  searchParams,
}: PageProps<"/admin/reviews">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={copy.title}
        text={copy.text}
        actions={
          <Button asChild variant="gold">
            <Link href="/admin/reviews/new">
              <Plus aria-hidden />
              {copy.add}
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<ReviewsSkeleton />}>
        <Reviews searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Reviews({
  searchParams,
}: {
  searchParams: PageProps<"/admin/reviews">["searchParams"];
}) {
  const admin = await requireAdmin("reviews");
  const params = parseReviewListParams(await searchParams);
  const [{ rows, total }, counts] = await Promise.all([
    listReviews(params),
    getReviewCounts(),
  ]);
  const base =
    params.status === "pending"
      ? "/admin/reviews?"
      : `/admin/reviews?status=${params.status}&`;

  return (
    <>
      <ReviewTabs status={params.status} counts={counts} />
      {rows.length > 0 ? (
        <ReviewList rows={rows} canDelete={admin.role === "admin"} />
      ) : (
        <p className="rounded-[20px] border border-dashed bg-card px-6 py-12 text-center text-muted-foreground">
          {copy.empty[params.status]}
        </p>
      )}
      <AdminPagination
        page={params.page}
        total={total}
        perPage={REVIEWS_PER_PAGE}
        hrefFor={(page) => `${base}page=${page}`}
      />
    </>
  );
}

function ReviewsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-9 w-28 animate-pulse rounded-full bg-muted"
          />
        ))}
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-44 animate-pulse rounded-[20px] bg-muted" />
      ))}
    </div>
  );
}
