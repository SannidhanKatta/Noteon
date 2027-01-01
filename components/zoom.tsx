"use client";
import { ArrowDownRight, ArrowUpLeft } from "lucide-react";
import { useState } from "react";

const levels = [
  { name: "Weekend in Hampi", icon: "🛕", lines: ["Book the Friday night train", "Find a room near the river", "Ask Arun about the scooter"], back: "#ffe24a", ink: "#17181a" },
  { name: "Day one", icon: "🌅", lines: ["Sunrise, then breakfast", "Vittala Temple before the crowd", "Coracle ride at four"], back: "#cfe3ff", ink: "#17181a" },
  { name: "Sunrise spots", icon: "📍", lines: ["Matanga Hill, steep and worth it", "Hemakuta Hill, easy walk", "Carry a torch and water"], back: "#26282c", ink: "#ffffff" },
  { name: "Matanga Hill", icon: "⛰️", lines: ["Start climbing at 5:15", "Left at the second boulder", "You made it. Put the phone away."], back: "#ffe24a", ink: "#17181a" },
];
/** Undoes one level of nesting: the exact opposite of .zoom-child in the stylesheet. */
const into = "scale(2.222222) translate(-50%, -47%)";
const still = "scale(1) translate(0%, 0%)";

function Sheet({ at }: { at: number }) {
  const l = levels[at];
  const next = at + 1 < levels.length;
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[4cqw] shadow-[0_2cqw_6cqw_-2cqw_#0006]" style={{ background: l.back, color: l.ink }}>
      <div className="p-[5cqw]">
        <p className="font-display text-[7.500cqw] leading-none font-bold tracking-tight"><span className="mr-[1.500cqw]">{l.icon}</span>{l.name}</p>
        <ul className={`mt-[4cqw] grid gap-[1.600cqw] text-[3.600cqw] leading-snug ${next ? "max-w-[42%]" : ""}`}>{l.lines.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
      {next && <div className="zoom-child"><Sheet at={at + 1} /></div>}
    </div>
  );
}

/** Notes inside notes, drawn to scale. */
export function Zoom() {
  const [depth, setDepth] = useState(0);
  const end = depth === levels.length - 1;
  return (
    <div>
      <div className="zoom relative aspect-[4/3] overflow-hidden rounded-3xl bg-wash">
        <div aria-hidden className="zoom-world" style={{ transform: levels.slice(1).map((_, i) => (i < depth ? into : still)).join(" ") }}><Sheet at={0} /></div>
        <button type="button" onClick={() => setDepth(end ? 0 : depth + 1)} aria-label={end ? "Back to the first note" : `Open ${levels[depth + 1].name}`} className="absolute inset-0 rounded-3xl" />
      </div>
      <div className="mt-4 flex items-center gap-2">
        <button type="button" className="btn btn-soft" disabled={!depth} onClick={() => setDepth(depth - 1)}><ArrowUpLeft size={18} /> Out</button>
        <button type="button" className="btn btn-soft" disabled={end} onClick={() => setDepth(depth + 1)}>In <ArrowDownRight size={18} /></button>
        <p role="status" className="ml-2 truncate text-muted">{levels[depth].name}</p>
      </div>
    </div>
  );
}
