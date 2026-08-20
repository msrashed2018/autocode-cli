# autocode-cli

Thin Node.js/TypeScript REST client for the local-only autocode backend. It contains no business logic, database access, or authentication flow.

## Prerequisites

- Node.js 20 or newer
- A running `autocode-backend`

## Install for local development

```bash
npm install
npm run build
npm link
```

## Backend URL configuration

The backend URL is resolved in this order:

1. `--base-url <url>`
2. `AUTOCODE_API_URL`
3. `base_url` in `$XDG_CONFIG_HOME/autocode/config.json` (or `~/.config/autocode/config.json`)
4. `http://localhost:4000`

Example config file:

```json
{
  "base_url": "http://localhost:4000"
}
```

There are deliberately no auth variables or credential files. Autocode v1 is localhost-only and has no auth layer.

## Project commands

```bash
autocode project create --name my-project --local-path /path/to/repo
autocode project create --name my-project --local-path /path/to/repo --remote-url https://github.com/example/repo.git
autocode project list
autocode project list --json
autocode project reindex --project <project-id>
```

Every command accepts `--json`; JSON mode writes only the backend envelope's raw `data` payload to stdout. Errors go to stderr and return a non-zero exit code.

`project reindex` remains a thin forwarding command for the originally specified `POST /api/v1/projects/:id/reindex` contract. The Postgres v2 backend has retired that endpoint because there is no separate index to rebuild, so the current backend returns an error. The CLI does not add local scan behavior to compensate.

## Quality gates

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

Tests are isolated unit tests with canned API envelopes and injected request functions; the backend owns end-to-end REST contract coverage.
