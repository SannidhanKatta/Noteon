"use client";
import { FileText, Search as Glass } from "lucide-react";
import { useState, type ReactNode } from "react";
import { nameOf, pathTo } from "@/lib/tree";
import type { Note } from "@/lib/types";

/** Type to find a note. Used for jumping to one and for choosing where to move one. */
export function Finder({ notes, placeholder, onPick, first }: { notes: Note[]; placeholder: string; onPick: (id: string | null) => void; first?: string }) {
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const where = (n: Note) => pathTo(notes, n._id).slice(0, -1).map(nameOf).join(" / ");
  const found = notes.filter((n) => !n.isArchived && words.every((w) => `${nameOf(n)} ${where(n)}`.toLowerCase().includes(w)))
    .sort((a, b) => Number(!!words[0] && nameOf(b).toLowerCase().startsWith(words[0])) - Number(!!words[0] && nameOf(a).toLowerCase().startsWith(words[0]))).slice(0, 30);
  const rows: { id: string | null; icon: ReactNode; name: string; where?: string }[] = [
    ...(first && !words.length ? [{ id: null, icon: <FileText size={18} />, name: first }] : []),
    ...found.map((n) => ({ id: n._id, icon: n.icon ?? <FileText size={18} />, name: nameOf(n), where: where(n) })),
  ];
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = (at + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % (rows.length || 1);
      setAt(next);
      document.getElementById(`found-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && rows[at]) { e.preventDefault(); onPick(rows[at].id); }
  };
  return (
    <div className="flex max-h-[76vh] flex-col">
      <div className="flex items-center gap-3 border-b border-line px-5">
        <Glass size={18} className="shrink-0 text-muted" aria-hidden />
        <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={key} placeholder={placeholder} aria-label={placeholder} role="combobox" aria-expanded aria-controls="found" aria-activedescendant={rows[at] ? `found-${at}` : undefined} className="w-full bg-transparent py-4 text-lg outline-none placeholder:text-muted" />
      </div>
      <ul id="found" role="listbox" aria-label="Notes" className="overflow-y-auto p-2">
        {rows.map((r, i) => (
          <li key={r.id ?? "top"} id={`found-${i}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => onPick(r.id)} className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 ${i === at ? "bg-mark text-[#17181a]" : ""}`}>
            <span aria-hidden className="grid w-6 shrink-0 place-items-center">{r.icon}</span><span className="truncate">{r.name}</span>{r.where && <span className={`ml-auto max-w-[45%] truncate text-sm ${i === at ? "" : "text-muted"}`}>{r.where}</span>}
          </li>
        ))}
        {!rows.length && <li className="px-3 py-6 text-center text-muted">No note is called that.</li>}
      </ul>
    </div>
  );
}
