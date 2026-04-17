import { json } from "@tanstack/react-start";
import { createAPIFileRoute } from "@tanstack/react-start/api";
import { jobStore } from "~/lib/job-store";
import {
  buildHotspots,
  parsePagination,
  applyPagination,
  type Job,
} from "~/lib/agent-contract";

export const APIRoute = createAPIFileRoute("/api/v2/agent/$jobId/hotspots")({
  GET: async ({ request, params }) => {
    const { jobId } = params;
    const job = jobStore.get(jobId);

    if (!job) {
      return json({ error: "Job not found" }, { status: 404 });
    }

    if (job.status !== "complete" || !job.result) {
      return json(
        { error: "Job not complete or has no results" },
        { status: 400 }
      );
    }

    const url = new URL(request.url);
    const pagination = parsePagination(url.searchParams);
    const hotspots = buildHotspots({ id: job.id, result: job.result } as Job);
    const paginated = applyPagination(hotspots, pagination);

    return json({
      hotspots: paginated.items,
      pageInfo: paginated.pageInfo,
    });
  },
});
