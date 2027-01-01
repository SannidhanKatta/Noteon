import type { PartialBlock } from "@blocknote/core";

const KNOWN = new Set(["paragraph", "heading", "quote", "bulletListItem", "numberedListItem", "checkListItem", "toggleListItem", "codeBlock", "table", "image", "video", "audio", "file", "divider"]);
type Raw = { type?: string; props?: Record<string, unknown>; content?: unknown; children?: Raw[] };

/** Saved text to editor blocks. Old or damaged notes open with whatever can be read, never an error. */
export function toBlocks(saved?: string | null): PartialBlock[] | undefined {
  if (!saved) return undefined;
  let raw: unknown;
  try {
    raw = JSON.parse(saved);
  } catch {
    return [{ type: "paragraph", content: saved }];
  }
  if (!Array.isArray(raw)) return undefined;
  const fix = (b: Raw): PartialBlock => {
    const type = b.type && KNOWN.has(b.type) ? b.type : "paragraph";
    const props = { ...b.props };
    if (typeof props.width === "number") { props.previewWidth = props.width; delete props.width; }
    return { type, props, content: type === b.type || typeof b.content === "string" || Array.isArray(b.content) ? b.content : undefined, children: (b.children ?? []).map(fix) } as PartialBlock;
  };
  const blocks = (raw as Raw[]).filter((b) => b && typeof b === "object").map(fix);
  return blocks.length ? blocks : undefined;
}
