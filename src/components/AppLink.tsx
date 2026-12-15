import type { MouseEvent, ReactNode } from "react";

/** Return true when a click uses modifier keys or a non-primary mouse button. */
function isModifiedClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  );
}

/** SPA-aware anchor that preserves native browser behavior for modified clicks. */
export function AppLink({
  href,
  onNavigate,
  className,
  "data-testid": testId,
  ariaCurrent,
  children,
}: {
  readonly href: string;
  readonly onNavigate: (path: string) => void;
  readonly className?: string;
  readonly "data-testid"?: string;
  readonly ariaCurrent?: "page";
  readonly children: ReactNode;
}): ReactNode {
  return (
    <a
      href={href}
      className={className}
      data-testid={testId}
      aria-current={ariaCurrent}
      onClick={(event) => {
        if (isModifiedClick(event)) {
          return;
        }
        event.preventDefault();
        onNavigate(href);
      }}
    >
      {children}
    </a>
  );
}
