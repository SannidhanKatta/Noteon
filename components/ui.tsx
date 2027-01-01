"use client";
import { Moon, Sun, X } from "lucide-react";
import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { closeToast, toastStore } from "@/lib/toast";

export const Mark = ({ className = "size-7" }: { className?: string }) => (
  <svg viewBox="0 0 32 32" aria-hidden className={className}><rect width="32" height="32" rx="8" className="fill-ink" /><rect x="6" y="6" width="20" height="20" rx="4" className="fill-paper" /><rect x="13" y="13" width="10" height="10" rx="2.500" className="fill-mark" /></svg>
);

const watchTheme = (l: () => void) => { const o = new MutationObserver(l); o.observe(document.documentElement, { attributeFilter: ["data-theme"] }); return () => o.disconnect(); };
export const useTheme = () => useSyncExternalStore(watchTheme, () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"), () => "light" as const);
export function ThemeToggle() {
  const dark = useTheme() === "dark";
  const flip = () => { const t = dark ? "light" : "dark"; document.documentElement.dataset.theme = t; localStorage.setItem("noteon.theme", t); };
  return <button type="button" onClick={flip} aria-label="Dark theme" aria-pressed={dark} className="icon-btn">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>;
}

/** A button with a small panel under it. Escape or a click outside closes it. */
export function Popover({ label, button, children, className = "icon-btn", width = 224 }: { label: string; button: ReactNode; children: (close: () => void) => ReactNode; className?: string; width?: number }) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const place = (e: React.ToggleEvent) => {
    const open = e.newState === "open";
    btn.current?.setAttribute("aria-expanded", String(open));
    if (!open || !btn.current || !panel.current) return;
    const b = btn.current.getBoundingClientRect();
    const h = panel.current.offsetHeight;
    panel.current.style.left = `${Math.max(8, Math.min(b.left, innerWidth - width - 8))}px`;
    panel.current.style.top = `${b.bottom + h + 12 > innerHeight && b.top > h ? b.top - h - 6 : Math.min(b.bottom + 6, innerHeight - h - 8)}px`;
    panel.current.querySelector<HTMLElement>("[autofocus],button,input")?.focus();
  };
  return (
    <>
      <button ref={btn} type="button" popoverTarget={id} aria-label={label} aria-expanded="false" className={className}>{button}</button>
      <div ref={panel} id={id} popover="auto" onToggle={place} style={{ width }} className="max-h-[70vh] overflow-y-auto text-base font-normal">{children(() => document.getElementById(id)?.hidePopover())}</div>
    </>
  );
}

export function Dialog({ title, open, onClose, children, bare = false }: { title: string; open: boolean; onClose: () => void; children: ReactNode; bare?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {open && (bare ? children : (
        <div className="flex max-h-[76vh] flex-col">
          <div className="flex items-center justify-between border-b border-line py-3 pr-3 pl-5"><h2 className="font-display text-xl font-semibold">{title}</h2><button type="button" onClick={onClose} aria-label="Close" className="icon-btn"><X size={18} /></button></div>
          <div className="overflow-y-auto p-5">{children}</div>
        </div>
      ))}
    </dialog>
  );
}

export function Toaster() {
  const t = useSyncExternalStore(toastStore.subscribe, toastStore.get, () => null);
  return (
    <div role="status" className="no-print pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
      {t && <div key={t.id} className="page-in pointer-events-auto flex items-center gap-4 rounded-xl bg-ink py-3 pr-4 pl-5 text-paper shadow-xl">{t.say}{t.action && <button type="button" onClick={() => { t.action!.run(); closeToast(); }} className="font-semibold underline underline-offset-4 focus-visible:outline-paper">{t.action.label}</button>}</div>}
    </div>
  );
}
