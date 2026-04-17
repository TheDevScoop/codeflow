interface HealthRingProps {
  score: number;
  grade: string;
}

export function HealthRing({ score, grade }: HealthRingProps) {
  const circ = 2 * Math.PI * 18;
  const offset = circ - (score / 100) * circ;
  const color =
    score >= 80
      ? "var(--primary)"
      : score >= 60
        ? "hsl(45, 90%, 50%)"
        : "hsl(0, 70%, 55%)";

  return (
    <div className="flex items-center justify-center relative">
      <svg width="48" height="48">
        <circle
          cx="24"
          cy="24"
          r="18"
          fill="none"
          stroke="var(--muted)"
          strokeWidth="4"
        />
        <circle
          cx="24"
          cy="24"
          r="18"
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
          style={{ transform: "rotate(-90deg)", transformOrigin: "center" }}
        />
      </svg>
      <div
        className="absolute text-sm font-bold"
        style={{ color }}
      >
        {grade}
      </div>
    </div>
  );
}
