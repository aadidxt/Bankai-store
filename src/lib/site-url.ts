/**
 * The public address of the store, used for the sitemap, social previews and
 * Google product data. Set NEXT_PUBLIC_SITE_URL once you have a domain; on
 * Render the service's own address is used automatically until then.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000").replace(/\/+$/, "");
