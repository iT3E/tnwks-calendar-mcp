// The 8 tools of the gateway route household-calendar (Design Doc of effort
// 0014 in tnwks-coe, section 4.1.1). ENABLED_TOOLS in the Dockerfile names the
// same tools in the same order: test/dockerfile.test.mjs checks it, and
// bin/image-test checks that tools/list of the image shows them.
export const ENABLED_TOOLS = [
  "list-events",
  "search-events",
  "get-event",
  "get-current-time",
  "list-colors",
  "create-event",
  "update-event",
  "delete-event",
];

// Upstream registers manage-accounts outside the ENABLED_TOOLS filter
// (src/server.ts at v2.8.1). With a service account key it refuses add and
// remove, and the gateway route does not allow it.
export const ALWAYS_ON = ["manage-accounts"];
