import { getImageProps } from "next/image";
import Link from "next/link";

import { getBanners } from "@/features/catalog/queries";

// Banner artwork sizes from the design. Admin uploads should match them.
const DESKTOP = { width: 1440, height: 548 };
const MOBILE = { width: 390, height: 172 };

/**
 * Full-width hero banner (the first active `hero` banner). The artwork carries
 * its own text, so the title is only the alt text and link label.
 */
export async function Hero() {
  const [banner] = await getBanners("hero");
  if (!banner) return null;

  // The banner is the page's largest paint: fetch it first. (`priority` is
  // deprecated in Next 16 and no longer raises the fetch priority.)
  const common = {
    alt: banner.alt,
    sizes: "100vw",
    loading: "eager",
    fetchPriority: "high",
  } as const;
  const {
    props: { srcSet: desktop },
  } = getImageProps({ ...common, ...DESKTOP, src: banner.imageDesktop });
  const {
    props: { srcSet: mobile, ...img },
  } = getImageProps({
    ...common,
    ...MOBILE,
    src: banner.imageMobile ?? banner.imageDesktop,
  });

  const picture = (
    <picture>
      <source media="(min-width: 768px)" srcSet={desktop} />
      <source srcSet={mobile} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes from getImageProps */}
      <img {...img} className="h-auto w-full" />
    </picture>
  );

  return (
    // Edge to edge on desktop; a rounded card inside the gutters on mobile.
    <section aria-label={banner.title}>
      <div className="">
        {banner.ctaHref ? (
          <Link
            href={banner.ctaHref}
            className="max-md:rounded-bottom-2xl block overflow-hidden"
          >
            {picture}
          </Link>
        ) : (
          <div className="max-md:rounded-bottom-2xl overflow-hidden">
            {picture}
          </div>
        )}
      </div>
    </section>
  );
}
