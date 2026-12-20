# Clipwell

Clipwell is a shared board for clipping public pages and leaving notes beside them. Boards, clips, and comments live in Convex and update live. When someone pastes a public URL, a Convex action asks Firecrawl for the page title and readable text.

No account is required. Anyone with a board link can read and add to that board.

Live app: https://greedy-squirrel-937.convex.site

That deployment is a temporary Convex project. It stops after about a day unless it is claimed with a free Convex account, and the unclaimed project is deleted after a few days.

## Run locally

```bash
npm install
npx convex dev
```

In a second terminal:

```bash
npm run dev
```

`npx convex dev` can start without a Convex account and writes `VITE_CONVEX_URL` to `.env.local`. Open the Vite URL it prints, usually `http://localhost:5173`.

## Optional keys

| Name | Where | What happens if it is missing |
| --- | --- | --- |
| `FIRECRAWL_API_KEY` | Convex deployment environment | Firecrawl runs on the keyless scrape tier, which is rate-limited per IP. |
| `VITE_SENTRY_DSN` | Vite environment, inlined at build time | The app runs normally and Sentry stays off. |

Do not commit `.env.local` or any key.

To give the Convex action a Firecrawl key:

```bash
npx convex env set FIRECRAWL_API_KEY
```

## Production build

```bash
npm run build
```

To host the frontend on the same Convex deployment:

```bash
npx @convex-dev/static-hosting deploy
```

That command needs a Convex deploy key or a logged-in Convex CLI. The live site is then `https://<deployment>.convex.site`.

## What is stored

- Boards: title, purpose, slug, clip count
- Clips: notes, or links with the Firecrawl excerpt
- Comments on a clip

Link clipping accepts only public `http` and `https` URLs. Each board can start 8 scrapes in 10 minutes.
