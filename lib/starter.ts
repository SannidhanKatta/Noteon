import type { Note } from "./types";

type Line = string | [kind: "h" | "li" | "todo" | "done", text: string];
const block = (line: Line) => {
  if (typeof line === "string") return { type: "paragraph", content: line };
  const [kind, content] = line;
  if (kind === "h") return { type: "heading", props: { level: 2 }, content };
  if (kind === "li") return { type: "bulletListItem", content };
  return { type: "checkListItem", props: { checked: kind === "done" }, content };
};
export const text = (...lines: Line[]) => JSON.stringify(lines.map(block));

/** The notes a first-time visitor finds. */
export function starterNotes(now = Date.now()): (Note & { content: string })[] {
  const note = (n: number, title: string, icon: string, parent: number | null, content: string, coverImage?: string) => ({
    _id: `guest-${n}`, _creationTime: now - 1000 * (20 - n), title, icon, coverImage, content,
    parentDocument: parent ? `guest-${parent}` : undefined, isArchived: false, isPublished: false,
  });
  return [
    note(1, "Start here", "👋", null, text(
      "This is a note. Click anywhere and type.",
      ["h", "Three things to try"],
      ["todo", "Type / on an empty line to add a list, a table or a heading"],
      ["todo", "Press Ctrl K (or Cmd K) to jump to any note"],
      ["todo", "Open Weekend in Hampi and keep going down"],
      "Everything you write here stays in this browser. Sign in when you want it on your other devices.",
    ), "pattern:sun"),
    note(2, "Weekend in Hampi", "🛕", null, text(
      "Two days, one scooter, far too many boulders.",
      ["h", "Before we go"],
      ["done", "Book the Friday night train"],
      ["done", "Find a room near the river"],
      ["todo", "Ask Arun about the scooter"],
    ), "pattern:dusk"),
    note(3, "Day one", "🌅", 2, text("Be on the hill before the sun is.", ["li", "Sunrise, then breakfast"], ["li", "Vittala Temple before the crowd"], ["li", "Coracle ride at four"]), "pattern:hills"),
    note(4, "Sunrise spots", "📍", 3, text(["h", "Matanga Hill"], "A steep half hour up. Carry a torch and water.", ["h", "Hemakuta Hill"], "An easy walk, and the better one for sunset too.")),
    note(5, "Packing", "🎒", 2, text(["done", "Good shoes"], ["done", "Torch"], ["todo", "Sunscreen"], ["todo", "Power bank"])),
    note(6, "Books to read", "📚", null, text(["todo", "Designing Data-Intensive Applications"], ["done", "The Design of Everyday Things"], ["todo", "Refactoring UI"])),
  ];
}
