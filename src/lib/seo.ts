import { siteConfig } from "@/config/site";

/** Default share image (1200×630), served from the BetterCMS media library. */
export const defaultOgImage = { src: "https://cdn.bettercms.ai/media/43cf807e-291c-4109-9449-659aa346652e/og.png?v=1", width: 1200, height: 630 };

/** "Pricing" → "Pricing | Halden". No title → the default site title. */
export function pageTitle(title?: string) {
  return title ? `${title} | ${siteConfig.name}` : siteConfig.title;
}

/** Absolute URL for a path, using the `site` from astro.config.mjs. */
export function absoluteUrl(path: string) {
  return new URL(path, `${siteConfig.url}/`).toString();
}
