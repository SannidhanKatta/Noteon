"use client";
import { ClerkProvider, useAuth, useClerk } from "@clerk/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexProvider, ConvexReactClient, useConvexAuth, useMutation, useQuery } from "convex/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { guest, read, subscribe } from "./guest";
import { iconOf } from "./icons";
import type { Store, Version } from "./types";

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
const Notes = createContext<Store | null>(null);
export const useNotes = () => useContext(Notes)!;
const doc = (id: string) => id as Id<"documents">;
const SIGN_IN = "noteon.signin";

function GuestNotes({ children }: { children: ReactNode }) {
  const saved = useSyncExternalStore(subscribe, read, () => null);
  const store = useMemo<Store>(() => ({ mode: "guest", notes: saved?.notes, ...guest }), [saved]);
  return <Notes value={store}>{children}</Notes>;
}

function AccountNotes({ children }: { children: ReactNode }) {
  const saved = useQuery(api.documents.list);
  const notes = useMemo(() => saved?.map((n) => ({ ...n, icon: iconOf(n.icon) })), [saved]);
  const create = useMutation(api.documents.create);
  const update = useMutation(api.documents.update);
  const move = useMutation(api.documents.move);
  const archive = useMutation(api.documents.archive);
  const restore = useMutation(api.documents.restore);
  const remove = useMutation(api.documents.remove);
  const saveVersion = useMutation(api.documents.saveVersion);
  const restoreVersion = useMutation(api.documents.restoreVersion);
  const uploadUrl = useMutation(api.documents.coverUploadUrl);
  const setCoverFile = useMutation(api.documents.setCoverFile);
  const store = useMemo<Store>(() => ({
    mode: "account",
    notes,
    create: (n = {}) => create({ ...n, title: n.title ?? "", parentDocument: n.parentDocument ? doc(n.parentDocument) : undefined }),
    update: (id, change) => update({ id: doc(id), ...change }),
    move: (id, parent) => move({ id: doc(id), parentDocument: parent ? doc(parent) : null }),
    archive: (id) => archive({ id: doc(id) }),
    restore: (id) => restore({ id: doc(id) }),
    remove: (id) => remove({ id: doc(id) }),
    saveVersion: (id) => saveVersion({ id: doc(id) }),
    restoreVersion: (id, version) => restoreVersion({ id: doc(id), version: version as Id<"versions"> }),
    uploadCover: async (id, file) => {
      const sent = await fetch(await uploadUrl({}), { method: "POST", headers: { "Content-Type": file.type }, body: file });
      if (!sent.ok) return false;
      const { storageId } = (await sent.json()) as { storageId: Id<"_storage"> };
      return (await setCoverFile({ id: doc(id), file: storageId })).ok;
    },
  }), [notes, create, update, move, archive, restore, remove, saveVersion, restoreVersion, uploadUrl, setCoverFile]);
  return <Notes value={store}>{children}</Notes>;
}

const SignIn = createContext<() => void>(() => {});
export const useSignIn = () => useContext(SignIn);

function Choose({ asked, children }: { asked: number; children: ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const clerk = useClerk();
  const { isLoaded, isSignedIn } = useAuth();
  const [wasSignedIn] = useState(() => localStorage.getItem(SIGN_IN) === "yes");
  useEffect(() => { if (!isLoading) localStorage.setItem(SIGN_IN, isAuthenticated ? "yes" : "started"); }, [isLoading, isAuthenticated]);
  useEffect(() => { if (asked && isLoaded && !isSignedIn) clerk.openSignIn(); }, [asked, isLoaded, isSignedIn, clerk]);
  if (isAuthenticated) return <AccountNotes key="account">{children}</AccountNotes>;
  // People who were signed in last time should not see guest notes flash by.
  if (isLoading && wasSignedIn) return <p role="status" className="grid h-dvh place-items-center text-muted">Opening your notes…</p>;
  return <GuestNotes key="guest">{children}</GuestNotes>;
}

const never = () => () => {};
/** Guests never load the sign-in service. It arrives when someone asks to sign in, or has done so before. */
export function NotesProvider({ children }: { children: ReactNode }) {
  const [asked, setAsked] = useState(0);
  const before = useSyncExternalStore(never, () => localStorage.getItem(SIGN_IN) !== null, () => false);
  const signIn = useCallback(() => { localStorage.setItem(SIGN_IN, "started"); setAsked((n) => n + 1); }, []);
  return (
    <SignIn value={signIn}>
      {before || asked ? (
        <ClerkProvider publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!} afterSignOutUrl="/">
          <ConvexProviderWithClerk client={convex} useAuth={useAuth}><Choose asked={asked}>{children}</Choose></ConvexProviderWithClerk>
        </ClerkProvider>
      ) : <ConvexProvider client={convex}><GuestNotes>{children}</GuestNotes></ConvexProvider>}
    </SignIn>
  );
}

/** A note's text: undefined while loading, null if it is not there. */
export function useContent(id: string) {
  const { mode } = useNotes();
  const saved = useSyncExternalStore(subscribe, () => read().notes.find((n) => n._id === id)?.content ?? null, () => null);
  const remote = useQuery(api.documents.getContent, mode === "account" ? { id } : "skip");
  return mode === "account" ? remote : saved;
}

const none: Version[] = [];
export function useVersions(id: string) {
  const { mode } = useNotes();
  const saved = useSyncExternalStore(subscribe, () => read().versions[id] ?? none, () => none);
  const remote = useQuery(api.documents.versions, mode === "account" ? { id: doc(id) } : "skip");
  return mode === "account" ? remote : saved;
}
