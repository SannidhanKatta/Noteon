# Noteon

Notes inside notes. A quiet place to write, where any page can hold more pages.

**Live:** https://noteon.vercel.app. No account needed: your first note opens straight away and stays in your browser. Sign in and it comes with you.

## What it does

- **Pages inside pages**, as deep as you like, with drag and drop, breadcrumbs and a search on Ctrl K.
- **A block editor** with headings, lists, checklists, tables and code. Type `/` to add one.
- **Saves as you type**, and keeps an older version every ten minutes. Any of them can come back.
- **Sharing**: one note, one link, readable without an account. Readers see edits as they happen.
- **Trash with undo.** Nothing is deleted for good without asking.
- **Ask**: questions about the open note, answered from the note, and added to the page in one click. It shows up when `GROQ_API_KEY` is set.

## How it is built

Next.js 16, React 19, TypeScript, Tailwind 4, Convex, Clerk and BlockNote.

- `lib/notes.tsx` gives every screen one set of actions with two homes: `lib/guest.ts` (this browser) or Convex (an account).
- `convex/documents.ts` checks the owner on every call. A note's text lives in its own table, so typing does not reload the sidebar. Notes from the first version move over the next time they are saved.
- `getPublished` is the only thing a stranger can call, and it returns no owner details.
- The front page loads no sign-in or editor code.

## Run it

```bash
npm install
cp .env.example .env.local   # fill it in
npx convex dev --once        # sends the backend to your Convex project
npm run dev
```

`npm test` covers access rules, nesting, trash, versions, sharing and guest notes. `npm run typecheck` and `npm run lint` do the rest.
