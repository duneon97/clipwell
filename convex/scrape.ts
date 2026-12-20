"use node";

import { Firecrawl } from "firecrawl";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";

function readFirecrawlKey(): string | undefined {
  const runtime = globalThis as {
    process?: { env?: Record<string, string | undefined> };
  };
  const value = runtime.process?.env?.FIRECRAWL_API_KEY?.trim();
  return value ? value : undefined;
}

function excerptFrom(description: string, markdown: string): string {
  const parts = [description.trim(), markdown.trim()].filter((part) => part.length > 0);
  return parts.join("\n\n").slice(0, 1800);
}

export const clipPage = internalAction({
  args: { clipId: v.id("clips") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const clip = await ctx.runQuery(internal.clips.getInternal, {
      clipId: args.clipId,
    });
    if (!clip || clip.kind !== "link" || !clip.url) {
      return null;
    }

    await ctx.runMutation(internal.clips.markScraping, { clipId: clip._id });

    try {
      const apiKey = readFirecrawlKey();
      const firecrawl = apiKey
        ? new Firecrawl({ apiKey })
        : new Firecrawl();
      const doc = await firecrawl.scrape(clip.url, {
        formats: ["markdown"],
        onlyMainContent: true,
      });

      const metadata = doc.metadata ?? {};
      const titleSource =
        (typeof metadata.title === "string" && metadata.title) ||
        (typeof metadata.ogTitle === "string" && metadata.ogTitle) ||
        clip.url;
      const description =
        (typeof metadata.description === "string" && metadata.description) ||
        (typeof metadata.ogDescription === "string" && metadata.ogDescription) ||
        "";
      const markdown = typeof doc.markdown === "string" ? doc.markdown : "";
      const excerpt = excerptFrom(description, markdown);
      if (excerpt.length === 0) {
        throw new Error("Firecrawl returned the page without readable text.");
      }

      await ctx.runMutation(internal.clips.saveScrape, {
        clipId: clip._id,
        title: titleSource.replace(/\s+/g, " ").trim().slice(0, 160),
        excerpt,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Firecrawl could not read that page.";
      await ctx.runMutation(internal.clips.failScrape, {
        clipId: clip._id,
        error: message.slice(0, 240),
      });
    }

    return null;
  },
});
