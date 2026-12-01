/**
 * A visible placeholder for copy or assets still to be decided (brief §0.6).
 * Deliberately conspicuous so nothing bracketed ships unnoticed — search
 * the codebase for `<Todo` to find every one.
 */
export function Todo({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded border border-dashed border-amber-500 bg-amber-50 px-1.5 py-0.5 text-[0.9em] font-medium text-amber-900">
      [{children}]
    </span>
  );
}
