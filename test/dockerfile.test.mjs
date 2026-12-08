// Checks of the Dockerfile that need no Docker: the pins and the tool list.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ENABLED_TOOLS } from "./tools.mjs";

const dockerfile = readFileSync(new URL("../Dockerfile", import.meta.url), "utf8");

test("each base image is pinned by digest", () => {
  const froms = dockerfile.split("\n").filter((line) => line.startsWith("FROM "));
  assert.equal(froms.length, 2);
  for (const line of froms) assert.match(line, /@sha256:[0-9a-f]{64}( |$)/);
});

test("the upstream source is pinned by commit", () => {
  assert.match(dockerfile, /^ARG UPSTREAM_VERSION=v\d+\.\d+\.\d+$/m);
  assert.match(dockerfile, /^ARG UPSTREAM_COMMIT=[0-9a-f]{40}$/m);
  assert.match(dockerfile, /^ADD https:\/\/github\.com\/nspady\/google-calendar-mcp\.git#\$\{UPSTREAM_COMMIT\} /m);
});

test("ENABLED_TOOLS names the 8 tools of the route", () => {
  const match = dockerfile.match(/ENABLED_TOOLS=(\S+)/);
  assert.ok(match);
  assert.deepEqual(match[1].split(","), ENABLED_TOOLS);
  assert.equal(ENABLED_TOOLS.length, 8);
});

test("the server runs in HTTP mode as a user that is not root", () => {
  assert.match(dockerfile, /^ {4}TRANSPORT=http \\$/m);
  assert.match(dockerfile, /^USER 1000:1000$/m);
});
