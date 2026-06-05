# Worktree Workflow

Use a dedicated Git worktree and branch for each scoped Vigilith task. This
keeps concurrent changes reviewable and makes the allowed modification area
easy to audit.

## Start

From the main Vigilith repository:

```sh
git worktree add ../worktrees/vigilith-my-task -b codex/my-task
cd ../worktrees/vigilith-my-task
git status
```

Read `AGENTS.md` and the task-specific instructions before modifying files.
Confirm the allowed directories and inspect the initial worktree status so
existing user changes are not overwritten.

## Work

- Keep edits within the task's allowed directories.
- Do not copy code, prompts, or assets from sibling third-party reference
  repositories.
- Add behavior-focused tests alongside changes.
- For desktop devex work, keep mock UI and examples synthetic, local-only, and
  visibly labeled as incapable of real sensing or action execution.
- Re-check `git status --short` during the task to catch accidental scope
  expansion.

## Finish

```sh
pnpm typecheck
pnpm test
pnpm examples:typecheck
git diff --check
git status --short
git diff --stat
```

`pnpm build` currently aliases `pnpm typecheck`. The repository does not
currently define a separate `pnpm lint` script.

The final summary should list modified files, validation results, whether any
forbidden directory was touched, remaining TODOs, and any security, privacy, or
consent tradeoffs. For desktop placeholder work, also explain how the branch
helps developers understand Vigilith without adding real product capability.
Remove a worktree only after its changes are committed or intentionally
discarded.
