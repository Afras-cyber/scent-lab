import type { ReactNode } from "react";

import { CartDrawerLoader } from "@/components/cart/cart-drawer-loader";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { OfferBar } from "@/components/layout/offer-bar";
import { TopBar } from "@/components/layout/top-bar";
import { WhatsappFloat } from "@/components/layout/whatsapp-float";
import { QuickViewDialog } from "@/components/product/quick-view-dialog";
import { waLink } from "@/lib/whatsapp/link";

/**
 * The storefront's chrome around a page: offer bar, header, footer, the
 * floating and bottom navigation, and the cart and quick view dialogs. Used
 * by the storefront layout and by the 404 page, which renders outside it.
 */
export function StorefrontShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-gold px-4 py-2 font-semibold text-brand-deep focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <OfferBar />
      <TopBar />
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <WhatsappFloat />
      <QuickViewDialog />
      <CartDrawerLoader />
      <BottomNav whatsappHref={waLink()} />
    </>
  );
}
