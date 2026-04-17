import type { AnalysisData, ViewMode, FileNode } from "~/lib/types";

interface MainContentProps {
  data: AnalysisData | null;
  viewMode: ViewMode;
  selectedFile: FileNode | null;
  setSelectedFile: (file: FileNode | null) => void;
}

export function MainContent({
  data,
  viewMode,
  selectedFile,
  setSelectedFile,
}: MainContentProps) {
  if (!data) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center p-8">
          <div className="text-6xl mb-4">🔍</div>
          <h2 className="text-xl font-semibold text-foreground mb-2">
            No Analysis Yet
          </h2>
          <p className="text-muted-foreground max-w-md">
            Enter a GitHub repository URL or open a local folder to get started
            with your code analysis.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main visualization area */}
      <div className="flex-1 overflow-auto p-4">
        {viewMode === "graph" && <GraphView data={data} />}
        {viewMode === "tree" && (
          <TreeView
            data={data}
            selectedFile={selectedFile}
            setSelectedFile={setSelectedFile}
          />
        )}
        {viewMode === "issues" && <IssuesView data={data} />}
        {viewMode === "security" && <SecurityView data={data} />}
        {viewMode === "patterns" && <PatternsView data={data} />}
        {viewMode === "dead" && <DeadCodeView data={data} />}
        {viewMode === "deps" && <DependenciesView data={data} />}
      </div>

      {/* Detail panel */}
      {selectedFile && (
        <div className="w-80 border-l border-border bg-card overflow-y-auto">
          <FileDetail file={selectedFile} onClose={() => setSelectedFile(null)} />
        </div>
      )}
    </div>
  );
}

function GraphView({ data }: { data: AnalysisData }) {
  return (
    <div className="h-full flex items-center justify-center bg-muted/30 rounded-lg">
      <div className="text-center p-8">
        <div className="text-4xl mb-4">🕸️</div>
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Dependency Graph
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          {data.stats.files} files, {data.stats.connections} connections
        </p>
        <div className="text-xs text-muted-foreground">
          Interactive D3 graph visualization
        </div>
      </div>
    </div>
  );
}

function TreeView({
  data,
  selectedFile,
  setSelectedFile,
}: {
  data: AnalysisData;
  selectedFile: FileNode | null;
  setSelectedFile: (file: FileNode | null) => void;
}) {
  const filesByFolder = data.files.reduce(
    (acc, file) => {
      const folder = file.folder || "root";
      if (!acc[folder]) acc[folder] = [];
      acc[folder].push(file);
      return acc;
    },
    {} as Record<string, FileNode[]>
  );

  return (
    <div className="space-y-2">
      {Object.entries(filesByFolder)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([folder, files]) => (
          <div key={folder} className="bg-card rounded-lg p-3">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
              <span>📁</span>
              <span>{folder}</span>
              <span className="text-xs text-muted-foreground">
                ({files.length})
              </span>
            </div>
            <div className="space-y-1 pl-4">
              {files.map((file) => (
                <button
                  key={file.path}
                  onClick={() => setSelectedFile(file)}
                  className={`w-full flex items-center gap-2 px-2 py-1 rounded text-sm text-left transition-colors ${
                    selectedFile?.path === file.path
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <span>📄</span>
                  <span className="truncate">{file.name}</span>
                  <span className="text-xs opacity-60 ml-auto">
                    {file.functionCount} fn
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}

function IssuesView({ data }: { data: AnalysisData }) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground">
        Architecture Issues ({data.issues.length})
      </h3>
      {data.issues.length === 0 ? (
        <div className="bg-card rounded-lg p-6 text-center">
          <div className="text-3xl mb-2">✅</div>
          <p className="text-muted-foreground">No architecture issues found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.issues.map((issue, idx) => (
            <div key={idx} className="bg-card rounded-lg p-4">
              <div className="flex items-start gap-3">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-medium ${
                    issue.type === "critical"
                      ? "bg-red-500/20 text-red-400"
                      : "bg-yellow-500/20 text-yellow-400"
                  }`}
                >
                  {issue.type}
                </span>
                <div className="flex-1">
                  <h4 className="font-medium text-foreground">{issue.title}</h4>
                  {issue.description && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {issue.description}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SecurityView({ data }: { data: AnalysisData }) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground">
        Security Issues ({data.securityIssues.length})
      </h3>
      {data.securityIssues.length === 0 ? (
        <div className="bg-card rounded-lg p-6 text-center">
          <div className="text-3xl mb-2">🔒</div>
          <p className="text-muted-foreground">No security issues found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.securityIssues.map((issue, idx) => (
            <div key={idx} className="bg-card rounded-lg p-4">
              <div className="flex items-start gap-3">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-medium ${
                    issue.severity === "high"
                      ? "bg-red-500/20 text-red-400"
                      : issue.severity === "medium"
                        ? "bg-yellow-500/20 text-yellow-400"
                        : "bg-blue-500/20 text-blue-400"
                  }`}
                >
                  {issue.severity}
                </span>
                <div className="flex-1">
                  <h4 className="font-medium text-foreground">{issue.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    {issue.file}:{issue.line}
                  </p>
                  {issue.code && (
                    <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-x-auto">
                      <code>{issue.code}</code>
                    </pre>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PatternsView({ data }: { data: AnalysisData }) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground">
        Detected Patterns ({data.patterns.length})
      </h3>
      {data.patterns.length === 0 ? (
        <div className="bg-card rounded-lg p-6 text-center">
          <div className="text-3xl mb-2">🧬</div>
          <p className="text-muted-foreground">No patterns detected</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {data.patterns.map((pattern, idx) => (
            <div key={idx} className="bg-card rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <span>{pattern.icon || "🔷"}</span>
                <h4 className="font-medium text-foreground">{pattern.name}</h4>
              </div>
              {pattern.description && (
                <p className="text-sm text-muted-foreground">
                  {pattern.description}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DeadCodeView({ data }: { data: AnalysisData }) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground">
        Dead Code ({data.deadFunctions.length} unused functions)
      </h3>
      {data.deadFunctions.length === 0 ? (
        <div className="bg-card rounded-lg p-6 text-center">
          <div className="text-3xl mb-2">✨</div>
          <p className="text-muted-foreground">No dead code detected</p>
        </div>
      ) : (
        <div className="space-y-2">
          {data.deadFunctions.slice(0, 50).map((fn, idx) => (
            <div
              key={idx}
              className="bg-card rounded-lg p-3 flex items-center justify-between"
            >
              <div>
                <span className="font-mono text-sm text-foreground">
                  {fn.name}
                </span>
                <span className="text-xs text-muted-foreground ml-2">
                  in {fn.file}:{fn.line}
                </span>
              </div>
              <span className="text-xs px-2 py-0.5 bg-muted rounded">
                {fn.ext || "unknown"}
              </span>
            </div>
          ))}
          {data.deadFunctions.length > 50 && (
            <p className="text-sm text-muted-foreground text-center pt-2">
              ...and {data.deadFunctions.length - 50} more
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function DependenciesView({ data }: { data: AnalysisData }) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground">
        Dependencies ({data.connections.length} connections)
      </h3>
      {data.layerViolations.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
          <h4 className="font-medium text-red-400 mb-2">
            Layer Violations ({data.layerViolations.length})
          </h4>
          <div className="space-y-2">
            {data.layerViolations.slice(0, 10).map((v, idx) => (
              <div key={idx} className="text-sm">
                <span className="text-muted-foreground">{v.fromLayer}</span>
                <span className="mx-2 text-red-400">→</span>
                <span className="text-muted-foreground">{v.toLayer}</span>
                <span className="text-xs ml-2 text-muted-foreground">
                  ({v.from} → {v.to})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="text-sm text-muted-foreground">
        Total connections: {data.connections.length}
      </div>
    </div>
  );
}

function FileDetail({
  file,
  onClose,
}: {
  file: FileNode;
  onClose: () => void;
}) {
  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-foreground truncate">{file.name}</h3>
        <button
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground"
        >
          ✕
        </button>
      </div>

      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Path</span>
          <span className="text-foreground truncate max-w-[180px]">
            {file.path}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Layer</span>
          <span className="text-foreground">{file.layer}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Lines</span>
          <span className="text-foreground">{file.lines}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Functions</span>
          <span className="text-foreground">{file.functionCount}</span>
        </div>
      </div>

      {file.functions.length > 0 && (
        <div className="mt-4">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Functions
          </h4>
          <div className="space-y-1">
            {file.functions.slice(0, 20).map((fn, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 bg-muted rounded text-xs"
              >
                <span className="font-mono text-foreground truncate">
                  {fn.name}
                </span>
                <span
                  className={`${fn.isUnused ? "text-yellow-500" : "text-muted-foreground"}`}
                >
                  {fn.totalCalls || 0} calls
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
