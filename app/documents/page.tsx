"use client";
import { FilePlus2, FileText } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { NavButton, useShell } from "@/components/shell";
import { coverStyle } from "@/lib/covers";
import { useNotes } from "@/lib/notes";
import { childrenOf, idsInside, nameOf } from "@/lib/tree";

const FIRST = "noteon.visited";

export default function Home() {
  const { notes, mode } = useNotes();
  const { newNote } = useShell();
  const router = useRouter();
  // A first visit opens the welcome note, so there is something to type in straight away.
  useEffect(() => {
    if (mode !== "guest" || !notes || localStorage.getItem(FIRST)) return;
    localStorage.setItem(FIRST, "1");
    if (notes.some((n) => n._id === "guest-1" && !n.isArchived)) router.replace("/documents/guest-1");
  }, [mode, notes, router]);
  const tops = childrenOf(notes ?? []);
  const live = notes?.filter((n) => !n.isArchived) ?? [];
  return (
    <div className="px-5 pb-20 md:px-10">
      <div className="flex h-14 items-center md:-ml-6"><NavButton /></div>
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-4 py-8"><h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">Your notes</h1><button type="button" onClick={() => newNote()} className="btn btn-mark"><FilePlus2 size={18} /> New note</button></div>
        {notes && !tops.length && <p className="text-lg text-muted">Nothing here yet. Your first note is one click away.</p>}
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tops.map((n) => { const more = idsInside(live, n._id).length - 1; return (
            <li key={n._id}><Link href={`/documents/${n._id}`} className="group block overflow-hidden rounded-2xl bg-wash">
              <div className="h-24 transition-transform duration-300 group-hover:scale-105" style={coverStyle(n.coverImage ?? "pattern:grid")} />
              <div className="relative bg-wash p-4"><span aria-hidden className="absolute -top-5 text-3xl">{n.icon ?? <span className="grid size-9 place-items-center rounded-lg bg-paper"><FileText size={20} /></span>}</span><h2 className="truncate pt-4 text-lg font-semibold">{nameOf(n)}</h2><p className="text-muted">{more ? `${more} ${more === 1 ? "page" : "pages"} inside` : "One page"}</p></div>
            </Link></li>
          ); })}
        </ul>
      </div>
    </div>
  );
}
