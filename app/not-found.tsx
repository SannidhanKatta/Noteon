import Link from "next/link";
export default function NotFound() {
  return <main className="grid min-h-dvh place-content-center gap-5 p-6 text-center"><h1 className="font-display text-5xl font-bold tracking-tight">Nothing on this page</h1><p className="text-lg text-muted">The link may be old, or the note is no longer shared.</p><Link href="/" className="btn btn-solid justify-self-center">Go to Noteon</Link></main>;
}
