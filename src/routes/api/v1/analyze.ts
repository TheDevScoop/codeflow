import { json } from "@tanstack/react-start";
import { createAPIFileRoute } from "@tanstack/react-start/api";
import { analyzeFiles } from "~/lib/analyzer";
import { normalizeReport, buildWorkflow } from "~/lib/report-core";
import { jobStore } from "~/lib/job-store";
import { fetchRepoFiles, isValidTokenFormat } from "~/lib/github-client";

export const APIRoute = createAPIFileRoute("/api/v1/analyze")({
  POST: async ({ request }) => {
    try {
      const body = await request.json();
      const { owner, repo, token, files, maxFiles, maxFileBytes } = body;

      // Validate input
      if (!files && (!owner || !repo)) {
        return json(
          { error: "Either 'files' array or 'owner' and 'repo' are required" },
          { status: 400 }
        );
      }

      if (token && !isValidTokenFormat(token)) {
        return json({ error: "Invalid GitHub token format" }, { status: 400 });
      }

      let analysisInput;

      if (files && Array.isArray(files)) {
        // Local file analysis
        analysisInput = {
          repository: "local",
          files,
        };
      } else {
        // GitHub repo analysis
        const repoData = await fetchRepoFiles(owner, repo, {
          token,
          maxFiles: maxFiles || 200,
          maxFileBytes: maxFileBytes || 120000,
        });
        analysisInput = {
          repository: repoData.repository,
          files: repoData.files,
        };
      }

      // Create a job
      const job = jobStore.create(analysisInput);

      // Update job to processing
      jobStore.update(job.id, { status: "processing" });

      try {
        // Run the analysis
        const rawReport = analyzeFiles(analysisInput, {
          maxFiles: maxFiles || 300,
          maxFileBytes: maxFileBytes || 200000,
        });

        // Normalize and create workflow
        const normalizedReport = normalizeReport(rawReport);
        const workflow = buildWorkflow(normalizedReport);

        // Update job with results
        jobStore.update(job.id, {
          status: "complete",
          result: {
            normalizedReport,
            workflow,
            analysisWarnings: [],
          },
        });

        return json({
          jobId: job.id,
          status: "complete",
          report: normalizedReport,
          workflow,
        });
      } catch (analysisError) {
        jobStore.update(job.id, {
          status: "failed",
          error:
            analysisError instanceof Error
              ? analysisError.message
              : "Analysis failed",
        });
        throw analysisError;
      }
    } catch (error) {
      console.error("[v0] Analysis error:", error);
      return json(
        {
          error: error instanceof Error ? error.message : "Analysis failed",
        },
        { status: 500 }
      );
    }
  },
});
