"use client";
import { useClerk, useUser } from "@clerk/react";
import { ChevronRight, FilePlus2, FileText, LogOut, Menu, MoreHorizontal, PanelLeftClose, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { forget, read } from "@/lib/guest";
import { useNotes, useSignIn } from "@/lib/notes";
import { attempt, toast } from "@/lib/toast";
import { childrenOf, idsInside, nameOf, pathTo } from "@/lib/tree";
import { Finder } from "./search";
import { Dialog, Mark, Popover, ThemeToggle, Toaster } from "./ui";

type Shell = { openNav: () => void; navOpen: boolean; newNote: (parent?: string) => void; trash: (id: string) => void; moveNote: (id: string) => void };
const Ctx = createContext<Shell | null>(null);
export const useShell = () => useContext(Ctx)!;

export function AppShell({ children }: { children: ReactNode }) {
  const store = useNotes();
  const router = useRouter();
  const here = useParams<{ documentId?: string }>().documentId;
  const [nav, setNav] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [dialog, setDialog] = useState<"search" | "trash" | null>(null);
  const [moving, setMoving] = useState<string | null>(null);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (e.key.toLowerCase() === "k") { e.preventDefault(); setDialog((d) => (d === "search" ? null : "search")); }
      if (e.key === "\\") { e.preventDefault(); setNav((n) => !n); }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);

  const [opening, startOpening] = useTransition();
  const creating = useRef(false);
  const go = (id: string) => { setDrawer(false); startOpening(() => router.push(`/documents/${id}`)); };
  // On a slow connection the button would keep the focus, and every space typed would make another note.
  const newNote = async (parentDocument?: string) => {
    if (creating.current || opening) return;
    creating.current = true;
    (document.activeElement as HTMLElement | null)?.blur();
    const id = await attempt(() => store.create({ parentDocument }));
    creating.current = false;
    if (id) go(id);
  };
  const trash = async (id: string) => {
    const notes = store.notes ?? [];
    const gone = idsInside(notes, id);
    const up = notes.find((n) => n._id === id)?.parentDocument;
    const done = await attempt(async () => { await store.archive(id); return true; });
    if (!done) return;
    if (here && gone.includes(here)) router.push(up ? `/documents/${up}` : "/documents");
    toast(gone.length > 1 ? `Moved ${gone.length} notes to the trash` : "Moved to the trash", { label: "Undo", run: () => void attempt(() => store.restore(id)) });
  };
  const shell: Shell = { openNav: () => (window.innerWidth < 768 ? setDrawer(true) : setNav(true)), navOpen: nav, newNote, trash, moveNote: setMoving };
  const notes = store.notes ?? [];
  const aside = <Sidebar here={here} onSearch={() => { setDrawer(false); setDialog("search"); }} onTrash={() => { setDrawer(false); setDialog("trash"); }} onHide={() => { setDrawer(false); if (window.innerWidth >= 768) setNav(false); }} onGo={() => setDrawer(false)} />;

  return (
    <Ctx value={shell}>
      <div className="flex h-dvh overflow-hidden">
        {nav && <aside aria-label="Your notes" className="hidden w-68 shrink-0 flex-col border-r border-line bg-wash md:flex">{aside}</aside>}
        {drawer && (
          <div className="fixed inset-0 z-40 md:hidden" onKeyDown={(e) => e.key === "Escape" && setDrawer(false)}>
            <button type="button" aria-label="Close the list of notes" onClick={() => setDrawer(false)} className="absolute inset-0 bg-black/50" />
            <aside aria-label="Your notes" className="absolute inset-y-0 left-0 flex w-[min(19rem,86vw)] flex-col bg-wash shadow-2xl">{aside}</aside>
          </div>
        )}
        <main aria-busy={opening} className="min-w-0 flex-1 overflow-y-auto">{children}</main>
        {opening && <p role="status" className="late fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-paper">Opening…</p>}
      </div>
      <Dialog bare title="Find a note" open={dialog === "search"} onClose={() => setDialog(null)}><Finder notes={notes} placeholder="Find a note" onPick={(id) => { setDialog(null); if (id) go(id); }} /></Dialog>
      <Dialog bare title="Move this note" open={!!moving} onClose={() => setMoving(null)}>
        {moving && <Finder notes={notes.filter((n) => !idsInside(notes, moving).includes(n._id))} placeholder="Move it inside…" first="The top level" onPick={(to) => { const id = moving; setMoving(null); void attempt(async () => { await store.move(id, to); toast(to ? `Moved into ${nameOf(notes.find((n) => n._id === to)!)}` : "Moved to the top level"); }); }} />}
      </Dialog>
      <Dialog title="Trash" open={dialog === "trash"} onClose={() => setDialog(null)}><Trash /></Dialog>
      <Toaster />
    </Ctx>
  );
}

function Sidebar({ here, onSearch, onTrash, onHide, onGo }: { here?: string; onSearch: () => void; onTrash: () => void; onHide: () => void; onGo: () => void }) {
  const store = useNotes();
  const { newNote } = useShell();
  const signIn = useSignIn();
  const notes = store.notes;
  return (
    <>
      <div className="flex h-14 items-center justify-between pr-2 pl-4">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-semibold"><Mark className="size-6" /> Noteon</Link>
        <div className="flex"><ThemeToggle /><button type="button" onClick={onHide} aria-label="Hide the list of notes" className="icon-btn"><PanelLeftClose size={18} /></button></div>
      </div>
      <div className="px-2 pb-3">
        <button type="button" onClick={onSearch} className="row menu-item"><Search size={18} className="text-muted" /> Search <kbd className="ml-auto font-sans text-sm text-muted max-md:hidden">Ctrl K</kbd></button>
        <button type="button" onClick={() => newNote()} className="row menu-item"><FilePlus2 size={18} className="text-muted" /> New note</button>
      </div>
      <nav aria-label="Notes" className="flex-1 overflow-y-auto border-t border-line px-2 py-3">
        {!notes ? <p role="status" className="px-3 text-muted">Loading…</p> : <Branch here={here} path={pathTo(notes, here).map((n) => n._id)} depth={0} onGo={onGo} />}
        {notes && !childrenOf(notes).length && <p className="px-3 text-muted">No notes yet.</p>}
      </nav>
      <div className="border-t border-line p-2">
        <button type="button" onClick={onTrash} className="row menu-item"><Trash2 size={18} className="text-muted" /> Trash</button>
        {store.mode === "guest" ? (
          <div className="mt-2 rounded-xl bg-paper p-3"><p className="text-sm text-muted">These notes live in this browser.</p><button type="button" onClick={signIn} className="btn btn-mark mt-2.5 w-full">Sign in to keep them</button></div>
        ) : <Account />}
      </div>
    </>
  );
}

function Account() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const store = useNotes();
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(() => read().touched === true && read().notes.some((n) => !n.isArchived));
  const bring = async () => {
    setBusy(true);
    const old = read().notes.filter((n) => !n.isArchived);
    const ids = new Map<string, string>();
    const done = await attempt(async () => {
      // Parents first, so every page has somewhere to go.
      for (const n of [...old].sort((a, b) => pathTo(old, a._id).length - pathTo(old, b._id).length)) ids.set(n._id, await store.create({ title: n.title, content: n.content || undefined, icon: n.icon, coverImage: n.coverImage, parentDocument: n.parentDocument ? ids.get(n.parentDocument) : undefined }));
      return true;
    });
    setBusy(false);
    if (!done) return;
    forget();
    setWaiting(false);
    toast("Your notes are in your account now");
  };
  return (
    <>
      {waiting && <div className="mt-2 rounded-xl bg-paper p-3"><p className="text-sm text-muted">You wrote notes here before signing in.</p><button type="button" disabled={busy} onClick={bring} className="btn btn-mark mt-2.5 w-full">{busy ? "Bringing them in…" : "Add them to my account"}</button></div>}
      <div className="flex items-center gap-2 py-1 pl-2.5"><span className="min-w-0 flex-1 truncate">{user?.firstName ?? user?.primaryEmailAddress?.emailAddress ?? "Signed in"}</span><button type="button" onClick={() => void signOut()} aria-label="Sign out" className="icon-btn"><LogOut size={18} /></button></div>
    </>
  );
}

function Branch({ parent, here, path, depth, onGo }: { parent?: string; here?: string; path: string[]; depth: number; onGo: () => void }) {
  const store = useNotes();
  const { newNote, trash, moveNote } = useShell();
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [over, setOver] = useState<string | null>(null);
  const notes = store.notes ?? [];
  const drop = (e: React.DragEvent, to: string) => {
    e.preventDefault(); e.stopPropagation(); setOver(null);
    const id = e.dataTransfer.getData("text/noteon");
    if (id && id !== to) void attempt(() => store.move(id, to));
  };
  return (
    <ul className={depth ? "ml-3.5 border-l border-line pl-1" : ""}>
      {childrenOf(notes, parent).map((n) => {
        const kids = childrenOf(notes, n._id).length > 0;
        const open = flipped[n._id] ?? path.slice(0, -1).includes(n._id);
        const active = n._id === here;
        return (
          <li key={n._id}>
            <div draggable onDragStart={(e) => { e.stopPropagation(); e.dataTransfer.setData("text/noteon", n._id); e.dataTransfer.effectAllowed = "move"; }} onDragOver={(e) => { e.preventDefault(); setOver(n._id); }} onDragLeave={() => setOver(null)} onDrop={(e) => drop(e, n._id)}
              className={`group row flex items-center rounded-lg ${active ? "bg-mark! text-[#17181a]" : ""} ${over === n._id ? "ring-2 ring-ink" : ""}`}>
              <button type="button" disabled={!kids} onClick={() => setFlipped({ ...flipped, [n._id]: !open })} aria-expanded={kids ? open : undefined} aria-label={`Pages inside ${nameOf(n)}`} className={`grid h-9 w-6 shrink-0 place-items-center rounded ${kids ? "" : "invisible"}`}><ChevronRight size={16} className={`transition-transform ${open ? "rotate-90" : ""}`} /></button>
              <Link href={`/documents/${n._id}`} onClick={onGo} aria-current={active ? "page" : undefined} className="flex min-w-0 flex-1 items-center gap-2 py-1.5"><span aria-hidden className="grid w-5 shrink-0 place-items-center">{n.icon ?? <FileText size={16} />}</span><span className="truncate">{nameOf(n)}</span></Link>
              <span className={`flex shrink-0 ${active ? "[&_.icon-btn]:text-[#17181a]" : "md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100 md:has-[[aria-expanded=true]]:opacity-100"}`}>
                <button type="button" onClick={() => { setFlipped({ ...flipped, [n._id]: true }); newNote(n._id); }} aria-label={`Add a page inside ${nameOf(n)}`} className="icon-btn size-8!"><Plus size={16} /></button>
                <Popover label={`More for ${nameOf(n)}`} button={<MoreHorizontal size={16} />} className="icon-btn size-8!">{(close) => (
                  <><button type="button" className="menu-item" onClick={() => { close(); moveNote(n._id); }}><RotateCcw size={16} className="rotate-90" /> Move to…</button><button type="button" className="menu-item text-danger" onClick={() => { close(); trash(n._id); }}><Trash2 size={16} /> Move to trash</button></>
                )}</Popover>
              </span>
            </div>
            {open && kids && <Branch parent={n._id} here={here} path={path} depth={depth + 1} onGo={onGo} />}
          </li>
        );
      })}
    </ul>
  );
}

function Trash() {
  const store = useNotes();
  const [sure, setSure] = useState<string | null>(null);
  const notes = store.notes ?? [];
  const gone = notes.filter((n) => n.isArchived);
  const tops = gone.filter((n) => !gone.some((p) => p._id === n.parentDocument));
  if (!tops.length) return <p className="py-6 text-center text-muted">Nothing here.</p>;
  return (
    <ul className="grid gap-1">
      {tops.map((n) => {
        const more = idsInside(notes, n._id).length - 1;
        return (
          <li key={n._id} className="flex flex-wrap items-center gap-2 border-b border-line py-2 last:border-0">
            <span className="min-w-0 flex-1 truncate">{n.icon} {nameOf(n)}{more > 0 && <span className="text-muted"> and {more} inside</span>}</span>
            {sure === n._id ? (
              <><button type="button" className="btn btn-soft" onClick={() => setSure(null)}>Keep</button><button type="button" autoFocus className="btn bg-danger text-paper" onClick={() => { setSure(null); void attempt(() => store.remove(n._id)); }}>Delete forever</button></>
            ) : (
              <><button type="button" className="btn btn-soft" onClick={() => void attempt(() => store.restore(n._id))}>Restore</button><button type="button" aria-label={`Delete ${nameOf(n)} forever`} className="icon-btn" onClick={() => setSure(n._id)}><Trash2 size={18} /></button></>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function NavButton() {
  const { openNav, navOpen } = useShell();
  return <button type="button" onClick={openNav} aria-label="Show the list of notes" className={`icon-btn ${navOpen ? "md:hidden" : ""}`}><Menu size={20} /></button>;
}
