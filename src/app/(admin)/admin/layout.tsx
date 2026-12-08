import { poppins } from "@/lib/admin-fonts";
import { cn } from "@/lib/utils";

// The panel and its login page: Poppins headings (`.admin-root` in
// globals.css). The storefront never loads the font.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className={cn(poppins.variable, "admin-root flex flex-1 flex-col")}>
      {children}
    </div>
  );
}
