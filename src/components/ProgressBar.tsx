export default function ProgressBar({ value, color = "#2563eb" }: { value: number | null; color?: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
        <div className="h-full rounded-full transition-[width] duration-500 ease-out" style={{ width: `${value ?? 0}%`, background: color }} />
      </div>
      <span className="w-10 text-right text-xs tabular-nums">{value === null ? "–" : `${value} %`}</span>
    </div>
  );
}
