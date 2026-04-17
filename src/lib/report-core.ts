export const SCHEMA_VERSION = "1.0.0";

const CATEGORY_ORDER: Record<string, number> = {
  security: 0,
  architecture: 1,
  maintainability: 2,
};
const SEVERITY_ORDER: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};
const PRIORITY_ORDER: Record<string, number> = { p0: 0, p1: 1, p2: 2, p3: 3 };

function hash(input: string): string {
  const str = String(input || "");
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
  }
  return (h >>> 0).toString(16);
}

function toArray<T>(value: T[] | undefined | null): T[] {
  return Array.isArray(value) ? value : [];
}

function toPathArray(
  value: Array<string | { file?: string; path?: string; name?: string }> | undefined
): string[] {
  return toArray(value)
    .map((v) => {
      if (typeof v === "string") return v;
      if (v && typeof v === "object") return v.file || v.path || v.name || "";
      return "";
    })
    .filter(Boolean);
}

export function normalizeSeverity(
  raw: string
): "critical" | "high" | "medium" | "low" | "info" {
  const v = String(raw || "").toLowerCase();
  if (
    v === "critical" ||
    v === "high" ||
    v === "medium" ||
    v === "low" ||
    v === "info"
  )
    return v;
  if (v === "warning") return "medium";
  if (v === "error") return "high";
  return "info";
}

export function normalizePriority(
  severity: string
): "p0" | "p1" | "p2" | "p3" {
  const s = normalizeSeverity(severity);
  if (s === "critical") return "p0";
  if (s === "high") return "p1";
  if (s === "medium") return "p2";
  return "p3";
}

function healthGrade(score: number): string {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

function stableId(prefix: string, parts: (string | number | undefined)[]): string {
  return prefix + "_" + hash(parts.join("|")).slice(0, 12);
}

export interface RawReport {
  repository: string;
  analyzedAt: string;
  codeflowVersion: string;
  summary: {
    healthScore: number;
    healthGrade: string;
    totalFiles: number;
    totalFunctions: number;
    totalConnections: number;
    linesOfCode: number;
    unusedFunctions: number;
    securityIssues: number;
    patterns: number;
    duplicates: number;
    layerViolations: number;
    highSecurityIssues: number;
  };
  files: Array<{
    path: string;
    name: string;
    folder: string;
    layer: string;
    lines: number;
    churn: number;
    isCode: boolean;
    functions: Array<{
      name: string;
      line: number;
      internalCalls?: number;
      externalCalls?: number;
      totalCalls?: number;
      isUnused?: boolean;
      isExported?: boolean;
      isClassMethod?: boolean;
      isTopLevel?: boolean;
      type?: string;
      callers?: Array<{ file: string; name: string; count: number }>;
      code?: string;
    }>;
    functionCount: number;
  }>;
  unusedFunctions: Array<{
    name: string;
    file: string;
    folder?: string;
    line: number;
    codeLines?: number;
    code?: string;
    extension?: string;
  }>;
  dependencies: Array<{
    from: string;
    to: string;
    function?: string;
    callCount: number;
  }>;
  architectureIssues: Array<{
    type: string;
    title: string;
    description?: string;
    affectedFiles?: string[];
    affectedItems?: unknown[];
  }>;
  patterns: Array<{
    name: string;
    description?: string;
    isAntiPattern?: boolean;
    severity?: string;
    icon?: string;
    files?: Array<string | { path?: string; name?: string }>;
    fileDetails?: unknown[];
    metrics?: Record<string, unknown>;
  }>;
  securityIssues: Array<{
    severity: string;
    title: string;
    description?: string;
    file?: string;
    path?: string;
    line?: number;
    code?: string;
  }>;
  duplicates: Array<{
    type: string;
    name?: string;
    files?: Array<string | { file?: string; path?: string }>;
    suggestion?: string;
  }>;
  layerViolations: Array<{
    from: string;
    to: string;
    fromLayer?: string;
    toLayer?: string;
    fn?: string;
    suggestion?: string;
  }>;
  suggestions: Array<{
    priority?: string;
    title?: string;
    desc?: string;
    action?: string;
    impact?: string;
  }>;
  languageBreakdown?: Array<{ ext: string; lines: number; pct: number }>;
  folderStructure?: string[];
  functionStatistics?: Array<{
    name: string;
    file: string;
    folder?: string;
    line: number;
    internalCalls?: number;
    externalCalls?: number;
    totalCalls?: number;
    isExported?: boolean;
    isClassMethod?: boolean;
    isTopLevel?: boolean;
    type?: string;
    callers?: Array<{ file: string; name: string; count: number }>;
    code?: string;
  }>;
}

export interface Finding {
  id: string;
  category: string;
  subtype: string;
  severity: string;
  priority: string;
  title: string;
  description: string;
  targetFiles: string[];
  payload?: unknown;
}

export interface NormalizedReport {
  schemaVersion: string;
  reportId: string;
  generatedAt: string;
  repository: string;
  summary: RawReport["summary"];
  findings: {
    architecture: Finding[];
    security: Finding[];
    deadCode: Finding[];
    duplicates: Finding[];
    layerViolations: Finding[];
    all: Finding[];
  };
  suggestions: Array<{
    id: string;
    severity: string;
    priority: string;
    title: string;
    description: string;
    action: string;
    impact: string;
  }>;
  rawReport: RawReport;
}

export function normalizeReport(rawReport: RawReport): NormalizedReport {
  if (!rawReport) throw new Error("raw report is required");

  const reportId = stableId("report", [
    rawReport.repository,
    rawReport.analyzedAt,
    rawReport.codeflowVersion,
    rawReport.summary?.totalFiles,
  ]);

  const architecture: Finding[] = toArray(rawReport.architectureIssues).map(
    (i, idx) => {
      const severity = normalizeSeverity(
        i.type === "critical" ? "high" : i.type || "medium"
      );
      return {
        id: stableId("arch", [i.title, idx, rawReport.repository]),
        category: "architecture",
        subtype: "architecture_issue",
        severity,
        priority: normalizePriority(severity),
        title: i.title,
        description: i.description || "",
        targetFiles: toPathArray(i.affectedFiles),
        payload: i,
      };
    }
  );

  const security: Finding[] = toArray(rawReport.securityIssues).map((s, idx) => {
    const severity = normalizeSeverity(s.severity || "medium");
    return {
      id: stableId("sec", [s.title, s.path, String(s.line), String(idx)]),
      category: "security",
      subtype: "security_issue",
      severity,
      priority: normalizePriority(severity),
      title: s.title,
      description: s.description || "",
      targetFiles: toPathArray([s.path || s.file]),
      payload: s,
    };
  });

  const deadCode: Finding[] = toArray(rawReport.unusedFunctions).map(
    (fn, idx) => {
      const severity = "low";
      return {
        id: stableId("dead", [fn.name, fn.file, String(fn.line), String(idx)]),
        category: "maintainability",
        subtype: "unused_function",
        severity,
        priority: normalizePriority(severity),
        title: "Unused function: " + fn.name,
        description: "Function appears unreferenced and may be dead code.",
        targetFiles: toPathArray([fn.file]),
        payload: fn,
      };
    }
  );

  const duplicates: Finding[] = toArray(rawReport.duplicates).map((d, idx) => {
    const severity = normalizeSeverity(d.type === "code" ? "medium" : "low");
    return {
      id: stableId("dup", [d.type, d.name, String(idx)]),
      category: "maintainability",
      subtype: d.type === "code" ? "duplicate_code" : "duplicate_name",
      severity,
      priority: normalizePriority(severity),
      title:
        d.type === "code"
          ? "Duplicate code block"
          : "Duplicate function name: " + (d.name || "unknown"),
      description: d.suggestion || "Duplicate implementation detected.",
      targetFiles: toPathArray(d.files),
      payload: d,
    };
  });

  const layerViolations: Finding[] = toArray(rawReport.layerViolations).map(
    (v, idx) => {
      const severity = "high";
      return {
        id: stableId("layer", [v.from, v.to, v.fn, String(idx)]),
        category: "architecture",
        subtype: "layer_violation",
        severity,
        priority: normalizePriority(severity),
        title:
          "Layer violation: " +
          (v.fromLayer || "unknown") +
          " -> " +
          (v.toLayer || "unknown"),
        description: v.suggestion || "Lower layer imports a higher layer.",
        targetFiles: toPathArray([v.from, v.to]),
        payload: v,
      };
    }
  );

  const suggestions = toArray(rawReport.suggestions).map((s, idx) => {
    const severity = normalizeSeverity(
      s.priority === "high" ? "high" : s.priority === "medium" ? "medium" : "low"
    );
    return {
      id: stableId("sug", [s.title, s.action, String(idx)]),
      severity,
      priority: normalizePriority(severity),
      title: s.title || "Suggestion",
      description: s.desc || "",
      action: s.action || "",
      impact: s.impact || "",
    };
  });

  const allFindings = [
    ...security,
    ...architecture,
    ...layerViolations,
    ...duplicates,
    ...deadCode,
  ].sort((a, b) => {
    if (CATEGORY_ORDER[a.category] !== CATEGORY_ORDER[b.category])
      return CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
    if (SEVERITY_ORDER[a.severity] !== SEVERITY_ORDER[b.severity])
      return SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (PRIORITY_ORDER[a.priority] !== PRIORITY_ORDER[b.priority])
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    return a.id.localeCompare(b.id);
  });

  return {
    schemaVersion: SCHEMA_VERSION,
    reportId,
    generatedAt: rawReport.analyzedAt || new Date().toISOString(),
    repository: rawReport.repository,
    summary: rawReport.summary || ({} as RawReport["summary"]),
    findings: {
      architecture,
      security,
      deadCode,
      duplicates,
      layerViolations,
      all: allFindings,
    },
    suggestions,
    rawReport,
  };
}

export interface WorkflowTask {
  id: string;
  findingId: string;
  order: number;
  category: string;
  priority: string;
  severity: string;
  title: string;
  targetFiles: string[];
  rationale: string;
  acceptanceCriteria: string[];
  risk: string;
  dependsOn: string[];
}

export interface Workflow {
  schemaVersion: string;
  reportId: string;
  repository: string;
  generatedAt: string;
  strategy: string[];
  tasks: WorkflowTask[];
}

export function buildWorkflow(normalized: NormalizedReport): Workflow {
  const tasks: WorkflowTask[] = normalized.findings.all.map((finding, index) => {
    const targetFiles = Array.isArray(finding.targetFiles)
      ? finding.targetFiles
      : [];
    const baseCriteria = [
      `Update ${targetFiles[0] || "affected files"} to resolve ${finding.title.toLowerCase()}.`,
      "Add or update tests that validate the fix.",
      "Ensure no regression in existing report metrics for this finding category.",
    ];
    return {
      id: stableId("task", [normalized.reportId, finding.id, index]),
      findingId: finding.id,
      order: index + 1,
      category: finding.category,
      priority: finding.priority,
      severity: finding.severity,
      title: "Remediate: " + finding.title,
      targetFiles,
      rationale:
        finding.description ||
        "Automated remediation task generated from report findings.",
      acceptanceCriteria: baseCriteria,
      risk:
        finding.severity === "critical" || finding.severity === "high"
          ? "high"
          : finding.severity === "medium"
            ? "medium"
            : "low",
      dependsOn: [],
    };
  });

  const previousByCategory: Record<string, WorkflowTask> = {};
  tasks.forEach((task) => {
    const prev = previousByCategory[task.category];
    if (prev) task.dependsOn.push(prev.id);
    previousByCategory[task.category] = task;
  });

  return {
    schemaVersion: SCHEMA_VERSION,
    reportId: normalized.reportId,
    repository: normalized.repository,
    generatedAt: new Date().toISOString(),
    strategy: ["security", "architecture", "maintainability"],
    tasks,
  };
}

export function compactAgentView(normalized: NormalizedReport) {
  return {
    schemaVersion: SCHEMA_VERSION,
    reportId: normalized.reportId,
    repository: normalized.repository,
    generatedAt: normalized.generatedAt,
    summary: {
      healthScore: normalized.summary.healthScore,
      healthGrade: normalized.summary.healthGrade,
      totalFindings: normalized.findings.all.length,
      securityFindings: normalized.findings.security.length,
      architectureFindings: normalized.findings.architecture.length,
      maintainabilityFindings:
        normalized.findings.deadCode.length +
        normalized.findings.duplicates.length,
    },
    topFindings: normalized.findings.all.slice(0, 25).map((f) => ({
      id: f.id,
      category: f.category,
      severity: f.severity,
      priority: f.priority,
      title: f.title,
      targetFiles: f.targetFiles,
    })),
    suggestions: normalized.suggestions.slice(0, 20),
  };
}
