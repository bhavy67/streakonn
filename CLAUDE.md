# StreakOnn: instructions for Claude

- Never add AI attribution anywhere: no `Co-Authored-By`, `Claude-Session` or "Generated with" lines in commits, PRs, issues or files. The `.githooks/commit-msg` hook enforces this.
- Commit as the repo author (Bhavy Ladani, `72437723+bhavy67@users.noreply.github.com`). Keep commit messages short, lowercase, imperative, conventional style (`feat(home): ...`, `fix(time): ...`, `docs: ...`).
- Work on `main` unless a branch is genuinely needed.
- No backend. All user data stays on the device (IndexedDB). Never add analytics, trackers or network calls that send user data anywhere.
- Read `docs/SPEC.md` before changing behaviour and `docs/DESIGN.md` before changing UI. Ideas that are out of scope go to `docs/BACKLOG.md`, not into the code.
- Time logic is the riskiest code in the app. Any change under `src/domain/` needs a unit test.
- Run `npm test` and `npm run e2e` before pushing. A new user-facing flow gets a smoke test in `e2e/`.
- Every UI change is checked on phones as well as desktop: at least 320px and 390px wide, light and dark, with no horizontal scroll, before it ships.
