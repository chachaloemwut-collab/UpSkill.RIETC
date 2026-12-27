# Project instructions for Claude / Duet / Remote Contributors

Read `AGENTS.md`, `docs/AI_COLLABORATION.md`, and `docs/AI_HANDOFF.md` before every task.

## Coordination rules

- **Same machine:** Run `python3 scripts/agent-work.py status` and acquire the shared lease before any edit. Never steal a stale lease.
- **Different machine / cloud sandbox (no GitHub push access):**
  1. Confirm the base commit SHA and active tracking Issue / Draft PR before editing so you never duplicate merged work or collide on migration numbers.
  2. Never edit applied SQL migrations; reserve the next additive migration number (`NNNN_*.sql`) in the active Issue/Draft PR first.
  3. Deliver changes cleanly as `git bundle` or `git format-patch` + `PR_BODY.md` + list of modified files + verification results (`pnpm typecheck`, `pnpm lint`, `pnpm test`) to the Integrator (who has GitHub push and Jasmine deploy access).
- **Hard guardrails:** Never push directly to `main`, never overwrite administrator credentials or sessions, use Node.js 24, keep OVEC/VEC UI tokens, and use the Thai term `วุฒิบัตร` in user-facing copy.
