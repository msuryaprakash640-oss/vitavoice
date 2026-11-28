import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

const publicPages = [
  ["/", "/"],
  ["/dashboard", "/_shell/dashboard"],
  ["/food", "/_shell/food"],
  ["/exercise", "/_shell/exercise"],
  ["/recommendations", "/_shell/recommendations"],
  ["/history", "/_shell/history"],
  ["/analytics", "/_shell/analytics"],
  ["/settings", "/_shell/settings"],
] as const;

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each(publicPages)("exposes %s without an authentication gate", (path, routeId) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes(path);
    expect(matches.at(-1)?.routeId).toBe(routeId);
  });

  it("does not provide the removed /auth page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/auth").at(-1)?.routeId).toBe(rootRouteId);
  });
});
