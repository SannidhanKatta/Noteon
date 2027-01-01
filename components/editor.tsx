"use client";
import "@blocknote/mantine/style.css";
import type { BlockNoteEditor } from "@blocknote/core";
import { BlockNoteView } from "@blocknote/mantine";
import { useCreateBlockNote } from "@blocknote/react";
import { useEffect, useRef, useState } from "react";
import { toBlocks } from "@/lib/blocks";
import { useTheme } from "./ui";

type Props = { content: string; editable?: boolean; onChange?: (content: string) => void; onReady?: (editor: BlockNoteEditor) => void };

export default function Editor({ content, editable = true, onChange, onReady }: Props) {
  const theme = useTheme();
  const [first] = useState(content);
  const editor = useCreateBlockNote({ initialContent: toBlocks(first), domAttributes: { editor: { "aria-label": "Note text" } } });
  const latest = useRef(first);
  const quiet = useRef(false);

  useEffect(() => { onReady?.(editor as unknown as BlockNoteEditor); }, [editor, onReady]);

  // Changes from another tab or an older version arrive here. Never while someone is typing in this one.
  useEffect(() => {
    if (content === latest.current || (editable && editor.isFocused())) return;
    latest.current = content;
    quiet.current = true;
    editor.replaceBlocks(editor.document, toBlocks(content) ?? [{ type: "paragraph" }]);
    queueMicrotask(() => { quiet.current = false; });
  }, [content, editor, editable]);

  const change = () => {
    if (quiet.current || !editable) return;
    latest.current = JSON.stringify(editor.document);
    onChange?.(latest.current);
  };
  return <BlockNoteView editor={editor} editable={editable} theme={theme} onChange={change} />;
}
