# DesignDash

DesignDash is a classroom product-design activity built around five Roblox design decisions. Teams work independently, then the presenter turns their submissions into an animated, projector-friendly results conversation.

## Classroom workflow

1. The presenter selects **Create Game**, receives a four-digit code, and shares it with the room.
2. Participants select **Start Decisions** and complete all five decisions. Every main choice and its follow-up is required.
3. Participants enter the game code only on the final submission screen. DesignDash assigns each submission a studio name.
4. The presenter sees the count and studio names update live. After at least one team is ready, they select **Close Submissions & Present** and confirm that submissions should be locked.
5. The class reviews five result slides—one for each Design Thinking phase. Slides show main-choice counts and percentages, studio names, and follow-up distributions within each branch.

Use Back, Next, the progress dots, Left/Right arrows, or Space to move through the deck. The Fullscreen button prepares it for projection. **Finish Presentation** on the fifth slide returns home.

## Results

Each slide uses all submissions as the denominator for its main-choice percentages. A follow-up percentage uses only the teams that selected its parent main choice. Older partial submissions remain readable and appear in an **Unanswered** bucket when they have no valid main choice.

The previous gallery, voting, and awards states remain supported by the API and database for deployment compatibility, but are not linked from the current experience. An existing game already in gallery, voting, or awards opens directly in the results deck.

## Local development

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

The web app runs at `http://localhost:3000` and the API at `http://localhost:3001`.

```bash
npm run dev:web
npm run dev:server
npm run build
npm run test:api
```

Production configuration:

| Variable | Purpose |
|---|---|
| `API_URL` | API origin used by the Next.js server proxy (`https://dash-api.collinsoik.dev` in production; defaults to `http://localhost:3001` locally) |
| `NEXT_PUBLIC_API_URL` | Legacy fallback for `API_URL`; existing deployments can keep this setting |
| `CORS_ORIGIN` | Comma-separated web origins allowed by the API |
| `PORT` | API port (defaults to `3001`) |
| `DB_PATH` | Optional SQLite database location |

The browser calls `/games/design-dash/api/games/...` on the same origin as the
game. Next.js forwards those requests to the API on Proxmox. This also works
through the main site's `/games/design-dash/:path*` rewrite, so participant
submissions and presenter statistics do not depend on browser CORS access to
the separate API domain. API origins are trimmed to tolerate pasted whitespace
and trailing slashes. Rebuild the web app after changing the proxy origin.

## Project layout

- `apps/web`: Next.js participant and presenter interface
- `apps/server`: Express REST API and SQLite persistence
- `packages/shared`: shared game types and Roblox case-study data

New games begin in the `submission` phase. The authenticated advance action closes submissions by moving the game into the existing `gallery` state, which the presenter renders as results mode. Dormant voting endpoints and persisted records are intentionally retained for compatibility.
