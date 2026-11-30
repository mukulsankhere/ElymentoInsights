---
name: optimal-clean-code
description: >
  Enforces minimal, optimal, zero-bloat code changes across every user prompt
  while respecting and preserving any manual edits made by the user.
---

# Optimal & Zero-Bloat Coding Skill

Apply these rules on every prompt when writing, updating, or refactoring code in this repository.

## 1. Respect User-Made Changes
- **Inspect first**: Before editing a file, read its current contents to detect any manual changes made by the user.
- **Preserve intent**: Never revert, overwrite, or refactor unrelated user edits. Apply surgical updates (`replace_file_content` / `multi_replace_file_content`) strictly around the requested change.
- **Ask or adapt when conflicting**: If a new requirement touches user-modified logic, integrate cleanly with the user's structure instead of replacing the file.

## 2. Zero Unnecessary Code
- **No dead code**: Never leave unused imports, unused variables, unused parameters, unused props/interfaces, unused CSS tokens, or orphaned files/assets.
- **No speculative scaffolding**: Implement only what is directly required—no placeholder helpers, no unused configuration flags, no redundant wrappers, and no duplicate constants.
- **Prune on replacement**: Whenever replacing an existing feature, flow, or asset, remove the obsolete code paths and unused files in the same change.

## 3. Optimal & Maintainable Implementation
- **Reuse existing utilities**: Check `src/lib/` and `server/` before adding new helpers so validation, formatting, and business logic stay centralized.
- **Bound resources & clean up**: Keep data structures bounded, prune expired entries, clear timers/event listeners on unmount, and avoid unnecessary re-renders or redundant network calls.
- **Clear naming & early returns**: Keep control flow shallow with early validation returns and concise, readable TypeScript types.

## 4. Mandatory Verification
Before finishing any code change:
1. Run `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` to confirm zero unused symbols or type errors.
2. Run `npm test` to confirm all unit, integration, security, and accessibility checks pass.
3. Run project build and lint checks (`compile_applet` and `lint_applet`).
