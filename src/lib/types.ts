export interface FileNode {
  path: string;
  name: string;
  folder: string;
  layer: string;
  lines: number;
  churn: number;
  isCode: boolean;
  functions: FunctionNode[];
  functionCount: number;
}

export interface FunctionNode {
  name: string;
  line: number;
  code?: string;
  internalCalls?: number;
  externalCalls?: number;
  totalCalls?: number;
  isUnused?: boolean;
  isExported?: boolean;
  isClassMethod?: boolean;
  isTopLevel?: boolean;
  type?: string;
  callers?: Array<{ file: string; name: string; count: number }>;
}

export interface Connection {
  source: string | { id: string };
  target: string | { id: string };
  fn?: string;
  count?: number;
}

export interface SecurityIssue {
  severity: "high" | "medium" | "low";
  title: string;
  description?: string;
  file: string;
  path: string;
  line: number;
  code?: string;
}

export interface ArchitectureIssue {
  type: string;
  title: string;
  description?: string;
  affectedFiles?: string[];
  affectedItems?: unknown[];
}

export interface Pattern {
  name: string;
  description?: string;
  isAntiPattern?: boolean;
  severity?: string;
  icon?: string;
  files?: string[];
}

export interface AnalysisData {
  stats: {
    files: number;
    functions: number;
    connections: number;
    loc: number;
    dead: number;
    security: number;
    duplicates: number;
    violations: number;
    languages: Array<{ ext: string; lines: number; pct: number }>;
  };
  files: FileNode[];
  folders: string[];
  connections: Connection[];
  deadFunctions: Array<{
    name: string;
    file: string;
    folder?: string;
    line: number;
    codeLines?: number;
    code?: string;
    ext?: string;
  }>;
  securityIssues: SecurityIssue[];
  issues: ArchitectureIssue[];
  patterns: Pattern[];
  duplicates: Array<{
    type: string;
    name?: string;
    files?: Array<{ file: string; line: number }>;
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
  fnStats: Record<
    string,
    {
      internal: number;
      external: number;
      count?: number;
      file: string;
      folder?: string;
      line: number;
      code?: string;
      callers?: Array<{ file: string; name: string; count: number }>;
      isExported?: boolean;
      isClassMethod?: boolean;
      isTopLevel?: boolean;
      type?: string;
    }
  >;
}

export interface RepoInfo {
  owner: string;
  repo: string;
  branch?: string;
}

export interface HealthInfo {
  score: number;
  grade: string;
}

export type ColorMode = "folder" | "layer" | "churn";

export type ViewMode =
  | "graph"
  | "tree"
  | "issues"
  | "security"
  | "patterns"
  | "dead"
  | "deps";
