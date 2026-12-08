# tnwks-calendar-mcp

The calendar server image of the household agent:
[google-calendar-mcp](https://github.com/nspady/google-calendar-mcp) by nspady,
built from the source of upstream release v2.8.1 at its commit, and served over
MCP Streamable HTTP with 8 tools. It acts as a Google service account, which
reaches only the calendars an adult shares with it. tnwks-ops runs one pod of
it in agents-household, behind the gateway route `household-calendar`. The
design is effort 0014 in tnwks-coe (Design Doc 4.1 and 4.3).

## The contract

- Image: `ghcr.io/it3e/tnwks-calendar-mcp:<version>`, public. A release tag
  pushes it; there is no `:latest` and no `:main`. tnwks-ops pins it by
  digest.
- HTTP mode (`TRANSPORT=http`) on port 3000. MCP is at `/mcp` (upstream
  serves MCP on each path that is not one of its web routes), and
  `GET /health` answers probes.
- `HOST` stays at the upstream default, `127.0.0.1`; the Deployment sets it.
  The HTTP mode has no client authentication, so only the gateway pods may
  reach the port (the network policy in tnwks-ops).
- `GOOGLE_SERVICE_ACCOUNT_KEY`: the path of the JSON key of the service
  account, mounted read only from a Secret. The server does not start without
  a key.
- `ENABLED_TOOLS` is set in the image: `list-events`, `search-events`,
  `get-event`, `get-current-time`, `list-colors`, `create-event`,
  `update-event` and `delete-event`, the tools of the gateway route. A tool
  that a new release adds stays off until a change here names it.
- Upstream registers `manage-accounts` outside that filter, so `tools/list`
  shows it too. With a service account key it refuses `add` and `remove`,
  and the gateway route does not allow it.
- uid 1000, and the root file system can be read-only: the server writes
  only in `/tmp` (`HOME=/tmp`).

## What is in it

- The build stage fetches the upstream source by commit (`ADD` of the git
  repository at `UPSTREAM_COMMIT`), runs `npm ci` from the upstream lock file
  with no install script, bundles the server with the esbuild script of
  upstream, and keeps only the production packages.
- The final stage has `package.json`, `build/` and the production
  `node_modules/` of the build stage on the same Node base image. Node starts
  the server itself: `node build/index.js`, no shell.
- Both base images are pinned by digest. No code of this repository goes in
  the image.

## The pins and their updates

- `UPSTREAM_VERSION` and `UPSTREAM_COMMIT` in the Dockerfile pin the
  upstream release. The custom manager in `.github/renovate.json5` reads
  them, and Renovate opens one PR for a new release with the new tag and its
  commit. It waits 7 days and never merges by itself.
- Before such a PR merges, read the upstream changes between the two
  commits, above all the tool list (`src/tools/registry.ts`), the tool
  filter and the auth code. A new tool stays off; a changed tool needs a look
  at the refusals of the gateway route in tnwks-ops.
- The Node base image, the dev tools and the workflows follow the presets of
  iT3E/github-workflows.

## Tests

- `npm test`: the Dockerfile pins each base image by digest and the upstream
  source by commit, runs as uid 1000 in HTTP mode, and names the tools of
  `test/tools.mjs` in `ENABLED_TOOLS`.
- `bin/image-test <image ref>`: starts the image as the cluster runs it (no
  network, read-only root, uid 1000) with a key of a service account that
  does not exist, lists the tools over MCP, and checks them against
  `test/tools.mjs`. It needs Docker only, and makes no Google call. CI runs
  it on each build before a push.

## Workflow

This repo follows the app-repo standard in
[iT3E/app-repo-template](https://github.com/iT3E/app-repo-template), with
CI from [iT3E/github-workflows](https://github.com/iT3E/github-workflows);
`AGENTS.md` has the short version.

- Changes go through PRs, never straight to `main`. Merge only when every
  check is green (`gh-merge-safe.sh <pr> iT3E/tnwks-calendar-mcp`).
- `task precommit:init` installs the hooks: betterleaks, the privacy
  denylist (staged files, git identity, commit message) and prettier (after `npm ci`).
- Each PR adds a Changie fragment (`changie new`) or carries the
  `skip-changelog` label. Merging fragments cuts a release (`vX.Y.Z` tag,
  GitHub Release, image `:X.Y.Z`).
- Renovate keeps dependencies current. Patch, digest and non-0.x minor
  updates merge themselves once CI is green; majors wait for review on the
  Renovate Dashboard issue. Template releases arrive as their own
  `renovate/template` PRs.
