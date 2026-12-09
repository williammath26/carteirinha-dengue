export function LoadingList({ label = "Carregando seus dados" }: { label?: string }) {
  return (
    <div className="space-y-3" role="status" aria-label={label}>
      {[0, 1, 2].map((item) => (
        <div key={item} className="animate-pulse rounded-2xl border bg-card p-4">
          <div className="h-4 w-2/5 rounded bg-muted" />
          <div className="mt-3 h-3 w-3/5 rounded bg-muted" />
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}
