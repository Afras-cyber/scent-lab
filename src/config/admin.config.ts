import type { AdminConfig } from "./schema";

// Copy and navigation for the staff area (/admin). Items marked `soon` are
// shown disabled until their page ships.
export const adminConfig = {
  title: "Admin",

  login: {
    eyebrow: "Staff only",
    title: "Sign in",
    email: "Email",
    password: "Password",
    submit: "Sign in",
    submitting: "Signing in…",
    errors: {
      INVALID:
        "Wrong email or password. After 5 wrong tries the account locks for 15 minutes.",
      RATE_LIMITED:
        "Too many sign-in attempts from this network. Please wait 15 minutes.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },

  nav: [
    { label: "Dashboard", href: "/admin", icon: "dashboard" },
    {
      label: "Orders",
      href: "/admin/orders",
      icon: "orders",
      area: "orders",
      soon: true,
    },
    {
      label: "Reviews",
      href: "/admin/reviews",
      icon: "reviews",
      area: "reviews",
      soon: true,
    },
    {
      label: "Products",
      href: "/admin/products",
      icon: "products",
      area: "catalog",
      soon: true,
    },
    {
      label: "Collections",
      href: "/admin/collections",
      icon: "collections",
      area: "catalog",
      soon: true,
    },
    {
      label: "Banners",
      href: "/admin/banners",
      icon: "banners",
      area: "catalog",
      soon: true,
    },
    {
      label: "Settings",
      href: "/admin/settings",
      icon: "settings",
      area: "settings",
      soon: true,
    },
    {
      label: "Staff",
      href: "/admin/staff",
      icon: "staff",
      area: "staff",
      soon: true,
    },
  ],
  soon: "Soon",

  roles: { admin: "Admin", staff: "Staff" },
  signOut: "Sign out",
  viewStore: "View store",

  dashboard: {
    // {name}
    greeting: "Hello, {name}",
    text: "Here is what needs attention today.",
    stats: {
      pendingOrders: "New orders to confirm",
      awaitingPayment: "Bank transfers to verify",
      ordersToday: "Orders today",
      pendingReviews: "Reviews to moderate",
    },
  },
} as const satisfies AdminConfig;
