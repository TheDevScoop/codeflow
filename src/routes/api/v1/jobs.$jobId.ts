import { json } from "@tanstack/react-start";
import { createAPIFileRoute } from "@tanstack/react-start/api";
import { jobStore } from "~/lib/job-store";

export const APIRoute = createAPIFileRoute("/api/v1/jobs/$jobId")({
  GET: async ({ params }) => {
    const { jobId } = params;

    const job = jobStore.get(jobId);
    if (!job) {
      return json({ error: "Job not found" }, { status: 404 });
    }

    return json({
      id: job.id,
      status: job.status,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      error: job.error,
      result: job.result,
    });
  },
});
