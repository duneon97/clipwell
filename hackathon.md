# Hackathon log

- **Project:** Clipwell
- **Event:** Build Break
- **What it does:** Shared boards where people clip public pages and leave notes and comments beside them.
- **Live app:** https://greedy-squirrel-937.convex.site
- **Repo:** https://github.com/duneon97/clipwell (public)
- **Frontend:** Convex static hosting
- **Convex deployment:** https://greedy-squirrel-937.convex.cloud
- **Components:** @convex-dev/static-hosting
- **Partner stack:** convex, firecrawl, sentry
- **Convex features:** schema, indexes, queries, mutations, actions, scheduled functions, realtime queries
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-20T05:42:42Z
- **Last updated:** 2026-12-20T05:42:42Z

## Partner evidence

- **Convex:** boards, clips, and comments stored with queries, mutations, and a scheduled scrape action (`convex/schema.ts`, `convex/boards.ts`, `convex/clips.ts`, `convex/comments.ts`, `convex/scrape.ts`)
- **Firecrawl:** reads a clipped URL and stores the page title and excerpt (`convex/scrape.ts`, `package.json`)
- **Sentry:** browser error reporting stays off until `VITE_SENTRY_DSN` is set (`src/instrument.ts`, `src/main.tsx`)

## Log

### 2026-12-20 - 94a4683
Built Clipwell as a shared board. People create a board, post notes, clip a public URL, pin clips, and comment. Convex stores the boards and updates them live. A scheduled action calls Firecrawl for the page title and readable text (`convex/schema.ts`, `convex/clips.ts`, `convex/scrape.ts`, `src/pages/BoardPage.tsx`).
