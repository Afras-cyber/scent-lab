// Links staff type in the admin panel (banner buttons, menu links) must stay
// on the site: `//evil.example` or `https://…` would leave the shop.
export const SITE_PATH = /^\/(?!\/)\S*$/;

export const SITE_PATH_MESSAGE =
  "Use a shop path that starts with /, e.g. /shop";
