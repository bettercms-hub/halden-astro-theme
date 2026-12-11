// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import mdx from "@astrojs/mdx";
import bettercms from "@bettercms-ai/astro";

/**
 * The public URL of your site. Used for canonical links, Open Graph and the sitemap.
 * Set SITE_URL, or replace the fallback with your domain. On Vercel the production
 * URL is picked up automatically, so the demo needs no setup.
 */
const site =
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://example.com");

// https://astro.build/config
export default defineConfig({
  site,
  trailingSlash: "ignore",
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  integrations: [bettercms({ apiUrl: process.env.PUBLIC_BCMS_API_URL || "https://api.bettercms.ai", workspace: process.env.PUBLIC_BCMS_WORKSPACE || "himanshu-sahu", projectId: process.env.PUBLIC_BCMS_PROJECT_ID || "zy6PRquMeWnymVxPR3C8Y" }), mdx(), sitemap({ filter: (page) => !page.includes("/404") })],
  vite: {
    plugins: [tailwindcss()],
  },
});
