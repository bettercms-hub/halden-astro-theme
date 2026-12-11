import { getCollection, type CollectionEntry } from "astro:content";
import { bcmsEntries as bcmsLoadEntries, text as bcmsText, get as bcmsGet, image as bcmsImage } from "@bettercms-ai/astro/blueprint";
const bcmsCollection_blog = async <T,>(site: T[] | Promise<T[]>, keep?: (e: T) => unknown): Promise<T[]> => {
  type Reader = Awaited<ReturnType<typeof bcmsLoadEntries>>["entries"][number]["reader"];
  const store = new Map<string, Reader>();
  for (let offset = 0, total = 1; offset < total; offset += 500) {
    const bcmsPage = await bcmsLoadEntries(null, "blog", { limit: 500, offset });
    for (const e of bcmsPage.entries) store.set(e.slug, e.reader);
    total = bcmsPage.total;
  }
  const slugsOf = (e: { id?: string; slug?: string; file?: string }): string[] => {
    const raw = e.slug ?? e.id ?? String(e.file ?? "").replace(/\/index\.[^/.]+$/, "").replace(/^.*\//, "").replace(/\.[^/.]+$/, "");
    const path = raw.replace(/\/index$/i, "");
    const base = path.replace(/^.*\//, "");
    const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const undated = (s: string) => s.replace(/^\d{4}-\d{2}-\d{2}-/, "");
    return [slug(undated(base)), slug(base), slug(undated(path)), slug(path)];
  };
  const own = (await site) as (T & { data?: Record<string, any> })[];
  const proto: Record<string, any> = own[0]?.data ?? {};
  const like = (was: unknown, v: unknown) => (was instanceof Date && (typeof v === "string" || typeof v === "number") ? new Date(v) : v);
  const shape = (s: (typeof own)[number] | undefined, slug: string, r: Reader): T => {
    const d: Record<string, any> = s?.data ?? {};
    const t: Record<string, any> = s ? d : proto;
    return { ...(s ?? { id: slug, slug, collection: "blog", body: "" }), data: { ...d, author: { ...d.author, bio: bcmsGet(r, "content.author.bio"), name: bcmsText(r, "content.author.name"), role: bcmsText(r, "content.author.role") }, category: bcmsText(r, "content.category"), date: like(t.date, bcmsText(r, "content.date")), excerpt: bcmsText(r, "content.excerpt"), featured: bcmsGet(r, "content.featured"), imageAlt: bcmsImage(r, "content.image")?.altOverride ?? bcmsImage(r, "content.image")?.alt ?? d.imageAlt, readingTime: bcmsText(r, "content.readingTime"), subtitle: bcmsGet(r, "content.subtitle"), tags: bcmsGet(r, "content.tags") ?? [], title: bcmsText(r, "content.title") } } as unknown as T;
  };
  const out: T[] = [];
  const seen = new Set<string>();
  for (const s of own) {
    const slug = slugsOf(s as { id?: string; slug?: string; file?: string }).find((x) => store.has(x));
    if (slug === undefined || seen.has(slug)) continue;
    seen.add(slug);
    out.push(shape(s, slug, store.get(slug)!));
  }
  const need = ["content.date","content.image"];
  const empty = (v: unknown) => v === undefined || v === null || v === "" || (typeof v === "object" && !Array.isArray(v) && "src" in v && !(v as { src?: unknown }).src);
  const warned = ((globalThis as { bcmsIncomplete?: Set<string> }).bcmsIncomplete ??= new Set<string>());
  for (const [slug, r] of store) {
    if (seen.has(slug)) continue;
    const miss = need.find((p) => empty(bcmsGet(r, p)));
    if (miss === undefined) out.push(shape(undefined, slug, r));
    else if (!warned.has("blog/" + slug)) {
      warned.add("blog/" + slug);
      console.warn(`[bettercms] ENTRY_NEW_ENTRY_INCOMPLETE: entry ${slug} of collection blog holds no ${miss}, which the site's code needs; it gets no card, page or feed item until it does.`);
    }
  }
  return keep ? out.filter((e) => keep(e)) : out;
};

/**
 * Helpers for blog posts (content collections in src/content.config.ts).
 * Add a post: create src/content/blog/<slug>.mdx with frontmatter. The file name is the URL.
 */

export type Post = CollectionEntry<"blog">;

/** All posts, newest first. */
export async function getPosts(): Promise<Post[]> {
  return (await bcmsCollection_blog(getCollection("blog"))).sort((a, b) => b.data.date.localeCompare(a.data.date));
}


/** "2026-09-02" → "Sep 2, 2026" */
export function formatDate(iso: string, month: "short" | "long" = "short") {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month, day: "numeric", year: "numeric", timeZone: "UTC" });
}
