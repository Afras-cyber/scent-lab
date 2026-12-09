import { BellRing } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { Button } from "@/components/ui/button";
import { siteConfig, whatsappConfig } from "@/config";
import { decantBadge, decantText } from "@/features/catalog/decant";
import type { ProductCardData } from "@/features/catalog/types";
import { cn } from "@/lib/utils";
import { fillMessage, waLink } from "@/lib/whatsapp/link";

import { Price } from "./price";
import { QuickViewButton } from "./quick-view-button";
import { Rating } from "./rating";

export function productHref(slug: string) {
  return `/product/${slug}`;
}

export function badgeFor(product: ProductCardData) {
  if (!product.inStock) return "Sold out";
  if (product.onSale) return "Sale";
  if (product.isFeatured) return "Featured";
  return null;
}

/**
 * The product card from the Figma "Product Card" frame, used on every product
 * list (home, shop, collections, search, related products).
 */
export function ProductCard({
  product,
  eager = false,
  className,
}: {
  product: ProductCardData;
  /** Load the image right away (first row of a grid, likely the LCP). */
  eager?: boolean;
  className?: string;
}) {
  const href = productHref(product.slug);
  const badge = badgeFor(product);
  const decant = decantBadge(product);

  return (
    <article
      className={cn(
        // Phones: a full-width row (image left, details right). From lg: the
        // stacked card. Hover (mouse only): it lifts, the bottle comes forward.
        "group relative flex gap-3 rounded-[20px] border bg-card p-3 text-left shadow-sm transition-[translate,box-shadow] duration-300 ease-out lg:flex-col lg:p-3.5 lg:text-center",
        "hover:shadow-lg motion-safe:hover:-translate-y-1",
        className,
      )}
    >
      <div className="relative aspect-square w-[40%] shrink-0 self-start overflow-hidden rounded-[14px] bg-gradient-to-br from-[#f3efe6] to-[#e9e2d3] lg:aspect-[280/232] lg:w-auto lg:self-auto">
        <Image
          src={product.image.src}
          alt={product.image.alt}
          fill
          loading={eager ? "eager" : undefined}
          fetchPriority={eager ? "high" : undefined}
          sizes="(min-width: 1024px) 280px, (min-width: 768px) 20vw, 40vw"
          className={cn(
            "xs:object-cover xs:p-0 transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.06] md:object-contain md:p-4",
            !product.inStock && "opacity-60 grayscale",
          )}
        />
        {badge && (
          <span
            className={cn(
              "absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-semibold lg:top-2.5 lg:left-2.5 lg:px-2.5 lg:text-[11px]",
              product.inStock
                ? "bg-gold text-brand-darkest"
                : "bg-brand-mid text-brand-foreground",
            )}
          >
            {badge}
          </span>
        )}
        {decant ? (
          // Decants are most of the sales: their size and sprays replace the eye.
          // Size stacked over sprays, so it fits beside the left badge. Phone
          // rows show it beside the details instead.
          <span className="absolute top-2 right-2 flex flex-col items-center rounded-xl bg-brand-deep px-1.5 py-0.5 leading-tight whitespace-nowrap text-brand-foreground max-lg:hidden lg:top-2.5 lg:right-2.5 lg:px-2.5 lg:py-1">
            <span className="text-[11px] font-bold lg:text-xs">
              {decant.size}
            </span>
            <span className="text-[9px] font-medium tracking-tight lg:text-[10px] lg:tracking-normal">
              {decant.detail}
            </span>
          </span>
        ) : (
          <QuickViewButton
            slug={product.slug}
            name={product.name}
            href={href}
            className="absolute top-2 right-2 z-10 size-8 lg:size-9"
          />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2.5 lg:contents">
        <div
          className={cn(
            "flex flex-1 flex-col items-start gap-1 lg:items-center lg:gap-1.5",
            // Phone rows without the decant chip start a little lower.
            !decant && "max-lg:pt-2",
          )}
        >
          {decant && (
            <span className="mb-0.5 self-end rounded-full bg-brand-deep px-2 py-0.5 text-[9px] font-semibold text-brand-foreground lg:hidden">
              {decantText(decant)}
            </span>
          )}
          {product.notes.length > 0 && (
            <p className="max-w-full truncate text-[9px] font-semibold tracking-[0.1em] text-heading uppercase lg:text-[11px]">
              {product.notes
                .slice(0, 3)
                .map((n) => n.name)
                .join(" · ")}
            </p>
          )}
          <h3 className="line-clamp-2 text-[15px] leading-snug lg:text-xl">
            <Link
              href={href}
              className="after:absolute after:inset-0 after:rounded-[20px]"
            >
              {product.name}
            </Link>
          </h3>
          <Rating
            average={product.ratingAvg}
            count={product.ratingCount}
            className="max-lg:text-xs"
          />
          <Price
            price={product.price}
            compareAt={product.compareAt}
            from={product.variantCount > 1}
            compact
            className="lg:justify-center"
          />
          {product.lowStock && (
            <p className="text-xs font-medium text-destructive">
              Only a few left
            </p>
          )}
        </div>

        {product.inStock ? (
          <AddToCartButton
            slug={product.slug}
            name={product.name}
            href={href}
            variantId={product.defaultVariantId}
            variantIds={product.variantIds}
            multiVariant={product.variantCount > 1}
            className="relative z-10 w-full max-lg:h-9 max-lg:text-xs"
          />
        ) : (
          <Button
            asChild
            variant="secondary"
            className="relative z-10 w-full bg-muted text-muted-foreground hover:bg-muted/80 max-lg:h-9 max-lg:text-xs"
          >
            <a
              href={waLink(
                fillMessage(whatsappConfig.messages.notifyStock, {
                  product: product.name,
                  url: `${siteConfig.url}${href}`,
                }),
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <BellRing aria-hidden />
              <span className="lg:hidden">Notify me</span>
              <span className="max-lg:hidden">Notify on WhatsApp</span>
            </a>
          </Button>
        )}
      </div>
    </article>
  );
}
