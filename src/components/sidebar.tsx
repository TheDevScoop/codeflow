import { HealthRing } from "./health-ring";
import type { HealthInfo, ColorMode, ViewMode, AnalysisData } from "~/lib/types";

interface SidebarProps {
  data: AnalysisData | null;
  health: HealthInfo;
  colorMode: ColorMode;
  setColorMode: (mode: ColorMode) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

export function Sidebar({
  data,
  health,
  colorMode,
  setColorMode,
  viewMode,
  setViewMode,
}: SidebarProps) {
  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
        <div className="text-4xl mb-4">⚡</div>
        <h2 className="text-lg font-semibold text-foreground mb-2">
          Welcome to CodeFlow
        </h2>
        <p className="text-sm text-muted-foreground">
          Enter a GitHub repository URL or open a local folder to analyze your
          codebase.
        </p>
      </div>
    );
  }

  const viewModes: { id: ViewMode; icon: string; label: string }[] = [
    { id: "graph", icon: "🕸️", label: "Graph" },
    { id: "tree", icon: "🌳", label: "Tree" },
    { id: "issues", icon: "🏗️", label: "Issues" },
    { id: "security", icon: "🔒", label: "Security" },
    { id: "patterns", icon: "🧬", label: "Patterns" },
    { id: "dead", icon: "💀", label: "Dead Code" },
    { id: "deps", icon: "🔗", label: "Dependencies" },
  ];

  const colorModes: { id: ColorMode; icon: string; label: string }[] = [
    { id: "folder", icon: "📁", label: "Folder" },
    { id: "layer", icon: "🏗️", label: "Layer" },
    { id: "churn", icon: "🔥", label: "Churn" },
  ];

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Health Score */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-4">
          <HealthRing score={health.score} grade={health.grade} />
          <div>
            <div
              className="text-2xl font-bold"
              style={{
                color:
                  health.score >= 80
                    ? "var(--primary)"
                    : health.score >= 60
                      ? "hsl(45, 90%, 50%)"
                      : "hsl(0, 70%, 55%)",
              }}
            >
              {health.score}/100
            </div>
            <div className="text-sm text-muted-foreground">Health Score</div>
          </div>
        </div>
      </div>

      {/* Color Mode */}
      <div className="p-4 border-b border-border">
        <div className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">
          Color By
        </div>
        <div className="flex gap-2">
          {colorModes.map((mode) => (
            <button
              key={mode.id}
              onClick={() => setColorMode(mode.id)}
              className={`flex-1 flex flex-col items-center gap-1 p-2 rounded-md text-xs transition-colors ${
                colorMode === mode.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted hover:bg-muted/80 text-muted-foreground"
              }`}
            >
              <span>{mode.icon}</span>
              <span>{mode.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* View Mode */}
      <div className="p-4 border-b border-border">
        <div className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">
          View
        </div>
        <div className="grid grid-cols-2 gap-2">
          {viewModes.map((mode) => (
            <button
              key={mode.id}
              onClick={() => setViewMode(mode.id)}
              className={`flex items-center gap-2 p-2 rounded-md text-xs transition-colors ${
                viewMode === mode.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted hover:bg-muted/80 text-muted-foreground"
              }`}
            >
              <span>{mode.icon}</span>
              <span>{mode.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="p-4">
        <div className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
          Statistics
        </div>
        <div className="space-y-2">
          <StatItem label="Files" value={data.stats.files} />
          <StatItem label="Functions" value={data.stats.functions} />
          <StatItem label="Connections" value={data.stats.connections} />
          <StatItem label="Lines of Code" value={data.stats.loc.toLocaleString()} />
          <StatItem
            label="Dead Functions"
            value={data.stats.dead}
            highlight={data.stats.dead > 0}
          />
          <StatItem
            label="Security Issues"
            value={data.stats.security}
            highlight={data.stats.security > 0}
            danger
          />
        </div>
      </div>

      {/* Languages */}
      {data.stats.languages && data.stats.languages.length > 0 && (
        <div className="p-4 border-t border-border">
          <div className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
            Languages
          </div>
          <div className="space-y-2">
            {data.stats.languages.slice(0, 5).map((lang) => (
              <div key={lang.ext} className="flex items-center justify-between">
                <span className="text-sm text-foreground">.{lang.ext}</span>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${lang.pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground w-8 text-right">
                    {lang.pct}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatItem({
  label,
  value,
  highlight = false,
  danger = false,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
  danger?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span
        className={`text-sm font-medium ${
          highlight
            ? danger
              ? "text-red-500"
              : "text-yellow-500"
            : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
