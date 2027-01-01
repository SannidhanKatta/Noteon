import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { NotesProvider } from "@/lib/notes";

export const metadata: Metadata = { title: "Your notes", robots: { index: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NotesProvider><AppShell>{children}</AppShell></NotesProvider>;
}
