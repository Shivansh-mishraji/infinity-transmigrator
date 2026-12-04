# Repository instructions

Read PROJECT_SPEC.md, [OFFLINE_FIRST_ARCHITECTURE.md](OFFLINE_FIRST_ARCHITECTURE.md), ARCHITECTURE.md, DEVELOPMENT_STATUS.md and TASKS.md before changing the project. The owner-approved offline-first directive is mandatory for all seven realms and every release gate; no mandatory networking or recurring cloud cost. Verify installed offline startup and gameplay with actual tests; preserve portable saves and local assets. Preserve the seven-world scope and update DEVELOPMENT_STATUS.md with evidence and the next bounded task.

Use Node 22.13+ and the committed npm lockfile. Run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build`. Run `npm run test:browser` after building and installing Playwright Chromium. Add behavioral regressions for changed simulation and save behavior. Regenerate requirements with `python3 tools/requirements.py` when the specification changes.

Keep simulation independent of rendering and browser APIs. Preserve valid saves and define a schema evolution path for changes. Keep scientific properties sourced and fictional content explicitly identified. Record actual verification and leave release criteria open until there is evidence.

After verification, commit focused changes, push the development branch without force, and confirm the remote SHA. Keep `main` unchanged unless the owner approves merging. If GitHub denies access, record the exact blocker and preserve the verified checkpoint in the local branch and a complete Git bundle.

Develop and verify one realm at a time. Arcane — The Forgotten Throne is the sole active production realm. Read ARCANE_BACKLOG.md before changing gameplay. Preserve all seven realms and their save compatibility. Prioritize an independently playable Arcane release and keep future realms out of the ordinary player journey. Do not start full Immortal development until Arcane meets its release gate. Maintain playable checkpoints and preserve the complete product requirements in PROJECT_SPEC.md.
