/** Decorative Hangul caption; hidden from screen readers because the heading next to it says the same. */
export function Korean({ children, className }: { children?: string; className?: string }) {
  if (!children) return null;
  return (
    <span className={`ko${className ? ` ${className}` : ""}`} lang="ko" aria-hidden="true">
      {children}
    </span>
  );
}
