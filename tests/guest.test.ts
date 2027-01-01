import { beforeEach, expect, test, vi } from "vitest";

const box = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { if (v.length > 200_000) throw new Error("quota"); box.set(k, v); }, removeItem: (k: string) => void box.delete(k) });
const load = async () => { vi.resetModules(); return import("../lib/guest"); };
beforeEach(() => box.clear());

test("a first visit has starter notes, and nothing is saved until something changes", async () => {
  const { read } = await load();
  expect(read().notes.length).toBeGreaterThan(4);
  expect(box.size).toBe(0);
});

test("notes survive a reload; trash, restore and delete take what is inside", async () => {
  let g = await load();
  const a = await g.guest.create({ title: "A" });
  const b = await g.guest.create({ title: "B", parentDocument: a });
  const c = await g.guest.create({ title: "C", parentDocument: b });
  await expect(g.guest.move(a, c)).rejects.toThrow("inside itself");
  await g.guest.archive(a);
  g = await load();
  const at = (id: string) => g.read().notes.find((n) => n._id === id);
  expect([a, b, c].map((i) => at(i)?.isArchived)).toEqual([true, true, true]);
  await g.guest.restore(b);
  expect([at(a)?.isArchived, at(b)?.isArchived, at(b)?.parentDocument, at(c)?.isArchived]).toEqual([true, false, undefined, false]);
  await g.guest.remove(a);
  expect([at(a), !!at(b)]).toEqual([undefined, true]);
});

test("versions are kept, and a full browser loses nothing", async () => {
  const g = await load();
  const id = await g.guest.create({ title: "N", content: "one" });
  await g.guest.update(id, { content: "two" });
  await g.guest.update(id, { content: "three" });
  const [v] = g.read().versions[id];
  expect(v.content).toBe("one");
  await g.guest.restoreVersion(id, v._id);
  const at = () => g.read().notes.find((n) => n._id === id)?.content;
  expect(at()).toBe("one");
  await expect(g.guest.update(id, { content: "x".repeat(300_000) })).rejects.toThrow("out of space");
  expect(at()).toBe("one");
});

test("old and damaged notes still open", async () => {
  const { toBlocks } = await import("../lib/blocks");
  expect(toBlocks("")).toBeUndefined();
  expect(toBlocks("not json")).toEqual([{ type: "paragraph", content: "not json" }]);
  expect(toBlocks("[]")).toBeUndefined();
  const [img, odd] = toBlocks(JSON.stringify([{ type: "image", props: { url: "https://x.y/z.png", width: 300 } }, { type: "somethingGone", content: [{ type: "text", text: "kept", styles: {} }] }]))!;
  expect(img.props).toEqual({ url: "https://x.y/z.png", previewWidth: 300 });
  expect(odd).toMatchObject({ type: "paragraph", content: [{ text: "kept" }] });
});
