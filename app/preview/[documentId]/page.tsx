import { fetchQuery } from "convex/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Published } from "@/components/published";
import { Mark, ThemeToggle } from "@/components/ui";
import { api } from "@/convex/_generated/api";

const load = cache((id: string) => fetchQuery(api.documents.getPublished, { id }));
type Props = PageProps<"/preview/[documentId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const note = await load((await params).documentId);
  return { title: note ? note.title.trim() || "Untitled" : "Not shared", robots: { index: false } };
}
export default async function Page({ params }: Props) {
  const id = (await params).documentId;
  const note = await load(id);
  if (!note) notFound();
  return (
    <>
      <header className="flex h-14 items-center justify-between px-5"><Link href="/" className="flex items-center gap-2 font-display text-lg font-semibold"><Mark className="size-6" /> Noteon</Link><ThemeToggle /></header>
      <Published id={id} first={note} />
    </>
  );
}
