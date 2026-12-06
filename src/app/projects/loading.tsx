export default function ProjectsLoading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-40 rounded bg-line/60" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-48 rounded-lg border border-line bg-card" />
        <div className="h-48 rounded-lg border border-line bg-card" />
      </div>
    </div>
  );
}
