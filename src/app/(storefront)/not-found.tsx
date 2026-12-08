import { NotFoundContent } from "@/components/errors/not-found-content";

// notFound() from a storefront page (a missing product or collection, a bad
// order code). It renders inside the storefront layout, so the header and
// footer are already there.
export default function StorefrontNotFound() {
  return <NotFoundContent />;
}
