export default function ProjectLoading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-24 rounded-lg border border-line bg-card" />
      <div className="h-20 rounded-lg border border-line bg-card" />
      <div className="h-20 rounded-lg border border-line bg-card" />
    </div>
  );
}
