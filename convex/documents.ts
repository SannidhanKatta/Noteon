import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";

const MAX_TITLE = 200;
const MAX_CONTENT = 800_000; // Convex stores up to 1 MB in one record.
const MAX_NOTES = 2000;
const VERSION_EVERY = 10 * 60_000;
const VERSIONS_KEPT = 20;

async function me(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Please sign in.");
  return identity.subject;
}

/** The note, if it exists and is yours. Both failures look the same from outside. */
async function mine(ctx: QueryCtx, id: Id<"documents">) {
  const userId = await me(ctx);
  const note = await ctx.db.get(id);
  if (!note || note.userId !== userId) throw new ConvexError("That note does not exist.");
  return note;
}

const body = (ctx: QueryCtx, id: Id<"documents">) => ctx.db.query("contents").withIndex("by_document", (q) => q.eq("document", id)).unique();
const textOf = async (ctx: QueryCtx, note: Doc<"documents">) => (await body(ctx, note._id))?.content ?? note.content ?? "";

/** Everything inside a note, at every depth. */
async function inside(ctx: QueryCtx, note: Doc<"documents">) {
  const found: Doc<"documents">[] = [];
  const queue = [note._id];
  const seen = new Set<string>(queue);
  for (let id = queue.shift(); id; id = queue.shift()) {
    const children = await ctx.db.query("documents").withIndex("by_user_parent", (q) => q.eq("userId", note.userId).eq("parentDocument", id)).collect();
    for (const c of children) if (!seen.has(c._id)) { seen.add(c._id); queue.push(c._id); found.push(c); }
  }
  return found;
}

async function keepVersion(ctx: MutationCtx, note: Doc<"documents">, content: string) {
  if (!content) return;
  await ctx.db.insert("versions", { document: note._id, title: note.title, content, savedAt: Date.now() });
  const all = await ctx.db.query("versions").withIndex("by_document", (q) => q.eq("document", note._id)).order("desc").collect();
  for (const old of all.slice(VERSIONS_KEPT)) await ctx.db.delete(old._id);
}

async function write(ctx: MutationCtx, note: Doc<"documents">, content: string) {
  if (content.length > MAX_CONTENT) throw new ConvexError("This note is too long. Move part of it into a page inside.");
  const row = await body(ctx, note._id);
  const fields = { content, updatedAt: Date.now() };
  if (row) await ctx.db.patch(row._id, fields);
  else await ctx.db.insert("contents", { document: note._id, ...fields });
  if (note.content !== undefined) await ctx.db.patch(note._id, { content: undefined });
}

async function checkParent(ctx: QueryCtx, parent: Id<"documents">, moving?: Id<"documents">) {
  let at: Doc<"documents"> | null = await mine(ctx, parent);
  if (at.isArchived) throw new ConvexError("That note is in the trash.");
  for (let i = 0; at && i < 100; i++) {
    if (at._id === moving) throw new ConvexError("A note cannot go inside itself.");
    at = at.parentDocument ? await ctx.db.get(at.parentDocument) : null;
  }
}

/** Every note you have, without its text. The sidebar, search and trash are all drawn from this. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await me(ctx);
    const notes = await ctx.db.query("documents").withIndex("by_user", (q) => q.eq("userId", userId)).order("desc").take(MAX_NOTES);
    return notes.map(({ _id, _creationTime, title, icon, coverImage, parentDocument, isArchived, isPublished }) => ({ _id, _creationTime, title, icon, coverImage, parentDocument, isArchived, isPublished }));
  },
});

export const getContent = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    const id = ctx.db.normalizeId("documents", args.id);
    const note = id && (await ctx.db.get(id));
    return note && identity && note.userId === identity.subject ? textOf(ctx, note) : null;
  },
});

/** What a stranger with the link may see: nothing about the owner, nothing unless it is published. */
export const getPublished = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const id = ctx.db.normalizeId("documents", args.id);
    const note = id && (await ctx.db.get(id));
    if (!note || !note.isPublished || note.isArchived) return null;
    return { title: note.title, icon: note.icon, coverImage: note.coverImage, content: await textOf(ctx, note) };
  },
});

export const create = mutation({
  args: { title: v.string(), parentDocument: v.optional(v.id("documents")), content: v.optional(v.string()), icon: v.optional(v.string()), coverImage: v.optional(v.string()) },
  handler: async (ctx, { title, parentDocument, content, icon, coverImage }) => {
    const userId = await me(ctx);
    if (parentDocument) await checkParent(ctx, parentDocument);
    const have = await ctx.db.query("documents").withIndex("by_user", (q) => q.eq("userId", userId)).take(MAX_NOTES);
    if (have.length >= MAX_NOTES) throw new ConvexError("You have reached 2,000 notes. Empty the trash to make room.");
    const id = await ctx.db.insert("documents", { title: title.slice(0, MAX_TITLE), parentDocument, icon: icon?.slice(0, 16), coverImage: safeCover(coverImage), userId, isArchived: false, isPublished: false });
    if (content) await write(ctx, (await ctx.db.get(id))!, content);
    return id;
  },
});

/** Covers are one of our patterns or a picture over https, never a script or a local file. */
function safeCover(cover?: string) {
  if (!cover) return undefined;
  if (cover.length > 2000 || !/^(pattern:[a-z]+|https:\/\/\S+)$/.test(cover)) throw new ConvexError("That picture cannot be used as a cover.");
  return cover;
}

export const update = mutation({
  args: { id: v.id("documents"), title: v.optional(v.string()), content: v.optional(v.string()), icon: v.optional(v.union(v.string(), v.null())), coverImage: v.optional(v.union(v.string(), v.null())), isPublished: v.optional(v.boolean()) },
  handler: async (ctx, { id, title, content, icon, coverImage, isPublished }) => {
    const note = await mine(ctx, id);
    const change: Partial<Doc<"documents">> = {};
    if (title !== undefined) change.title = title.slice(0, MAX_TITLE);
    if (icon !== undefined) change.icon = icon?.slice(0, 16);
    if (isPublished !== undefined) change.isPublished = isPublished;
    if (coverImage !== undefined) {
      change.coverImage = safeCover(coverImage ?? undefined);
      if (note.coverFile) { await ctx.storage.delete(note.coverFile); change.coverFile = undefined; }
    }
    if (Object.keys(change).length) await ctx.db.patch(id, change);
    if (content !== undefined) {
      const before = await textOf(ctx, note);
      if (content === before) return;
      const last = await ctx.db.query("versions").withIndex("by_document", (q) => q.eq("document", id)).order("desc").first();
      if (Date.now() - (last?.savedAt ?? 0) > VERSION_EVERY) await keepVersion(ctx, note, before);
      await write(ctx, { ...note, ...change }, content);
    }
  },
});

export const move = mutation({
  args: { id: v.id("documents"), parentDocument: v.union(v.id("documents"), v.null()) },
  handler: async (ctx, { id, parentDocument }) => {
    await mine(ctx, id);
    if (parentDocument) await checkParent(ctx, parentDocument, id);
    await ctx.db.patch(id, { parentDocument: parentDocument ?? undefined });
  },
});

export const archive = mutation({
  args: { id: v.id("documents") },
  handler: async (ctx, { id }) => {
    const note = await mine(ctx, id);
    for (const n of [note, ...(await inside(ctx, note))]) await ctx.db.patch(n._id, { isArchived: true });
  },
});

export const restore = mutation({
  args: { id: v.id("documents") },
  handler: async (ctx, { id }) => {
    const note = await mine(ctx, id);
    const parent = note.parentDocument ? await ctx.db.get(note.parentDocument) : null;
    if (note.parentDocument && (!parent || parent.isArchived)) await ctx.db.patch(id, { parentDocument: undefined });
    for (const n of [note, ...(await inside(ctx, note))]) await ctx.db.patch(n._id, { isArchived: false });
  },
});

/** Deletes for good, with everything inside. Only from the trash. */
export const remove = mutation({
  args: { id: v.id("documents") },
  handler: async (ctx, { id }) => {
    const note = await mine(ctx, id);
    if (!note.isArchived) throw new ConvexError("Move it to the trash first.");
    for (const n of [note, ...(await inside(ctx, note))]) {
      const text = await body(ctx, n._id);
      if (text) await ctx.db.delete(text._id);
      for (const old of await ctx.db.query("versions").withIndex("by_document", (q) => q.eq("document", n._id)).collect()) await ctx.db.delete(old._id);
      if (n.coverFile) await ctx.storage.delete(n.coverFile);
      await ctx.db.delete(n._id);
    }
  },
});

export const versions = query({
  args: { id: v.id("documents") },
  handler: async (ctx, { id }) => {
    await mine(ctx, id);
    const all = await ctx.db.query("versions").withIndex("by_document", (q) => q.eq("document", id)).order("desc").take(VERSIONS_KEPT);
    return all.map(({ _id, title, content, savedAt }) => ({ _id: _id as string, title, content, savedAt }));
  },
});

export const saveVersion = mutation({
  args: { id: v.id("documents") },
  handler: async (ctx, { id }) => {
    const note = await mine(ctx, id);
    await keepVersion(ctx, note, await textOf(ctx, note));
  },
});

/** Puts an old version back, keeping what it replaces. */
export const restoreVersion = mutation({
  args: { id: v.id("documents"), version: v.id("versions") },
  handler: async (ctx, { id, version }) => {
    const note = await mine(ctx, id);
    const old = await ctx.db.get(version);
    if (!old || old.document !== id) throw new ConvexError("That version does not exist.");
    await keepVersion(ctx, note, await textOf(ctx, note));
    await write(ctx, note, old.content);
  },
});

export const coverUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await me(ctx);
    return ctx.storage.generateUploadUrl();
  },
});

export const setCoverFile = mutation({
  args: { id: v.id("documents"), file: v.id("_storage") },
  handler: async (ctx, { id, file }) => {
    const note = await mine(ctx, id);
    const info = await ctx.db.system.get(file);
    const url = await ctx.storage.getUrl(file);
    if (!info || !url) throw new ConvexError("That upload did not arrive.");
    if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(info.contentType ?? "") || info.size > 5_000_000) {
      await ctx.storage.delete(file);
      return { ok: false as const };
    }
    if (note.coverFile) await ctx.storage.delete(note.coverFile);
    await ctx.db.patch(id, { coverFile: file, coverImage: url });
    return { ok: true as const };
  },
});
