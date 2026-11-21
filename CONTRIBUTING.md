# Contributing

## Setup

You need Node 24 (see `.nvmrc`) and pnpm 10.

```bash
pnpm install
pnpm check        # format, lint, typecheck, tests, repository rules
```

| Command              | What it does                         |
| -------------------- | ------------------------------------ |
| `pnpm test:watch`    | Runs the tests on every change       |
| `pnpm test:coverage` | Runs the tests with coverage limits  |
| `pnpm lint`          | ESLint                               |
| `pnpm typecheck`     | TypeScript                           |
| `pnpm format`        | Prettier                             |
| `pnpm changeset`     | Records a change for the changelog   |

## Packages

| Folder            | Package                      | Published                         |
| ----------------- | ---------------------------- | --------------------------------- |
| `packages/core`   | `@bhplugin/datatable-core`   | No. Built into the Vue package.   |
| `packages/styles` | `@bhplugin/datatable-styles` | No. Copied into the Vue package.  |
| `packages/vue`    | `@bhplugin/vue3-datatable`   | Yes.                              |

## Keeping the code clean

**One feature, one folder, one shape.** Each feature lives in `packages/core/src/features/<name>/`:

| File          | Holds                                                                  |
| ------------- | ---------------------------------------------------------------------- |
| `types.ts`    | The feature's types                                                    |
| `state.ts`    | Pure state helpers: defaults, updates, validation of untrusted input   |
| `pipeline.ts` | Its step in the row pipeline, if it has one                            |
| `*.test.ts`   | Its tests                                                              |
| `index.ts`    | Everything the feature exports, listed by name                         |

**Layers** (enforced by ESLint):

- `kernel/` holds the store, events, plugin registry and shared helpers. It imports nothing else.
- `features/` import only the kernel, never each other.
- `table/` puts the features together into `createDataTable()`, including the actions that change state and send events.

**Limits** (enforced by ESLint): about 300 lines per file and 60 per function, complexity 10, nesting depth 3, at most 4 parameters, no `any`.

**Recipe for a new feature:**

1. Create the feature folder with the files above and tests.
2. Declare its options and events with defaults that keep the basic setup unchanged.
3. Wire it into `table/`.
4. Add its small piece of UI in each framework package.
5. Add a docs page, a playground example and a changeset.

If a feature can't be added without editing another feature, improve the kernel's hooks first. Don't add a shortcut.

## Free and Pro

This repository is the free, MIT-licensed table. License checks, watermark code and Pro feature implementations never go here; `pnpm check:repo` fails if they do. Pro **option declarations** (props, column fields, events) are fine, marked `@pro` in their documentation.

## Security

Read [SECURITY.md](SECURITY.md). In short: no HTML injection points, no network calls, no runtime dependencies, and treat row data and any restored state as untrusted.
