import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  documents: defineTable({
    title: v.string(),
    userId: v.string(),
    isArchived: v.boolean(),
    parentDocument: v.optional(v.id("documents")),
    /** Where notes written before version 2 keep their text. It moves to `contents` on the next save. */
    content: v.optional(v.string()),
    coverImage: v.optional(v.string()),
    coverFile: v.optional(v.id("_storage")),
    icon: v.optional(v.string()),
    isPublished: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_user_parent", ["userId", "parentDocument"]),

  /** The text lives apart from the note, so typing does not reload everyone's sidebar. */
  contents: defineTable({
    document: v.id("documents"),
    content: v.string(),
    updatedAt: v.number(),
  }).index("by_document", ["document"]),

  versions: defineTable({
    document: v.id("documents"),
    title: v.string(),
    content: v.string(),
    savedAt: v.number(),
  }).index("by_document", ["document", "savedAt"]),
});
