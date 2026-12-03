# Git Contribution Guidelines

1. **No direct pushes to `main`.** All changes enter `main` via Pull Request reviewed by Bernard.
2. **Branch naming:** `bernard/<feature>`, `koketso/<feature>`, `faith/<feature>`.
3. **Commit convention:** Conventional commits (`feat(api): ...`, `feat(client): ...`, `test(api): ...`, `docs: ...`).
4. **File boundaries:** Koketso edits only `client/src/**`; Faith edits only assigned modules in `api/src/`; Bernard owns `app.module.ts`, `main.ts`, `auth/`, `prisma/`, and `docs/`.
5. **Syncing with `main`:** Run `git fetch origin && git merge origin/main` on your branch after any PR merges.
