import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Mark, ThemeToggle } from "@/components/ui";
import { Zoom } from "@/components/zoom";

const points = [
  { title: "Write first, sign up later", text: "Your first note is open before you have told us your name. It stays in your browser until you choose an account, and then it comes with you." },
  { title: "Nothing is lost", text: "Noteon saves as you type and keeps older versions every ten minutes. Bring any of them back, and the one it replaces is kept too." },
  { title: "Share one page, not your life", text: "Turn a single note into a link anyone can read, no sign-in. They see your edits as you make them. Stop whenever you like." },
];

export default function Landing() {
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="flex h-20 items-center justify-between"><p className="flex items-center gap-2.5 font-display text-xl font-semibold"><Mark /> Noteon</p><ThemeToggle /></header>
      <main>
        <section className="grid items-center gap-12 pt-8 pb-24 lg:grid-cols-[1fr_1.1fr] lg:pt-16 lg:pb-36">
          <div>
            <h1 className="font-display text-[clamp(3.250rem,8vw,5.750rem)] leading-[0.95] font-bold tracking-[-0.035em]">Notes <span className="marker">inside</span> notes</h1>
            <p className="mt-7 max-w-md text-xl text-muted">A quiet place to write, where any page can hold more pages. Go as deep as the thought does.</p>
            <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3"><Link href="/documents" className="btn btn-solid h-13 px-6 text-lg">Start writing <ArrowRight size={20} /></Link><span className="text-muted">No account needed</span></div>
          </div>
          <Zoom />
        </section>
        <section aria-label="What it does" className="border-t border-line pb-24">
          {points.map((p) => <div key={p.title} className="grid gap-x-12 gap-y-3 border-b border-line py-10 md:grid-cols-2"><h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">{p.title}</h2><p className="max-w-lg text-lg text-muted">{p.text}</p></div>)}
        </section>
      </main>
      <footer className="flex flex-wrap justify-between gap-4 pb-12 text-muted"><p>Made by <a href="https://github.com/SannidhanKatta" className="text-ink underline underline-offset-4">Sannidhan Katta</a></p><a href="https://github.com/SannidhanKatta/Noteon" className="text-ink underline underline-offset-4">Read the code</a></footer>
    </div>
  );
}
