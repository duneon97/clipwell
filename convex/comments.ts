import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { cleanMultiline, cleanText } from "./lib/text";

export const listByClip = query({
  args: { clipId: v.id("clips") },
  returns: v.array(
    v.object({
      _id: v.id("comments"),
      _creationTime: v.number(),
      clipId: v.id("clips"),
      boardId: v.id("boards"),
      body: v.string(),
      authorName: v.string(),
      createdAt: v.number(),
    }),
  ),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("comments")
      .withIndex("by_clip", (q) => q.eq("clipId", args.clipId))
      .order("asc")
      .take(50);
  },
});

export const add = mutation({
  args: {
    clipId: v.id("clips"),
    body: v.string(),
    authorName: v.string(),
  },
  returns: v.id("comments"),
  handler: async (ctx, args) => {
    const clip = await ctx.db.get(args.clipId);
    if (!clip) throw new Error("That clip is gone.");
    const commentId = await ctx.db.insert("comments", {
      clipId: clip._id,
      boardId: clip.boardId,
      body: cleanMultiline(args.body, 1000, "Comment"),
      authorName: cleanText(args.authorName, 40, "Your name"),
      createdAt: Date.now(),
    });
    await ctx.db.patch(clip._id, {
      commentCount: clip.commentCount + 1,
      updatedAt: Date.now(),
    });
    return commentId;
  },
});
