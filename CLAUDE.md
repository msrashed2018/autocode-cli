# autocode-cli — CLAUDE.md

Thin Node.js/TypeScript REST client for the local-only autocode backend. It
contains no business logic, database access, or authentication flow — every
command is a REST call + formatted output, and that's the only pattern.
This file is for *how to work in this codebase*; see `README.md` for *how to
run it* (install, build, URL config, quality gates) — don't duplicate that
here, cross-reference it.

Root workspace context lives two levels up:
`/workspace/me/repositories/autocode/CLAUDE.md` (architecture, entity model,
repo routing) and `docs/design/DIRECTORY-STRUCTURE-CLI.md` (the authoritative
file-tree + SOLID mapping reference this file summarises — read that doc in
full before adding a new top-level folder). `docs/design/CLI-ARCHITECTURE.md`
covers the thin-client design principles and output/error conventions.

---

## Layering — the principle every reviewer checks

Three concerns (arg parsing, transport, presentation) stay in three places:

```
src/
  index.ts              # Entrypoint: registers every commands/* module, parses argv with commander
  config.ts             # Base URL resolution: --base-url flag > AUTOCODE_API_URL env > config file > http://localhost:4000
  client/
    http.ts             # ONE generic request() primitive — transport + envelope parsing only
  commands/
    project.ts          # create, list, reindex (the only command file built today)
    story.ts            # (not yet built — CLI-003)
    pr.ts               # (not yet built — CLI-004)
  format/
    table.ts            # Shared table/--json renderer — every command's ONLY presentation path
  types/
    api.ts              # Response-shape TS types mirroring backend schemas/*.ts
  tests/
    unit/               # Mirrors src/ tree 1:1
    fixtures/           # Canned {data}/{error} envelope fixtures for http.ts + command tests
```

---

## What's actually built today (not aspirational)

Only one command file exists: `src/commands/project.ts` with `create`, `list`,
and `reindex` subcommands. That's it. `src/commands/story.ts`, `pr.ts`,
`sprint.ts`, and `session.ts` are aspirational — `DIRECTORY-STRUCTURE-CLI.md`
lists them as forward references, not current reality. When a new command file
lands, it registers in `src/index.ts` with a single `register*Commands()` call,
exactly like `registerProjectCommands` does today.

The `reindex` command is kept as a thin forwarding command even though the
Postgres v2 backend has retired that endpoint (no separate index to rebuild),
so the current backend returns an error. The CLI does not add local scan
behavior to compensate.

---

## The thin-client pattern — grounded in the real code

**`client/http.ts`** exports one low-level primitive:

```
request<T>(baseUrl, method, path, options?) => Promise<T>
```

It parses the backend's `{ data }` / `{ error }` envelope, strips the wrapper,
returns the data payload directly or throws a typed `ApiError` (code, message,
details, httpStatus). A `NetworkError` wraps fetch failures with the attempted
base URL. `formatCliError(error)` formats errors for stderr output — details
are JSON-serialised and appended as a second line when non-empty.

**`commands/project.ts`** defines its **own** narrow typed wrapper functions
on top of `request()`:

```
createProject(request, options)   => Project
listProjects(request)             => Project[]
reindexProject(request, id)       => ReindexResult
```

No fat `ApiClient` class exposing every resource's methods to every consumer —
`story.ts` (when it exists) will never see `listProjects`. The `RequestFn`
type alias (`(method, path, body?) => Promise<unknown>`) is the only transport
surface each command file depends on.

**`format/table.ts`** exposes one `render(data, format, columns?)` call
signature. `"json"` does `JSON.stringify(data, null, 2)`. `"table"` renders a
column-aligned text table for arrays or a key-value summary for single objects.
Every command calls this, never formats output itself.

**`src/index.ts`** wires the injected `request` and `stdout`/`stderr` functions
through `RunDependencies` — every test injects a mocked `request` (see Test
pattern below) and captured `stdout`/`stderr` buffers, never touches the
network.

---

## Base URL resolution order

From `src/config.ts`'s `resolveBaseUrl()`:

1. `--base-url <url>` CLI flag (first match wins)
2. `AUTOCODE_API_URL` environment variable
3. `base_url` in `$XDG_CONFIG_HOME/autocode/config.json` (or
   `~/.config/autocode/config.json`)
4. `http://localhost:4000` (the final fallback)

The default config path follows `XDG_CONFIG_HOME`, falling back to
`~/.config/autocode/config.json`. The URL is validated with `new URL()` and
rejects non-http/https protocols. There are deliberately no auth variables or
credential files — autocode is localhost-only with no auth layer.

---

## Env vars — don't confuse this repo's with the frontend's

`AUTOCODE_API_URL` is the only env var this CLI reads. It is NOT a
`NEXT_PUBLIC_*` variable — this is a plain Node.js process running the built
JS artifact (`dist/src/index.js` via `"bin": { "autocode": "..."}` in
package.json), not browser code. The frontend uses `NEXT_PUBLIC_API_BASE_URL`
and `NEXT_PUBLIC_WS_URL` for the same purpose, with a different resolution
order (Next.js env prefix rules). The two are not interchangeable and don't
share a resolution order. Don't reuse `AUTOCODE_API_URL` in the frontend and
don't copy the frontend's `.env.local` here.

---

## Test pattern — injected dependencies, never real network

Every test in `tests/unit/` follows the same pattern:

```typescript
const request = vi.fn<RequestFn>().mockResolvedValue(someData);
const stdout = vi.fn();
const stderr = vi.fn();
const exitCode = await run(["project", "list", "--json"], { request, stdout, stderr });
expect(exitCode).toBe(0);
expect(stdout).toHaveBeenCalledWith(JSON.stringify(expectedData, null, 2));
```

- `src/index.ts`'s `run()` accepts an optional `RunDependencies` object with
  `request`, `stdout`, `stderr` — when not provided, they default to real
  `fetch` and `console.log`/`console.error`.
- The `request` injection bypasses `config.ts`'s URL resolution entirely; the
  test controls exactly what the command sees.
- Canned fixture envelopes live in `tests/fixtures/envelopes.ts` — project
  objects, single/list envelope wrappers, and error envelopes (validation,
  conflict, internal).
- Errors go to stderr with a non-zero exit code; the `formatCliError` path
  strips stack traces and serialises details as JSON. A test asserts stderr
  content and exit code, never a thrown exception.

---

## Error output conventions

- Errors go to stderr; normal output to stdout.
- Exit code 1 on any error (including `ApiError`, `NetworkError`,
  `CommanderError` for unknown flags).
- `formatCliError` strips stack traces — the user sees only the API's message
  plus JSON-serialised details when non-empty.
- If the backend is unreachable: `autocode: cannot reach backend at <url> —
  is it running?`
- No exception is ever printed raw; every error path goes through
  `formatCliError` (`src/client/http.ts`).

---

## Code quality

- `tsconfig.json`: `strict: true`, `noImplicitAny: true`
- `npm test` runs `vitest run`
- `npm run typecheck` (`tsc --noEmit`), `npm run lint` (`eslint src tests`)
- `npm run build` compiles with `tsc -p tsconfig.json`
- No external HTTP library dependency — uses the built-in Node 20 `fetch`
  global, with a `fetchImpl` injection point in `request()` for test mocking.
- The single runtime dependency is `commander` for CLI argument parsing.
