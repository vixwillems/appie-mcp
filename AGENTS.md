# AGENTS.md

MCP server for Albert Heijn (Appie): product search, Bonus deals, shopping lists, receipts, Allerhande recipes, store/cart reads. TypeScript, ESM, Node.

## Commands

- `npm install` — installs deps and runs `prepare` (`npm run build`), so `dist/` appears automatically.
- `npm run build` — `tsc` to `dist/` + `chmod`. This is the only typecheck; `test/` is not in `tsconfig.json`'s `include`.
- `npm test` — Node's built-in test runner through `tsx`; runs `test/*.test.ts` only, no network.
- Single file: `node --import tsx --test test/cache.test.ts`
- Single test: `node --import tsx --test --test-name-pattern="scopes cache" test/cache.test.ts`
- `npm run test:smoke` — opt-in live test against the active storefront (`api.ah.be` by default, or `api.ah.nl` with `APPIE_SITE=nl`) using an anonymous token. It adds/removes items on an anonymous shopping list. Not part of `npm test`/CI.
- `npm run dev` (stdio) / `npm run dev:http`; run compiled with `npm start` / `npm run start:http`.
- `npm run login` (Chrome-based; add `-- --manual` on headless hosts) and `npm run status` (starts a separate process, so it cannot report a running server's cache counters).
- CI order is `npm ci` → `npm run build` → `npm test` on Node 20 and 22. There is no lint, formatter, or separate typecheck script; don't invent one.

## Architecture

- `src/index.ts` is the entrypoint: CLI commands (`login`, `status`) are handled first; otherwise a stdio MCP server starts, or Streamable HTTP if the first arg is `http`, `--transport http`, or `MCP_TRANSPORT=http`.
- HTTP mode is not documented in the README but is implemented/tested in `src/http.ts`. Defaults: `127.0.0.1:3000`, path `/mcp`, health at `/healthz`. Config via `MCP_HTTP_HOST`, `MCP_HTTP_PORT`/`PORT`, `MCP_HTTP_PATH`, `MCP_HTTP_AUTH_TOKEN`, `MCP_HTTP_SESSION_IDLE_MS`, `MCP_HTTP_JSON_RESPONSE`, `MCP_HTTP_ALLOWED_HOSTS`, `MCP_HTTP_ALLOWED_ORIGINS`. The Dockerfile runs stdio; append `http` to the run command for HTTP.
- `AhClient` (`src/client.ts`) is the facade. Domain logic lives in `src/services/*.ts` and receives an `AhTransport`, not the client, so it is testable without auth/network. `src/tools/*.ts` only register MCP tools and delegate to `AhClient`.
- Two storefronts share one API: `src/site.ts` holds the `be` (default) and `nl` host/header/client-ID config. Site resolution is `--site` → `APPIE_SITE` → the `site` field in the token file → `be`; the resolved base URL feeds `AhClient`, auth and link building. Never hardcode `api.ah.nl`/`www.ah.nl`/`api.ah.be`/`www.ah.be` in new code — use the site config, and keep endpoints relative so they follow the active storefront.
- All upstream calls must go through `AhClient.request()`; that is the single auth, retry, and cache choke point.
- GraphQL operation documents live in `src/graphql-queries.ts`; payload normalization in `src/mappers.ts`; shared shapes in `src/types.ts`.
- The cache is process-wide (`getSharedCache()`) and allowlist-based (`src/cache-policy.ts`). An endpoint or GraphQL operation not listed is always fetched live. Do not cache personal state (profile, cart, shopping/favorite lists, receipt overview); writes invalidate the relevant namespace.
- Source is ESM (`"type": "module"`) with `moduleResolution: NodeNext`: every relative import in `.ts` must end in `.js` (e.g. `import { AhClient } from "./client.js"`).

## Adding or changing tools

- Tool names are `ah_snake_case`; input schemas use `zod` with `.describe()`; handlers are wrapped in `withJsonTool` from `src/tools/helpers.ts`.
- Annotations are asserted by tests: read tools `{ readOnlyHint: true }`; additive writes `{ readOnlyHint: false, destructiveHint: false }`; destructive writes `{ readOnlyHint: false, destructiveHint: true }`.
- Register tools in the matching `src/tools/<domain>.ts` and wire the registrar in `createServer` in `src/index.ts`.
- The 28-tool set is hardcoded in `test/server.test.ts`, `test/tools.test.ts`, and the `listTools()` assertion in `test/http.test.ts`; the README tool table also lists them. Adding/removing a tool requires updating all of these or tests fail.
- A new cacheable upstream route/GraphQL operation also needs an entry in `src/cache-policy.ts`, keyed by endpoint prefix or exact operation name.

## Tests

- Tests use `node:test` + `node:assert/strict`, with `globalThis.fetch` stubbed per file. New test files must match `test/*.test.ts`. The default storefront is `be`; files whose fixtures are Dutch set `APPIE_SITE=nl` so they do not depend on that default.
- Cache and token storage are process-global. In `beforeEach`: point `APPIE_TOKENS_FILE` at a temp directory (or call `setTokenStore(new MemoryTokenStore(...))`), call `resetSharedCache()`, and `clearAnonymousTokenCache()` when anonymous tokens are involved. Restore `fetch`, env vars, and the token store in `afterEach`.
- Never let tests read or write the real `~/.config/appie-mcp/tokens.json`; the token path resolves there by default.
- Token path precedence: `APPIE_TOKENS_FILE` (legacy `AH_TOKENS_FILE`) → `/data/tokens.json` → `~/.config/appie-mcp/tokens.json` → existing project/cwd `tokens.json`. Token files are gitignored.
- Login uses `playwright-extra` with stealth and a persistent browser profile; `APPIE_HEADLESS=true` (or `CI=true`) forces headless. Do not exercise login in unit tests.

## Gotchas

- `dist/` is gitignored build output; never edit it by hand.
- Without stored tokens the server works anonymously; an anonymous token is minted once per process. `APPIE_MCP_CACHE=off` disables the cache; `APPIE_MCP_CACHE_MAX_ENTRIES` caps it (default 500).
- Tokens are bound to a storefront (`tokens.site`). A token file for the other site is treated as anonymous, not sent cross-site; a token file without `site` predates BE support and counts as `nl`. `ah.be` has no online-order cart (use the shopping list) and its store search only returns Dutch stores.
- `dotenv` loads a local `.env` automatically at startup.
- README claims can lag the code (e.g. HTTP mode, tool details); prefer `src/`, tests, and `package.json` scripts as truth.
- No checkout or payment flow exists and it should stay human-in-the-loop.
