import { useRef, type KeyboardEvent, type ReactNode } from "react";

/** One selectable tab. */
export interface TabItem<Id extends string> {
  readonly id: Id;
  readonly label: string;
  readonly testId: string;
}

function targetIndex(key: string, current: number, count: number): number | null {
  if (key === "ArrowRight") {
    return (current + 1) % count;
  }
  if (key === "ArrowLeft") {
    return (current - 1 + count) % count;
  }
  if (key === "Home") {
    return 0;
  }
  if (key === "End") {
    return count - 1;
  }
  return null;
}

/** WAI-ARIA tabs with automatic activation, arrow/Home/End keys, and one labelled panel. */
export function Tabs<Id extends string>({
  idPrefix,
  tabs,
  selected,
  onSelect,
  children,
}: {
  readonly idPrefix: string;
  readonly tabs: readonly TabItem<Id>[];
  readonly selected: Id;
  readonly onSelect: (id: Id) => void;
  readonly children: ReactNode;
}): ReactNode {
  const listRef = useRef<HTMLDivElement | null>(null);
  const tabDomId = (id: Id): string => `${idPrefix}-tab-${id}`;
  const panelId = `${idPrefix}-panel`;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const current = tabs.findIndex((tab) => tab.id === selected);
    const index = targetIndex(event.key, current, tabs.length);
    const next = index === null ? undefined : tabs[index];
    if (index === null || next === undefined) {
      return;
    }
    event.preventDefault();
    onSelect(next.id);
    listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]').item(index).focus();
  }

  return (
    <>
      <div ref={listRef} className="tabs" role="tablist" onKeyDown={handleKeyDown}>
        {tabs.map((tab) => {
          const active = tab.id === selected;
          return (
            <button
              key={tab.id}
              id={tabDomId(tab.id)}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={panelId}
              tabIndex={active ? 0 : -1}
              className={active ? "tab-btn active" : "tab-btn"}
              data-testid={tab.testId}
              onClick={() => {
                onSelect(tab.id);
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div id={panelId} role="tabpanel" aria-labelledby={tabDomId(selected)}>
        {children}
      </div>
    </>
  );
}
