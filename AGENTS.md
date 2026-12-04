# Repository instructions

Read PROJECT_SPEC.md, ARCHITECTURE.md, DEVELOPMENT_STATUS.md and TASKS.md before changing the project. Preserve the seven-world scope and update DEVELOPMENT_STATUS.md with evidence and the next bounded task.

Use Node 22.13+ and the committed npm lockfile. Run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build`. Run `npm run test:browser` after building and installing Playwright Chromium. Add behavioral regressions for changed simulation and save behavior. Regenerate requirements with `python3 tools/requirements.py` when the specification changes.

Keep simulation independent of rendering and browser APIs. Preserve valid saves and define a schema evolution path for changes. Keep scientific properties sourced and fictional content explicitly identified. Record actual verification and leave release criteria open until there is evidence.

After verification, commit focused changes, push the development branch without force, and confirm the remote SHA. Keep `main` unchanged unless the owner approves merging. If GitHub denies access, record the exact blocker and preserve the verified checkpoint in the local branch and a complete Git bundle.
