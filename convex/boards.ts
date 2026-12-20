import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { cleanText, slugify } from "./lib/text";

export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("boards"),
      _creationTime: v.number(),
      title: v.string(),
      slug: v.string(),
      purpose: v.string(),
      createdAt: v.number(),
      clipCount: v.number(),
    }),
  ),
  handler: async (ctx) => {
    return await ctx.db.query("boards").withIndex("by_createdAt").order("desc").take(40);
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  returns: v.union(
    v.object({
      _id: v.id("boards"),
      _creationTime: v.number(),
      title: v.string(),
      slug: v.string(),
      purpose: v.string(),
      createdAt: v.number(),
      clipCount: v.number(),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("boards")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    purpose: v.string(),
  },
  returns: v.object({
    boardId: v.id("boards"),
    slug: v.string(),
  }),
  handler: async (ctx, args) => {
    const title = cleanText(args.title, 80, "Board title");
    const purpose = cleanText(args.purpose, 180, "Board purpose");
    const base = slugify(title);

    let slug = base;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const existing = await ctx.db
        .query("boards")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique();
      if (!existing) break;
      slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    }

    const boardId = await ctx.db.insert("boards", {
      title,
      slug,
      purpose,
      createdAt: Date.now(),
      clipCount: 0,
    });
    return { boardId, slug };
  },
});
