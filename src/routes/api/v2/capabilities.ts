import { json } from "@tanstack/react-start";
import { createAPIFileRoute } from "@tanstack/react-start/api";
import { buildCapabilities } from "~/lib/agent-contract";

export const APIRoute = createAPIFileRoute("/api/v2/capabilities")({
  GET: async () => {
    return json(buildCapabilities());
  },
});
