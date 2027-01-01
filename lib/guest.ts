import { starterNotes } from "./starter";
import { idsInside } from "./tree";
import type { Change, New, Note, Version } from "./types";

type Saved = { notes: (Note & { content: string })[]; versions: Record<string, Version[]>; touched?: boolean };
const KEY = "noteon.guest";
const VERSION_EVERY = 10 * 60_000;

let state: Saved | null = null;
const listeners = new Set<() => void>();
const fresh = (): Saved => ({ notes: starterNotes(), versions: {} });

export function read(): Saved {
  if (state) return state;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    state = Array.isArray(saved?.notes) ? { ...saved, versions: saved.versions ?? {} } : fresh();
  } catch {
    state = fresh();
  }
  return state;
}

export function subscribe(listener: () => void) {
  const other = (e: StorageEvent) => { if (e.key === KEY) { state = null; listener(); } };
  listeners.add(listener);
  window.addEventListener("storage", other);
  return () => { listeners.delete(listener); window.removeEventListener("storage", other); };
}

function save(next: Saved) {
  const before = state;
  state = { ...next, touched: true };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    state = before;
    throw new Error("This browser is out of space for notes. Sign in to keep writing.");
  } finally {
    listeners.forEach((l) => l());
  }
}

export function forget() {
  localStorage.removeItem(KEY);
  state = null;
  listeners.forEach((l) => l());
}

const edit = (ids: string[], change: Partial<Saved["notes"][number]>, from = read()) => ({ ...from, notes: from.notes.map((n) => (ids.includes(n._id) ? { ...n, ...change } : n)) });
const find = (id: string) => {
  const n = read().notes.find((x) => x._id === id);
  if (!n) throw new Error("That note does not exist.");
  return n;
};
function withVersion(id: string, always: boolean, from = read()): Saved {
  const n = from.notes.find((x) => x._id === id)!;
  const old = from.versions[id] ?? [];
  if (!n.content || (!always && Date.now() - (old[0]?.savedAt ?? 0) < VERSION_EVERY)) return from;
  return { ...from, versions: { ...from.versions, [id]: [{ _id: crypto.randomUUID(), title: n.title, content: n.content, savedAt: Date.now() }, ...old].slice(0, 10) } };
}

export const guest = {
  async create({ title = "", ...rest }: New = {}) {
    const _id = `guest-${crypto.randomUUID()}`;
    const s = read();
    save({ ...s, notes: [...s.notes, { _id, _creationTime: Date.now(), title, content: "", isArchived: false, isPublished: false, ...rest }] });
    return _id;
  },
  async update(id: string, { icon, coverImage, content, ...rest }: Change) {
    const n = find(id);
    const s = content !== undefined && content !== n.content ? withVersion(id, false) : read();
    save(edit([id], { ...rest, ...(content !== undefined && { content }), ...(icon !== undefined && { icon: icon ?? undefined }), ...(coverImage !== undefined && { coverImage: coverImage ?? undefined }) }, s));
  },
  async move(id: string, parent: string | null) {
    if (parent && idsInside(read().notes, id).includes(parent)) throw new Error("A note cannot go inside itself.");
    save(edit([id], { parentDocument: parent ?? undefined }));
  },
  async archive(id: string) { save(edit(idsInside(read().notes, id), { isArchived: true })); },
  async restore(id: string) {
    const up = find(id).parentDocument;
    const s = up && read().notes.find((n) => n._id === up && !n.isArchived) ? read() : edit([id], { parentDocument: undefined });
    save(edit(idsInside(s.notes, id), { isArchived: false }, s));
  },
  async remove(id: string) {
    const gone = idsInside(read().notes, id);
    const s = read();
    save({ notes: s.notes.filter((n) => !gone.includes(n._id)), versions: Object.fromEntries(Object.entries(s.versions).filter(([k]) => !gone.includes(k))) });
  },
  async saveVersion(id: string) { save(withVersion(id, true)); },
  async restoreVersion(id: string, version: string) {
    const old = read().versions[id]?.find((v) => v._id === version);
    if (!old) throw new Error("That version does not exist.");
    save(edit([id], { content: old.content }, withVersion(id, true)));
  },
};
