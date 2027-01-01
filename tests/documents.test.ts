import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const d = api.documents;
function setup() {
  const t = convexTest(schema, modules);
  return { t, asha: t.withIdentity({ subject: "asha" }), ravi: t.withIdentity({ subject: "ravi" }) };
}
type As = ReturnType<typeof setup>["asha"];
async function chain(u: As) {
  const a = await u.mutation(d.create, { title: "A" });
  const b = await u.mutation(d.create, { title: "B", parentDocument: a });
  const c = await u.mutation(d.create, { title: "C", parentDocument: b, content: "deep" });
  return { a, b, c };
}

test("signed-out visitors can do nothing", async () => {
  const { t } = setup();
  await expect(t.query(d.list, {})).rejects.toThrow("sign in");
  await expect(t.mutation(d.create, { title: "x" })).rejects.toThrow("sign in");
  await expect(t.mutation(d.coverUploadUrl, {})).rejects.toThrow("sign in");
});

test("nobody can read or change someone else's note", async () => {
  const { asha, ravi } = setup();
  const { a } = await chain(asha);
  expect(await ravi.query(d.list, {})).toEqual([]);
  expect(await ravi.query(d.getContent, { id: a })).toBeNull();
  for (const go of [() => ravi.mutation(d.update, { id: a, title: "mine" }), () => ravi.mutation(d.archive, { id: a }), () => ravi.mutation(d.move, { id: a, parentDocument: null }), () => ravi.query(d.versions, { id: a }), () => ravi.mutation(d.create, { title: "x", parentDocument: a })]) await expect(go()).rejects.toThrow("does not exist");
});

test("a published note is public, without its owner; unpublishing or trashing hides it", async () => {
  const { t, asha } = setup();
  const { c } = await chain(asha);
  expect(await t.query(d.getPublished, { id: c })).toBeNull();
  await asha.mutation(d.update, { id: c, isPublished: true });
  const seen = await t.query(d.getPublished, { id: c });
  expect(seen).toMatchObject({ title: "C", content: "deep" });
  expect(JSON.stringify(seen)).not.toContain("asha");
  await asha.mutation(d.archive, { id: c });
  expect(await t.query(d.getPublished, { id: c })).toBeNull();
  expect(await t.query(d.getPublished, { id: "nonsense" })).toBeNull();
});

test("trash takes everything inside, restore brings it back, delete leaves nothing behind", async () => {
  const { t, asha } = setup();
  const { a, b } = await chain(asha);
  await expect(asha.mutation(d.remove, { id: a })).rejects.toThrow("trash first");
  await asha.mutation(d.archive, { id: a });
  expect((await asha.query(d.list, {})).every((n) => n.isArchived)).toBe(true);
  await asha.mutation(d.restore, { id: b });
  const list = await asha.query(d.list, {});
  expect(list.find((n) => n._id === b)).toMatchObject({ isArchived: false });
  expect(list.find((n) => n._id === b)?.parentDocument).toBeUndefined();
  expect(list.find((n) => n.title === "C")?.isArchived).toBe(false);
  await asha.mutation(d.archive, { id: b });
  await asha.mutation(d.remove, { id: b });
  await asha.mutation(d.remove, { id: a });
  expect(await t.run(async (ctx) => [...(await ctx.db.query("documents").collect()), ...(await ctx.db.query("contents").collect()), ...(await ctx.db.query("versions").collect())])).toEqual([]);
});

test("a note cannot move inside itself", async () => {
  const { asha } = setup();
  const { a, b, c } = await chain(asha);
  await expect(asha.mutation(d.move, { id: a, parentDocument: c })).rejects.toThrow("inside itself");
  await expect(asha.mutation(d.move, { id: a, parentDocument: a })).rejects.toThrow("inside itself");
  await asha.mutation(d.move, { id: c, parentDocument: a });
  await asha.mutation(d.move, { id: b, parentDocument: null });
  const list = await asha.query(d.list, {});
  expect(list.find((n) => n._id === c)?.parentDocument).toBe(a);
  expect(list.find((n) => n._id === b)?.parentDocument).toBeUndefined();
});

test("versions: one every ten minutes, restoring keeps what it replaces", async () => {
  vi.useFakeTimers({ now: new Date("2027-01-01T10:00:00Z") });
  const { asha } = setup();
  const id = await asha.mutation(d.create, { title: "N", content: "one" });
  await asha.mutation(d.update, { id, content: "two" });
  await asha.mutation(d.update, { id, content: "three" });
  expect((await asha.query(d.versions, { id })).map((x) => x.content)).toEqual(["one"]);
  vi.advanceTimersByTime(11 * 60_000);
  await asha.mutation(d.update, { id, content: "four" });
  const [, one] = await asha.query(d.versions, { id });
  await asha.mutation(d.restoreVersion, { id, version: one._id as Id<"versions"> });
  expect(await asha.query(d.getContent, { id })).toBe("one");
  expect((await asha.query(d.versions, { id })).map((x) => x.content)).toEqual(["four", "three", "one"]);
  for (let i = 0; i < 25; i++) await asha.mutation(d.saveVersion, { id });
  expect(await asha.query(d.versions, { id })).toHaveLength(20);
  vi.useRealTimers();
});

test("notes from before version 2 open, and move over on the next save", async () => {
  const { t, asha } = setup();
  const id = await t.run((ctx) => ctx.db.insert("documents", { title: "Old", userId: "asha", isArchived: false, isPublished: true, content: "old words" }));
  expect(await asha.query(d.getContent, { id })).toBe("old words");
  expect((await t.query(d.getPublished, { id }))?.content).toBe("old words");
  await asha.mutation(d.update, { id, content: "new words" });
  expect(await asha.query(d.getContent, { id })).toBe("new words");
  expect((await t.run((ctx) => ctx.db.get(id)))?.content).toBeUndefined();
});

test("unsafe covers and oversized notes are refused", async () => {
  const { asha } = setup();
  const id = await asha.mutation(d.create, { title: "x".repeat(500) });
  expect((await asha.query(d.list, {}))[0].title).toHaveLength(200);
  await expect(asha.mutation(d.update, { id, coverImage: "javascript:alert(1)" })).rejects.toThrow("cover");
  await expect(asha.mutation(d.update, { id, content: "x".repeat(800_001) })).rejects.toThrow("too long");
  await asha.mutation(d.update, { id, coverImage: "pattern:sun", icon: "🌞" });
  await asha.mutation(d.update, { id, coverImage: null, icon: null });
  const [n] = await asha.query(d.list, {});
  expect([n.icon, n.coverImage]).toEqual([undefined, undefined]);
});
