import { json } from "@tanstack/react-start";
import { createAPIFileRoute } from "@tanstack/react-start/api";
import { buildSchema } from "~/lib/agent-contract";

export const APIRoute = createAPIFileRoute("/api/v2/schema")({
  GET: async () => {
    return json(buildSchema());
  },
});
