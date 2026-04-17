export interface FetchRepoOptions {
  token?: string;
  maxFiles?: number;
  maxFileBytes?: number;
  includeExtensions?: string[] | null;
}

export interface RepoFile {
  path: string;
  content: string;
}

export interface FetchRepoResult {
  repository: string;
  defaultBranch: string;
  files: RepoFile[];
  sourceMeta: {
    candidateFiles: number;
    fetchedFiles: number;
    skippedByMaxFiles: number;
    skippedByMaxFileBytes: number;
    truncatedByBytes: number;
  };
}

interface GitHubError extends Error {
  statusCode?: number;
}

export function isValidTokenFormat(token?: string): boolean {
  if (!token) return true;
  return /^(ghp_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+)$/.test(token);
}

async function requestJson<T>(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
  } = {}
): Promise<T> {
  const method = options.method || "GET";
  const headers: Record<string, string> = {
    "User-Agent": "codeflow-agent-api",
    Accept: "application/vnd.github+json",
    ...options.headers,
  };

  const response = await fetch(url, {
    method,
    headers,
  });

  if (!response.ok) {
    let message = `GitHub API request failed with status ${response.status}`;
    try {
      const data = await response.json();
      if (data?.message) message = data.message;
    } catch {
      // ignore parse error
    }
    const error: GitHubError = new Error(message);
    error.statusCode = response.status;
    throw error;
  }

  return response.json();
}

async function withRetry<T>(
  run: () => Promise<T>,
  retries = 2
): Promise<T> {
  let lastError: Error | undefined;
  for (let i = 0; i <= retries; i += 1) {
    try {
      return await run();
    } catch (err) {
      lastError = err as Error;
      const status = (err as GitHubError)?.statusCode;
      const retryable = status === 403 || status === 429 || (status && status >= 500);
      if (!retryable || i === retries) break;
      await new Promise((resolve) => setTimeout(resolve, (i + 1) * 300));
    }
  }
  throw lastError;
}

function createHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function fetchRepoFiles(
  owner: string,
  repo: string,
  options: FetchRepoOptions = {}
): Promise<FetchRepoResult> {
  const token = options.token || "";
  const maxFiles = Math.max(1, Math.min(500, options.maxFiles || 200));
  const maxFileBytes = Math.max(
    1024,
    Math.min(250000, options.maxFileBytes || 120000)
  );
  const includeExtensions = options.includeExtensions || null;

  if (!owner || !repo) throw new Error("owner and repo are required");
  if (!isValidTokenFormat(token)) {
    const err: GitHubError = new Error("Invalid GitHub token format.");
    err.statusCode = 400;
    throw err;
  }

  const headers = createHeaders(token);

  interface RepoInfo {
    default_branch: string;
  }

  interface TreeNode {
    type: string;
    path: string;
    sha: string;
    size: number;
  }

  interface TreeResponse {
    tree: TreeNode[];
  }

  interface BlobResponse {
    content: string;
  }

  const repoInfo = await withRetry(() =>
    requestJson<RepoInfo>(`https://api.github.com/repos/${owner}/${repo}`, {
      headers,
    })
  );

  const tree = await withRetry(() =>
    requestJson<TreeResponse>(
      `https://api.github.com/repos/${owner}/${repo}/git/trees/${repoInfo.default_branch}?recursive=1`,
      { headers }
    )
  );

  const blobs = (Array.isArray(tree.tree) ? tree.tree : [])
    .filter((node) => node.type === "blob")
    .filter(
      (node) =>
        !node.path.includes("node_modules/") &&
        !node.path.includes(".git/") &&
        !node.path.includes("dist/")
    )
    .filter((node) => node.size <= maxFileBytes)
    .filter(
      (node) =>
        !includeExtensions ||
        includeExtensions.some((ext) => node.path.endsWith(ext))
    )
    .slice(0, maxFiles);

  const candidateBlobCount = (Array.isArray(tree.tree) ? tree.tree : [])
    .filter((node) => node.type === "blob")
    .filter(
      (node) =>
        !node.path.includes("node_modules/") &&
        !node.path.includes(".git/") &&
        !node.path.includes("dist/")
    ).length;

  const files: RepoFile[] = [];
  let truncatedByBytes = 0;

  for (let i = 0; i < blobs.length; i += 1) {
    const blob = blobs[i];
    const blobData = await withRetry(() =>
      requestJson<BlobResponse>(
        `https://api.github.com/repos/${owner}/${repo}/git/blobs/${blob.sha}`,
        { headers }
      )
    );
    const content =
      blobData && blobData.content
        ? Buffer.from(blobData.content, "base64").toString("utf8")
        : "";
    if (content.length > maxFileBytes) truncatedByBytes += 1;
    files.push({ path: blob.path, content: content.slice(0, maxFileBytes) });
  }

  return {
    repository: `${owner}/${repo}`,
    defaultBranch: repoInfo.default_branch,
    files,
    sourceMeta: {
      candidateFiles: candidateBlobCount,
      fetchedFiles: files.length,
      skippedByMaxFiles: Math.max(0, candidateBlobCount - files.length),
      skippedByMaxFileBytes: Math.max(0, candidateBlobCount - blobs.length),
      truncatedByBytes,
    },
  };
}
