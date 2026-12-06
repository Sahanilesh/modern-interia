# Claude Code session: Phase 3D and Vercel auto-deploy (2026-12-06)

`transcript.md` is the readable conversation from the Claude Code session that
built Phase 3D (enquiry management) and set up automatic Vercel deployments:
the requests and Claude's replies. Tool calls are shown as one-line notes;
tool output is left out.

What happened in this session:

- Resumed from `../2026-12-05-phase-1-to-3c/transcript.md`.
- Built Phase 3D: enquiry model, public `POST /api/enquiries`, admin enquiry
  APIs and pages, the contact form wired to the API, and enquiry statistics on
  the Overview. Committed on `phase-3d-enquiries` (merged as PR #5).
- Deployed both Vercel projects, then connected them to this GitHub repo
  (Root Directory `client` and `server`, production branch `main`), so merges
  to `main` now deploy automatically.

It was checked before saving: it contains no credentials, tokens, API keys,
Vercel IDs or personal email addresses. Local Windows user paths are shown as
`<user>`.

## Notes for the next session

- `npm test` in `server/` fails on Node 22 because of how the test script
  passes the `tests/` folder; run
  `node --test --test-concurrency=1 "tests/*.test.js"` instead (or update the
  script).
- The browser (Playwright) test suites used in this session lived in a
  temporary scratchpad and are not in the repo.
- Manual check still to do: send one real test enquiry on the live site,
  find it in the dashboard, then close and delete it.

## Continuing on another machine

1. Clone the repo, run `npm install` in `server/` and `client/`, and create
   `server/.env` by hand (it is never committed).
2. Start Claude Code in the project folder and ask it to read this folder's
   `transcript.md` (and the earlier session folder) before starting the next
   phase.

The raw session log is deliberately NOT in this repository (it holds account
details). It stays in Claude Code's local session storage on this computer.
