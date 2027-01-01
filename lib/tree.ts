import type { Note } from "./types";

export const nameOf = (n: { title: string }) => n.title.trim() || "Untitled";
export const childrenOf = (notes: Note[], parent?: string) => notes.filter((n) => !n.isArchived && n.parentDocument === parent).sort((a, b) => a._creationTime - b._creationTime);

/** The notes this one sits in, outermost first. */
export function pathTo(notes: Note[], id?: string) {
  const path: Note[] = [];
  let at = notes.find((n) => n._id === id);
  while (at && !path.includes(at)) {
    path.unshift(at);
    const up = at.parentDocument;
    at = notes.find((n) => n._id === up);
  }
  return path;
}

export function idsInside(notes: Note[], id: string) {
  const ids = [id];
  for (let i = 0; i < ids.length; i++) for (const n of notes) if (n.parentDocument === ids[i] && !ids.includes(n._id)) ids.push(n._id);
  return ids;
}
