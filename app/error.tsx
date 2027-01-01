"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="grid min-h-dvh place-content-center gap-5 p-6 text-center"><h1 className="font-display text-5xl font-bold tracking-tight">That page tripped</h1><p className="text-lg text-muted">Your notes are safe. Try opening it again.</p><button type="button" onClick={reset} className="btn btn-solid justify-self-center">Try again</button></main>;
}
