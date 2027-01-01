type Toast = { id: number; say: string; action?: { label: string; run: () => void } };
let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout>;
const listeners = new Set<() => void>();
const show = (t: Toast | null) => { current = t; listeners.forEach((l) => l()); };

export function toast(say: string, action?: Toast["action"]) {
  clearTimeout(timer);
  show({ id: Date.now(), say, action });
  timer = setTimeout(() => show(null), action ? 7000 : 4000);
}
export const closeToast = () => show(null);
export const toastStore = { subscribe: (l: () => void) => { listeners.add(l); return () => void listeners.delete(l); }, get: () => current };

/** Runs something, and says why in plain words if it fails. */
export async function attempt<T>(go: () => Promise<T>): Promise<T | undefined> {
  try {
    return await go();
  } catch (e) {
    const data = (e as { data?: unknown }).data;
    toast(typeof data === "string" ? data : e instanceof Error && !/convex|server error/i.test(e.message) ? e.message : "That did not work. Please try again.");
    return undefined;
  }
}
