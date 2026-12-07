# The calendar server of the household agent (README.md): google-calendar-mcp
# by nspady, built from the source of one upstream release at its commit, and
# served over Streamable HTTP. No key, no token and no calendar ID is in the
# image: tnwks-ops mounts the key of the service account at run time and names
# it in GOOGLE_SERVICE_ACCOUNT_KEY. The design is effort 0014 in tnwks-coe.

# The upstream release. Renovate moves both lines on a new release
# (.github/renovate.json5); the build fetches the commit, not the tag.
# renovate: datasource=github-tags depName=nspady/google-calendar-mcp
ARG UPSTREAM_VERSION=v2.8.1
ARG UPSTREAM_COMMIT=29a7090d17175745c2b3a9aa10d0ff464432f3ca

FROM docker.io/library/node:24.22.3-trixie-slim@sha256:4d00acb4bcc42c454c4eb801526f7ad7f772ea3bd4fd168c5cc2e384abcbb9d4 AS build
ARG UPSTREAM_COMMIT
ADD https://github.com/nspady/google-calendar-mcp.git#${UPSTREAM_COMMIT} /src
WORKDIR /src
# Exact versions and integrity hashes from the upstream lock file, and no
# install script (esbuild takes its binary from its platform package). Then the
# esbuild bundle of upstream, and only the production packages stay.
RUN npm ci --ignore-scripts --no-audit --no-fund \
 && node scripts/build.js \
 && npm prune --omit=dev --ignore-scripts --no-audit --no-fund \
 && npm cache clean --force && rm -rf /root/.npm

FROM docker.io/library/node:24.22.3-trixie-slim@sha256:4d00acb4bcc42c454c4eb801526f7ad7f772ea3bd4fd168c5cc2e384abcbb9d4

ARG VERSION=dev
ARG REVISION=unknown
ARG UPSTREAM_VERSION

LABEL org.opencontainers.image.title="tnwks-calendar-mcp" \
      org.opencontainers.image.description="google-calendar-mcp ${UPSTREAM_VERSION} over Streamable HTTP, with the tools of the household calendar route" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${REVISION}"

WORKDIR /app
# The server reads its version from package.json next to build/.
COPY --from=build /src/package.json ./
COPY --from=build /src/node_modules/ ./node_modules/
COPY --from=build /src/build/ ./build/

# HTTP mode on port 3000. HOST stays at the upstream default 127.0.0.1: the
# Deployment sets it. ENABLED_TOOLS repeats the tool rule of the gateway route
# (test/tools.mjs): a tool that a new release adds stays off until a change in
# git names it. The root file system can be read-only: HOME is /tmp.
ENV NODE_ENV=production \
    HOME=/tmp \
    TRANSPORT=http \
    PORT=3000 \
    ENABLED_TOOLS=list-events,search-events,get-event,get-current-time,list-colors,create-event,update-event,delete-event
USER 1000:1000
EXPOSE 3000
# No entrypoint script of the base image: node starts the server itself, and
# no shell runs at a start.
ENTRYPOINT []
CMD ["node", "build/index.js"]
