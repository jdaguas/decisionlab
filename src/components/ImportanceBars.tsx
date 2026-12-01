/** Importance as signal-strength bars (1–3), like a phone's signal icon. Spans only, so it can sit inside a button. */
export function ImportanceBars({ level, className = "" }: { level: number; className?: string }) {
  return (
    <span aria-hidden className={`inline-flex items-end gap-[2px] ${className}`}>
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={`w-[5px] rounded-[1px] ${i <= level ? "bg-current" : "bg-ink/15"}`}
          style={{ height: 4 + i * 4 }}
        />
      ))}
    </span>
  );
}
