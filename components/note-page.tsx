"use client";
import type { BlockNoteEditor } from "@blocknote/core";
import { Check, ChevronRight, Copy, CornerUpRight, FileText, Globe, History, ImageIcon, MoreHorizontal, Plus, SmilePlus, Trash2, Upload } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { coverStyle, patterns } from "@/lib/covers";
import { useContent, useNotes, useSignIn, useVersions } from "@/lib/notes";
import { attempt, toast } from "@/lib/toast";
import { childrenOf, nameOf, pathTo } from "@/lib/tree";
import type { Change, Note } from "@/lib/types";
import { Ask } from "./ask";
import { NavButton, useShell } from "./shell";
import { Dialog, Popover } from "./ui";

const Editor = dynamic(() => import("./editor"), { ssr: false, loading: () => <Lines /> });
const Lines = () => <div role="status" aria-label="Opening the note" className="grid gap-4 px-5 pt-2 md:px-13.5">{[80, 62, 71].map((w) => <div key={w} className="h-4 rounded bg-wash" style={{ width: `${w}%` }} />)}</div>;
const emoji = "📝 📌 ⭐ 🔥 💡 ✅ 📚 📖 🎓 💼 📈 💰 🧾 🧠 🔬 💻 🛠️ 🎨 🎬 🎧 📷 🎮 ⚽ 🏏 🏃 🧘 🍳 🍜 ☕ 🥭 🏠 🌱 🌻 🌙 ☀️ 🌧️ 🌊 ⛰️ 🛕 ✈️ 🚂 🛵 🎒 🗺️ 📍 📅 ⏰ 🎁 🎉 ❤️ 👋 🙏 👨‍👩‍👧 🐶 🐱 🦊 🐘 🦚 🚀 🔒".split(" ");

export function NotePage({ id, ai }: { id: string; ai: boolean }) {
  const { notes } = useNotes();
  const content = useContent(id);
  const note = notes?.find((n) => n._id === id);
  if (notes && (!note || content === null)) {
    return <div className="grid h-full place-content-center gap-5 p-6 text-center"><h1 className="font-display text-4xl font-semibold">That note is not here</h1><p className="text-muted">It may be deleted, or it belongs to another account.</p><Link href="/documents" className="btn btn-solid justify-self-center">See your notes</Link></div>;
  }
  if (!note || content === undefined || content === null) return <div className="mx-auto max-w-3xl pt-44"><Lines /></div>;
  return <OpenNote key={id} note={note} notes={notes!} content={content} ai={ai} />;
}

/** Waits for a pause in typing, then saves. Leaving the page saves at once. */
function useSaver(id: string) {
  const { update } = useNotes();
  const [state, setState] = useState<"saved" | "saving" | "failed">("saved");
  const waiting = useRef<Change>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const go = useRef(async () => {});
  useEffect(() => {
    go.current = async () => {
      clearTimeout(timer.current);
      const change = waiting.current;
      if (!Object.keys(change).length) return;
      waiting.current = {};
      const ok = await attempt(async () => { await update(id, change); return true; });
      if (!ok) waiting.current = { ...change, ...waiting.current };
      setState(ok ? (Object.keys(waiting.current).length ? "saving" : "saved") : "failed");
    };
  }, [id, update]);
  useEffect(() => {
    const now = () => void go.current();
    const warn = (e: BeforeUnloadEvent) => { if (Object.keys(waiting.current).length) { now(); e.preventDefault(); } };
    window.addEventListener("pagehide", now);
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("pagehide", now); window.removeEventListener("beforeunload", warn); now(); };
  }, []);
  const save = useCallback((change: Change) => {
    waiting.current = { ...waiting.current, ...change };
    setState("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void go.current(), 600);
  }, []);
  const flush = useCallback(() => go.current(), []);
  return { state, save, flush };
}

function OpenNote({ note, notes, content, ai }: { note: Note; notes: Note[]; content: string; ai: boolean }) {
  const store = useNotes();
  const { newNote, trash, moveNote } = useShell();
  const { state, save, flush } = useSaver(note._id);
  const [title, setTitle] = useState(note.title);
  const [typing, setTyping] = useState(false);
  const [editor, setEditor] = useState<BlockNoteEditor | null>(null);
  const [history, setHistory] = useState(false);
  const shown = typing ? title : note.title;
  const path = pathTo(notes, note._id);
  const inside = childrenOf(notes, note._id);
  const change = (c: Change) => void attempt(() => store.update(note._id, c));

  useEffect(() => { document.title = `${nameOf({ title: shown })} · Noteon`; }, [shown]);

  const copy = async () => {
    if (!editor) return;
    await navigator.clipboard.writeText(`# ${nameOf(note)}\n\n${editor.blocksToMarkdownLossy()}`);
    toast("Copied as Markdown");
  };
  const putCover = async (file?: File) => {
    if (!file || !store.uploadCover) return;
    if (file.size > 5_000_000 || !/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) return toast("Use a PNG, JPG, WebP or GIF under 5 MB.");
    toast("Uploading your cover…");
    const ok = await attempt(() => store.uploadCover!(note._id, file));
    toast(ok ? "Cover added" : "That picture could not be used.");
  };
  const covers = (close: () => void) => (
    <div className="p-1.5">
      <div className="grid grid-cols-3 gap-2">{Object.keys(patterns).map((p) => <button key={p} type="button" aria-label={`${p} cover`} onClick={() => { close(); change({ coverImage: `pattern:${p}` }); }} className="h-14 rounded-lg border border-line" style={coverStyle(`pattern:${p}`)} />)}</div>
      {store.uploadCover && <label className="menu-item mt-2 cursor-pointer focus-within:bg-wash"><Upload size={16} /> Upload a picture<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="sr-only" onChange={(e) => { close(); void putCover(e.target.files?.[0]); }} /></label>}
      {note.coverImage && <button type="button" className="menu-item mt-1" onClick={() => { close(); change({ coverImage: null }); }}>Remove the cover</button>}
    </div>
  );
  const icons = (close: () => void) => (
    <div className="p-1"><div className="grid grid-cols-8 gap-0.5">{emoji.map((e) => <button key={e} type="button" onClick={() => { close(); change({ icon: e }); }} className="grid aspect-square place-items-center rounded-md text-xl hover:bg-wash">{e}</button>)}</div>{note.icon && <button type="button" className="menu-item mt-1" onClick={() => { close(); change({ icon: null }); }}>Remove the icon</button>}</div>
  );

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-1 bg-paper/95 px-3 md:px-4">
        <NavButton />
        <nav aria-label="Where this note is" className="min-w-0 flex-1 overflow-hidden"><ol className="flex items-center gap-0.5 text-muted">{path.map((n, i) => { const last = i === path.length - 1; return <Fragment key={n._id}>{i > 0 && <li aria-hidden className={last ? "" : "max-sm:hidden"}><ChevronRight size={14} /></li>}<li className={`min-w-0 ${last ? "" : "shrink max-sm:hidden"}`}>{last ? <span aria-current="page" className="block truncate px-1.5 text-ink">{nameOf({ title: shown })}</span> : <Link href={`/documents/${n._id}`} className="block max-w-40 truncate rounded px-1.5 hover:bg-wash hover:text-ink">{nameOf(n)}</Link>}</li></Fragment>; })}</ol></nav>
        <span role="status" className={`px-2 text-sm ${state === "failed" ? "text-danger" : "text-muted"}`}>{state === "saving" ? "Saving…" : state === "failed" ? "Not saved" : "Saved"}</span>
        <Share note={note} flush={flush} />
        <Popover label="More" button={<MoreHorizontal size={20} />}>{(close) => (
          <>
            <button type="button" className="menu-item" onClick={() => { close(); void flush(); setHistory(true); }}><History size={16} /> Older versions</button>
            <button type="button" className="menu-item" onClick={() => { close(); void copy(); }}><Copy size={16} /> Copy as Markdown</button>
            <button type="button" className="menu-item" onClick={() => { close(); moveNote(note._id); }}><CornerUpRight size={16} /> Move to…</button>
            <button type="button" className="menu-item text-danger" onClick={() => { close(); trash(note._id); }}><Trash2 size={16} /> Move to trash</button>
          </>
        )}</Popover>
      </header>
      {note.isArchived && <div className="flex flex-wrap items-center justify-center gap-4 bg-mark p-2 text-[#17181a]">This note is in the trash. <button type="button" onClick={() => void attempt(() => store.restore(note._id))} className="font-semibold underline underline-offset-4">Restore it</button></div>}
      <article className="page-in pb-40">
        {note.coverImage && <div className="h-36 md:h-52" style={coverStyle(note.coverImage)} />}
        <div className="mx-auto max-w-3xl">
          <div className={`px-5 md:px-13.5 ${note.coverImage ? (note.icon ? "-mt-9" : "pt-6") : "pt-10 md:pt-16"}`}>
            {note.icon && <Popover label="Change the icon" button={<span className="text-6xl leading-tight">{note.icon}</span>} className="-ml-1 rounded-xl px-1 hover:bg-wash" width={320}>{icons}</Popover>}
            <div className="flex gap-1 py-1 text-muted">
              {!note.icon && <Popover label="Add an icon" button={<><SmilePlus size={16} /> Icon</>} className="btn -ml-2 px-2! font-normal! hover:bg-wash" width={320}>{icons}</Popover>}
              <Popover label={note.coverImage ? "Change the cover" : "Add a cover"} button={<><ImageIcon size={16} /> Cover</>} className="btn px-2! font-normal! hover:bg-wash first:-ml-2" width={272}>{covers}</Popover>
            </div>
            <textarea value={shown} rows={1} maxLength={200} placeholder="Untitled" aria-label="Title" autoFocus={!note.title && !content} onFocus={() => { setTitle(note.title); setTyping(true); }} onBlur={() => void flush().then(() => setTyping(false))}
              onChange={(e) => { const t = e.target.value.replace(/\n/g, " "); setTitle(t); save({ title: t }); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); editor?.focus(); } }}
              className="field-sizing-content block w-full resize-none bg-transparent pb-3 font-display text-4xl leading-tight font-bold tracking-tight outline-none placeholder:text-muted/60 md:text-5xl" />
          </div>
          <Editor content={content} onChange={(c) => save({ content: c })} onReady={setEditor} editable={!note.isArchived} />
          <section aria-label="Pages inside" className="mt-10 px-5 md:px-13.5">
            <ul className="grid gap-2 sm:grid-cols-2">
              {inside.map((n) => <li key={n._id}><Link href={`/documents/${n._id}`} className="btn-soft flex h-16 items-center gap-3 rounded-xl px-4"><span aria-hidden className="grid w-7 shrink-0 place-items-center text-2xl">{n.icon ?? <FileText size={20} />}</span><span className="truncate font-medium">{nameOf(n)}</span><ChevronRight size={18} className="ml-auto shrink-0 text-muted" /></Link></li>)}
              {!note.isArchived && <li><button type="button" onClick={() => newNote(note._id)} className="flex h-16 w-full items-center gap-3 rounded-xl border border-dashed border-line px-4 text-muted hover:border-ink hover:text-ink"><span className="grid w-7 place-items-center"><Plus size={20} /></span> Add a page inside</button></li>}
            </ul>
          </section>
        </div>
      </article>
      {ai && !note.isArchived && <Ask title={nameOf(note)} editor={editor} />}
      <Dialog title="Older versions" open={history} onClose={() => setHistory(false)}>{history && <Versions id={note._id} onDone={() => setHistory(false)} />}</Dialog>
    </>
  );
}

function Share({ note, flush }: { note: Note; flush: () => Promise<void> }) {
  const store = useNotes();
  const signIn = useSignIn();
  const [copied, setCopied] = useState(false);
  const link = typeof window === "undefined" ? "" : `${location.origin}/preview/${note._id}`;
  const publish = (isPublished: boolean) => void attempt(async () => { await flush(); await store.update(note._id, { isPublished }); });
  return (
    <Popover label={note.isPublished ? "Shared with a link" : "Share"} button={note.isPublished ? <><Globe size={16} /> Shared</> : "Share"} className="btn btn-soft" width={304}>{(close) => (
      <div className="p-3">
        {store.mode === "guest" ? (
          <><p className="font-semibold">Share this with a link</p><p className="mt-1 mb-3 text-muted">Sign in first. Your notes come with you.</p><button type="button" className="btn btn-mark w-full" onClick={() => { close(); signIn(); }}>Sign in</button></>
        ) : note.isPublished ? (
          <><p className="font-semibold">Anyone with the link can read this</p><p className="mt-1 mb-3 text-muted">They see your changes as you make them.</p>
            <div className="flex gap-2"><button type="button" className="btn btn-mark flex-1" onClick={() => void navigator.clipboard.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })}>{copied ? <><Check size={16} /> Copied</> : "Copy link"}</button><a href={link} target="_blank" rel="noopener" className="btn btn-soft">Open</a></div>
            <button type="button" className="menu-item mt-2" onClick={() => publish(false)}>Stop sharing</button></>
        ) : (
          <><p className="font-semibold">Only you can see this</p><p className="mt-1 mb-3 text-muted">Share it and anyone with the link can read it, without signing in.</p><button type="button" className="btn btn-mark w-full" onClick={() => publish(true)}>Share with a link</button></>
        )}
      </div>
    )}</Popover>
  );
}

const words = (content: string) => {
  const out: string[] = [];
  const walk = (x: unknown): void => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === "object") { const o = x as Record<string, unknown>; if (typeof o.text === "string") out.push(o.text); walk(o.content); walk(o.children); } else if (typeof x === "string") out.push(x); };
  try { walk(JSON.parse(content)); } catch { return content; }
  return out.join(" ");
};
function Versions({ id, onDone }: { id: string; onDone: () => void }) {
  const store = useNotes();
  const all = useVersions(id);
  const time = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3"><p className="text-muted">Noteon keeps one every ten minutes while you write.</p><button type="button" className="btn btn-soft" onClick={() => void attempt(async () => { await store.saveVersion(id); toast("Version kept"); })}>Keep one now</button></div>
      {all && !all.length && <p className="py-6 text-center text-muted">No older versions yet.</p>}
      <ul>{all?.map((v) => <li key={v._id} className="flex items-center gap-4 border-t border-line py-3"><div className="min-w-0 flex-1"><p className="font-medium">{time.format(v.savedAt)}</p><p className="truncate text-muted">{words(v.content) || "Empty"}</p></div><button type="button" className="btn btn-soft" onClick={() => void attempt(async () => { await store.restoreVersion(id, v._id); onDone(); toast("That version is back. The one it replaced is kept too."); })}>Bring back</button></li>)}</ul>
    </>
  );
}
