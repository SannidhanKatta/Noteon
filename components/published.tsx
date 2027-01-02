"use client";
import { ConvexProvider, ConvexReactClient, useQuery } from "convex/react";
import dynamic from "next/dynamic";
import { api } from "@/convex/_generated/api";
import { coverStyle } from "@/lib/covers";
import { iconOf } from "@/lib/icons";

const Editor = dynamic(() => import("./editor"), { ssr: false, loading: () => <p role="status" className="text-muted">Opening…</p> });
const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
type Shown = { title: string; icon?: string; coverImage?: string; content: string };

/** A shared note. It updates while its owner types. */
export function Published({ id, first }: { id: string; first: Shown }) {
  return <ConvexProvider client={convex}><Live id={id} first={first} /></ConvexProvider>;
}
function Live({ id, first }: { id: string; first: Shown }) {
  const live = useQuery(api.documents.getPublished, { id });
  if (live === null) return <main className="grid min-h-[60vh] place-content-center p-6 text-center"><h1 className="font-display text-4xl font-semibold">This note is no longer shared</h1></main>;
  const note = live ?? first;
  const icon = iconOf(note.icon);
  return (
    <main className="reading pb-28">
      {note.coverImage && <div className="h-40 md:h-64" style={coverStyle(note.coverImage)} />}
      <article className="mx-auto max-w-2xl px-5">
        {icon && <p aria-hidden className={`text-6xl leading-tight ${note.coverImage ? "-mt-9" : "pt-14"}`}>{icon}</p>}
        <h1 className={`pb-5 font-display text-4xl leading-tight font-bold tracking-tight text-balance md:text-5xl ${icon ? "pt-4" : "pt-14"}`}>{note.title.trim() || "Untitled"}</h1>
        <Editor content={note.content} editable={false} />
      </article>
    </main>
  );
}
