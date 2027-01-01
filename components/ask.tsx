"use client";
import type { BlockNoteEditor } from "@blocknote/core";
import { ArrowUp, Plus, Sparkles, X } from "lucide-react";
import { useRef, useState } from "react";

type Turn = { id: number; ask: string; reply: string; state: "busy" | "done" | "failed" };
const ideas = ["Sum this up", "Turn this into a checklist", "What did I leave out?"];

/** Questions about the open note. Answers arrive word by word and can be added to the page. */
export function Ask({ title, editor }: { title: string; editor: BlockNoteEditor | null }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const busy = turns.at(-1)?.state === "busy";

  const ask = async (question: string) => {
    if (!question.trim() || busy || !editor) return;
    const id = turns.length;
    const set = (t: Partial<Turn>) => { setTurns((all) => all.map((x) => (x.id === id ? { ...x, ...t } : x))); end.current?.scrollIntoView({ block: "end" }); };
    setQ("");
    setTurns((all) => [...all, { id, ask: question, reply: "", state: "busy" }]);
    try {
      const res = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, title, note: editor.blocksToMarkdownLossy() }) });
      if (!res.ok || !res.body) return set({ reply: await res.text(), state: "failed" });
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let reply = "";
      for (let r = await reader.read(); !r.done; r = await reader.read()) { reply += r.value; set({ reply }); }
      set(reply ? { state: "done" } : { reply: "No answer came back. Please try again.", state: "failed" });
    } catch {
      set({ reply: "The connection dropped. Please try again.", state: "failed" });
    }
  };
  const add = (reply: string) => {
    if (!editor) return;
    editor.insertBlocks(editor.tryParseMarkdownToBlocks(reply), editor.document[editor.document.length - 1], "after");
  };
  const close = () => { setOpen(false); button.current?.focus(); };

  return (
    <div className="no-print fixed right-4 bottom-4 z-30 flex flex-col items-end gap-3 md:right-6 md:bottom-6">
      {open && (
        <section aria-label="Ask about this note" onKeyDown={(e) => e.key === "Escape" && close()} className="page-in flex max-h-[min(34rem,70dvh)] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-2xl">
          <div className="flex items-center justify-between py-3 pr-3 pl-5"><h2 className="font-display text-lg font-semibold">Ask about this note</h2><button type="button" onClick={close} aria-label="Close" className="icon-btn"><X size={18} /></button></div>
          <div className="flex-1 overflow-y-auto px-5" aria-live="polite" aria-busy={busy}>
            {!turns.length && <div className="flex flex-col items-start gap-2 pb-4">{ideas.map((i) => <button key={i} type="button" onClick={() => ask(i)} className="btn btn-soft">{i}</button>)}</div>}
            {turns.map((t) => (
              <div key={t.id} className="pb-5">
                <p className="font-semibold">{t.ask}</p>
                <p className={`mt-1.5 whitespace-pre-wrap ${t.state === "failed" ? "text-danger" : ""}`}>{t.reply.replaceAll("- [ ] ", "☐ ").replaceAll("- [x] ", "☑ ") || "Reading your note…"}</p>
                {t.state === "done" && <button type="button" onClick={() => add(t.reply)} className="btn btn-soft mt-2.5"><Plus size={16} /> Add to note</button>}
              </div>
            ))}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void ask(q); }} className="flex items-center gap-2 border-t border-line p-3">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder="Ask anything" aria-label="Your question" className="min-w-0 flex-1 bg-transparent px-2 py-2 outline-none placeholder:text-muted" />
            <button disabled={busy || !q.trim()} aria-label="Ask" className="btn btn-mark size-10 p-0"><ArrowUp size={18} /></button>
          </form>
        </section>
      )}
      {!open && <button ref={button} type="button" onClick={() => setOpen(true)} className="btn btn-solid h-11 rounded-full px-5 shadow-lg"><Sparkles size={18} /> Ask</button>}
    </div>
  );
}
