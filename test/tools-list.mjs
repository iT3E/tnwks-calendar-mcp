// List the tools of the server over MCP Streamable HTTP and check them against
// test/tools.mjs. bin/image-test runs it in the network namespace of the server
// container, so it reaches 127.0.0.1:3000 and nothing else.
import { ALWAYS_ON, ENABLED_TOOLS } from "./tools.mjs";

const base = process.env.MCP_URL ?? "http://127.0.0.1:3000";
const headers = { "content-type": "application/json", accept: "application/json, text/event-stream" };

async function waitForHealth() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${base}/health`);
      if (res.ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("the server did not answer /health in 30 s");
}

// A response is one JSON message or a stream of server-sent events.
function parse(type, text) {
  if (!type.includes("text/event-stream")) return [JSON.parse(text)];
  const messages = [];
  for (const line of text.split("\n")) {
    if (line.startsWith("data:")) messages.push(JSON.parse(line.slice(5)));
  }
  return messages;
}

async function post(body, session) {
  const res = await fetch(`${base}/mcp`, {
    method: "POST",
    headers: session ? { ...headers, "mcp-session-id": session } : headers,
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${body.method}: HTTP ${res.status}: ${text}`);
  const type = res.headers.get("content-type") ?? "";
  const messages = text ? parse(type, text) : [];
  return { session: res.headers.get("mcp-session-id"), messages };
}

function result(messages, id) {
  const message = messages.find((m) => m.id === id);
  if (!message) throw new Error(`no answer to request ${id}`);
  if (message.error) throw new Error(`request ${id}: ${message.error.message}`);
  return message.result;
}

await waitForHealth();
const init = await post({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "image-test", version: "1" } },
});
const session = init.session;
if (!session) throw new Error("initialize returned no mcp-session-id");
result(init.messages, 1);
await post({ jsonrpc: "2.0", method: "notifications/initialized" }, session);

const names = [];
let cursor;
for (let id = 2; id < 20; id++) {
  const params = cursor ? { cursor } : {};
  const res = await post({ jsonrpc: "2.0", id, method: "tools/list", params }, session);
  const page = result(res.messages, id);
  for (const tool of page.tools) names.push(tool.name);
  cursor = page.nextCursor;
  if (!cursor) break;
}
console.log(`tools/list: ${names.join(", ")}`);

const missing = ENABLED_TOOLS.filter((name) => !names.includes(name));
const extra = names.filter((name) => !ENABLED_TOOLS.includes(name) && !ALWAYS_ON.includes(name));
if (missing.length > 0) throw new Error(`missing tools: ${missing.join(", ")}`);
if (extra.length > 0) throw new Error(`tools that ENABLED_TOOLS does not name: ${extra.join(", ")}`);
if (process.env.ENABLED_TOOLS !== ENABLED_TOOLS.join(",")) {
  throw new Error(`ENABLED_TOOLS of the image is not test/tools.mjs: ${process.env.ENABLED_TOOLS}`);
}
console.log(`ok: the ${ENABLED_TOOLS.length} tools of ENABLED_TOOLS, in HTTP mode`);
