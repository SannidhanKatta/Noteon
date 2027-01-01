export type Note = {
  _id: string;
  _creationTime: number;
  title: string;
  icon?: string;
  coverImage?: string;
  parentDocument?: string;
  isArchived: boolean;
  isPublished: boolean;
};
export type Change = { title?: string; content?: string; icon?: string | null; coverImage?: string | null; isPublished?: boolean };
export type Version = { _id: string; title: string; content: string; savedAt: number };
export type New = { title?: string; parentDocument?: string; content?: string; icon?: string; coverImage?: string };

/** One set of actions, two homes: this browser for guests, Convex for people with an account. */
export type Store = {
  mode: "guest" | "account";
  /** Undefined while loading. Newest first. */
  notes: Note[] | undefined;
  create: (note?: New) => Promise<string>;
  update: (id: string, change: Change) => Promise<unknown>;
  move: (id: string, parent: string | null) => Promise<unknown>;
  archive: (id: string) => Promise<unknown>;
  restore: (id: string) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
  saveVersion: (id: string) => Promise<unknown>;
  restoreVersion: (id: string, version: string) => Promise<unknown>;
  uploadCover?: (id: string, file: File) => Promise<boolean>;
};
