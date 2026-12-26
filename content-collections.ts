import { defineCollection, defineConfig } from "@content-collections/core";
import { z } from "zod";
import { serifSubset } from "./scripts/serif-subset";

/** Characters counted one by one (CJK); everything else is counted in words. */
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;

/** Update dates are shown as the author's calendar day, wherever the site is built. */
const DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" });

/**
 * Reading stats from the MDX source, computed at build time so the home list
 * and the article header can show them without shipping post bodies.
 */
function readingStats(content: string): { chars: number; minutes: number } {
  const text = content
    .replace(/^(import|export)\s.*$/gm, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1");
  const cjk = text.match(CJK)?.length ?? 0;
  const words = text.replace(CJK, " ").match(/[A-Za-z0-9][\w'-]*/g)?.length ?? 0;
  return { chars: cjk + words, minutes: Math.max(1, Math.round(cjk / 400 + words / 220)) };
}

/** Latest `<Update date="…">` in the post as "YYYY.MM.DD"; dates not after the post itself are ignored. */
function lastUpdated(content: string, published: Date): string | undefined {
  let latest: Date | undefined;
  for (const [, raw] of content.matchAll(/<Update\s+date="([^"]+)"/g)) {
    const d = new Date(raw!.replace(/\./g, "/").replace("年", "/").replace("月", "/").replace("日", " "));
    if (Number.isNaN(d.getTime()) || d <= published) continue;
    if (!latest || d > latest) latest = d;
  }
  return latest && DAY.format(latest).replaceAll("-", ".");
}

/** Drops the body again so the generated collection stays frontmatter-sized. */
const withStats = async <T extends { title: string; content: string; date: Date }>({ content, ...doc }: T) => ({
  serif: await serifSubset(doc.title, content),
  ...doc,
  ...readingStats(content),
  updated: lastUpdated(content, doc.date),
});

const posts = defineCollection({
  name: "posts",
  directory: "src/routes/(post)",
  include: "**/*.mdx",
  parser: 'frontmatter',
  schema: z.object({
    date: z.codec(z.string(), z.date(), {
      decode: (isoString) => new Date(isoString),
      encode: (date) => date.toISOString(),
    }),
    title: z.string(),
    description: z.string().optional().nullable(),
    categories: z.array(z.string()).optional().nullable(),
    draft: z.boolean().optional(),
    tags: z.array(z.string()).optional(),
    toc: z.boolean().optional(),
    author: z.string().optional(),
    content: z.string(),
  }),
  transform: withStats,
});

const appMdx = defineCollection({
  name: "appMdx",
  directory: "src/routes/(app)",
  include: "*/index.mdx",
  parser: 'frontmatter',
  schema: z.object({
    date: z.codec(z.string(), z.date(), {
      decode: (isoString) => new Date(isoString),
      encode: (date) => date.toISOString(),
    }),
    title: z.string(),
    description: z.string().optional().nullable(),
    categories: z.array(z.string()).optional().nullable(),
    draft: z.boolean().optional(),
    tags: z.array(z.string()).optional(),
    toc: z.boolean().optional(),
    author: z.string().optional(),
    content: z.string(),
  }),
  transform: (doc) =>
    withStats({
      ...doc,
      _meta: {
        ...doc._meta,
        path: doc._meta.directory,
      },
    }),
});

const appRoutes = defineCollection({
  name: "appRoutes",
  directory: "src/routes/(app)",
  include: "*/meta.json",
  parser: 'json',
  schema: z.object({
    date: z.codec(z.string(), z.date(), {
      decode: (isoString) => new Date(isoString),
      encode: (date) => date.toISOString(),
    }),
    title: z.string(),
    description: z.string().optional().nullable(),
    categories: z.array(z.string()).optional().nullable(),
    draft: z.boolean().optional(),
    tags: z.array(z.string()).optional(),
    toc: z.boolean().optional(),
    author: z.string().optional(),
  }),
  transform: (doc) => ({
    ...doc,
    _meta: {
      ...doc._meta,
      path: doc._meta.directory,
    },
  }),
});

export default defineConfig({
  content: [posts, appMdx, appRoutes],
});
