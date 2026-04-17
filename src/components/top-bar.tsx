import { useState } from "react";

interface TopBarProps {
  repoUrl: string;
  setRepoUrl: (url: string) => void;
  onAnalyze: () => void;
  onOpenFolder: () => void;
  onReset: () => void;
  loading: boolean;
  hasData: boolean;
  theme: "dark" | "light";
  setTheme: (theme: "dark" | "light") => void;
}

export function TopBar({
  repoUrl,
  setRepoUrl,
  onAnalyze,
  onOpenFolder,
  onReset,
  loading,
  hasData,
  theme,
  setTheme,
}: TopBarProps) {
  const [authMethod, setAuthMethod] = useState<"none" | "pat">("none");
  const [token, setToken] = useState("");

  const handleAnalyze = () => {
    onAnalyze();
  };

  return (
    <header className="flex items-center gap-4 px-4 py-3 bg-card border-b border-border">
      {/* Logo */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold">
          ⚡
        </div>
        <span className="font-bold text-foreground tracking-tight">CODEFLOW</span>
      </div>

      {/* Repository Input */}
      <div className="flex-1 flex items-center gap-2 max-w-2xl">
        <input
          type="text"
          placeholder="owner/repo or GitHub URL"
          value={repoUrl}
          onChange={(e) => setRepoUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !loading) handleAnalyze();
          }}
          className="flex-1 px-3 py-2 bg-muted border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        />

        <select
          value={authMethod}
          onChange={(e) => setAuthMethod(e.target.value as "none" | "pat")}
          className="px-3 py-2 bg-muted border border-border rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="none">No Auth</option>
          <option value="pat">Token (PAT)</option>
        </select>

        {authMethod === "pat" && (
          <input
            type="password"
            placeholder="Personal Access Token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-40 px-3 py-2 bg-muted border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        )}

        <button
          onClick={handleAnalyze}
          disabled={loading || !repoUrl}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? "⏳" : "🔍"} Analyze
        </button>

        <button
          onClick={onOpenFolder}
          disabled={loading}
          className="px-4 py-2 bg-muted text-foreground rounded-md text-sm font-medium hover:bg-muted/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          📁 Open Folder
        </button>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        {hasData && (
          <>
            <button
              onClick={onAnalyze}
              disabled={loading}
              className="px-3 py-2 bg-muted text-foreground rounded-md text-sm hover:bg-muted/80 disabled:opacity-50 transition-colors"
              title="Refresh Analysis"
            >
              ↻ Refresh
            </button>
            <button
              onClick={onReset}
              className="px-3 py-2 bg-muted text-foreground rounded-md text-sm hover:bg-muted/80 transition-colors"
              title="Clear & Reset"
            >
              ✕ Reset
            </button>
          </>
        )}

        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="px-3 py-2 bg-muted text-foreground rounded-md text-sm hover:bg-muted/80 transition-colors"
          title="Toggle theme"
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      </div>
    </header>
  );
}
