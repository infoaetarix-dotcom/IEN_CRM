/**
 * Shown the instant a CRM link is clicked, inside the layout (navbar and
 * sidebar stay put) while the next page's data loads on the server. Without
 * it the old page sat frozen until the new one was fully ready, and Next
 * couldn't prefetch any of these dynamic pages either — a loading boundary
 * is what makes the prefetch on hover possible.
 */
export default function AdminLoading() {
  const bar = 'animate-pulse rounded-md bg-tenant-ink/10';
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="flex items-center gap-4">
        <div className="h-12 w-12 flex-none animate-pulse rounded-xl bg-tenant-ink/10" />
        <div className="space-y-2">
          <div className={`${bar} h-6 w-48`} />
          <div className={`${bar} h-4 w-72`} />
        </div>
      </div>
      <div className={`${bar} h-16 w-full rounded-xl`} />
      <div className="space-y-3 rounded-xl border border-tenant-ink/10 bg-white p-4 shadow-sm">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className={`${bar} h-8 w-full`} />
        ))}
      </div>
    </div>
  );
}
