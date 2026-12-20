import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  boards: defineTable({
    title: v.string(),
    slug: v.string(),
    purpose: v.string(),
    createdAt: v.number(),
    clipCount: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_createdAt", ["createdAt"]),

  clips: defineTable({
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
  })
    .index("by_board", ["boardId"])
    .index("by_board_and_createdAt", ["boardId", "createdAt"]),

  comments: defineTable({
    clipId: v.id("clips"),
    boardId: v.id("boards"),
    body: v.string(),
    authorName: v.string(),
    createdAt: v.number(),
  }).index("by_clip", ["clipId", "createdAt"]),

  scrapeAttempts: defineTable({
    boardId: v.id("boards"),
    createdAt: v.number(),
  }).index("by_board_and_createdAt", ["boardId", "createdAt"]),
});
