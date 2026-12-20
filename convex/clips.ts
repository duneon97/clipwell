import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { normalizePublicHttpUrl } from "./lib/publicUrl";
import { cleanMultiline, cleanText } from "./lib/text";

const clipValidator = v.object({
  _id: v.id("clips"),
  _creationTime: v.number(),
  boardId: v.id("boards"),
  kind: v.union(v.literal("note"), v.literal("link")),
  title: v.string(),
  body: v.string(),
  url: v.optional(v.string()),
  excerpt: v.string(),
  status: v.union(
    v.literal("ready"),
    v.literal("queued"),
    v.literal("scraping"),
    v.literal("failed"),
  ),
  error: v.optional(v.string()),
  pinned: v.boolean(),
  authorName: v.string(),
  createdAt: v.number(),
  updatedAt: v.number(),
  commentCount: v.number(),
});

const SCRAPE_WINDOW_MS = 10 * 60 * 1000;
const SCRAPE_LIMIT = 8;

export const listByBoard = query({
  args: { boardId: v.id("boards") },
  returns: v.array(clipValidator),
  handler: async (ctx, args) => {
    const clips = await ctx.db
      .query("clips")
      .withIndex("by_board_and_createdAt", (q) => q.eq("boardId", args.boardId))
      .order("desc")
      .take(80);
    return clips.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt - a.createdAt;
    });
  },
});

export const getInternal = internalQuery({
  args: { clipId: v.id("clips") },
  returns: v.union(clipValidator, v.null()),
  handler: async (ctx, args) => {
    return await ctx.db.get(args.clipId);
  },
});

export const addNote = mutation({
  args: {
    boardId: v.id("boards"),
    title: v.string(),
    body: v.string(),
    authorName: v.string(),
  },
  returns: v.id("clips"),
  handler: async (ctx, args) => {
    const board = await ctx.db.get(args.boardId);
    if (!board) throw new Error("That board is gone.");

    const now = Date.now();
    const clipId = await ctx.db.insert("clips", {
      boardId: args.boardId,
      kind: "note",
      title: cleanText(args.title, 120, "Title"),
      body: cleanMultiline(args.body, 4000, "Note"),
      excerpt: "",
      status: "ready",
      pinned: false,
      authorName: cleanText(args.authorName, 40, "Your name"),
      createdAt: now,
      updatedAt: now,
      commentCount: 0,
    });
    await ctx.db.patch(board._id, { clipCount: board.clipCount + 1 });
    return clipId;
  },
});

export const addLink = mutation({
  args: {
    boardId: v.id("boards"),
    url: v.string(),
    note: v.string(),
    authorName: v.string(),
  },
  returns: v.id("clips"),
  handler: async (ctx, args) => {
    const board = await ctx.db.get(args.boardId);
    if (!board) throw new Error("That board is gone.");

    const url = normalizePublicHttpUrl(args.url);
    const note = args.note.trim();
    if (note.length > 1000) {
      throw new Error("The note on a link must be 1000 characters or fewer.");
    }

    const since = Date.now() - SCRAPE_WINDOW_MS;
    const recent = await ctx.db
      .query("scrapeAttempts")
      .withIndex("by_board_and_createdAt", (q) =>
        q.eq("boardId", args.boardId).gte("createdAt", since),
      )
      .take(SCRAPE_LIMIT);
    if (recent.length >= SCRAPE_LIMIT) {
      throw new Error("This board has clipped enough pages for now. Try again in a few minutes.");
    }

    const now = Date.now();
    const clipId = await ctx.db.insert("clips", {
      boardId: args.boardId,
      kind: "link",
      title: url,
      body: note,
      url,
      excerpt: "",
      status: "queued",
      pinned: false,
      authorName: cleanText(args.authorName, 40, "Your name"),
      createdAt: now,
      updatedAt: now,
      commentCount: 0,
    });
    await ctx.db.insert("scrapeAttempts", { boardId: args.boardId, createdAt: now });
    await ctx.db.patch(board._id, { clipCount: board.clipCount + 1 });
    await ctx.scheduler.runAfter(0, internal.scrape.clipPage, { clipId });
    return clipId;
  },
});

export const retryLink = mutation({
  args: { clipId: v.id("clips") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const clip = await ctx.db.get(args.clipId);
    if (!clip || clip.kind !== "link" || !clip.url) {
      throw new Error("Only a failed link can be retried.");
    }
    if (clip.status !== "failed") {
      throw new Error("That clip is not waiting on a retry.");
    }
    await ctx.db.patch(clip._id, {
      status: "queued",
      error: undefined,
      updatedAt: Date.now(),
    });
    await ctx.scheduler.runAfter(0, internal.scrape.clipPage, { clipId: clip._id });
    return null;
  },
});

export const togglePin = mutation({
  args: { clipId: v.id("clips") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const clip = await ctx.db.get(args.clipId);
    if (!clip) throw new Error("That clip is gone.");
    await ctx.db.patch(clip._id, {
      pinned: !clip.pinned,
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const remove = mutation({
  args: { clipId: v.id("clips") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const clip = await ctx.db.get(args.clipId);
    if (!clip) return null;
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_clip", (q) => q.eq("clipId", clip._id))
      .take(100);
    for (const comment of comments) {
      await ctx.db.delete(comment._id);
    }
    await ctx.db.delete(clip._id);
    const board = await ctx.db.get(clip.boardId);
    if (board) {
      await ctx.db.patch(board._id, {
        clipCount: Math.max(0, board.clipCount - 1),
      });
    }
    return null;
  },
});

export const markScraping = internalMutation({
  args: { clipId: v.id("clips") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const clip = await ctx.db.get(args.clipId);
    if (!clip) return null;
    await ctx.db.patch(clip._id, {
      status: "scraping",
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const saveScrape = internalMutation({
  args: {
    clipId: v.id("clips"),
    title: v.string(),
    excerpt: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const clip = await ctx.db.get(args.clipId);
    if (!clip) return null;
    await ctx.db.patch(clip._id, {
      title: args.title,
      excerpt: args.excerpt,
      status: "ready",
      error: undefined,
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const failScrape = internalMutation({
  args: {
    clipId: v.id("clips"),
    error: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const clip = await ctx.db.get(args.clipId);
    if (!clip) return null;
    await ctx.db.patch(clip._id, {
      status: "failed",
      error: args.error,
      updatedAt: Date.now(),
    });
    return null;
  },
});
