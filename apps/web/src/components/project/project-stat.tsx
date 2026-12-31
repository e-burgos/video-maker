export function ProjectStat({ label, value, testId }: { label: string; value: number; testId: string }) {
  return (
    <div data-testid={testId} className="glass-sub flex min-w-[120px] flex-1 flex-col gap-0.5 rounded-[14px] px-3 py-2.5">
      <span className="font-data text-[22px] font-bold leading-none text-[var(--cl-ink)]">{value}</span>
      <span className="text-xs text-[var(--cl-ink-2)]">{label}</span>
    </div>
  );
}
