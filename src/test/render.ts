import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";

/** Mounted test harness handle. */
export interface RenderHandle {
  readonly container: HTMLElement;
  readonly unmount: () => Promise<void>;
}

/** Flush queued React microtasks and effects inside an act boundary. */
export async function flushUi(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await new Promise((resolve) => {
      setTimeout(resolve, 10);
    });
  });
}

/** Render a React element into an isolated JSDOM container. */
export async function renderElement(element: ReactElement): Promise<RenderHandle> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  let root: Root | null = null;
  await act(async () => {
    root = createRoot(container);
    root.render(element);
    await Promise.resolve();
  });
  await flushUi();
  return {
    container,
    unmount: async () => {
      await act(async () => {
        root?.unmount();
        await Promise.resolve();
      });
      container.remove();
    },
  };
}

/** Find a required element inside a test container by stable `data-testid` (APP-I18N-002). */
export function byTestId(container: ParentNode, testId: string): HTMLElement {
  const el = container.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  if (el === null) {
    throw new Error(`Missing element with data-testid="${testId}"`);
  }
  return el;
}

/** Find a required HTMLInputElement by `data-testid`. */
export function inputByTestId(container: ParentNode, testId: string): HTMLInputElement {
  const el = byTestId(container, testId);
  if (!(el instanceof HTMLInputElement)) {
    throw new Error(`Expected HTMLInputElement for data-testid="${testId}"`);
  }
  return el;
}

/** Find a required HTMLSelectElement by `data-testid`. */
export function selectByTestId(container: ParentNode, testId: string): HTMLSelectElement {
  const el = byTestId(container, testId);
  if (!(el instanceof HTMLSelectElement)) {
    throw new Error(`Expected HTMLSelectElement for data-testid="${testId}"`);
  }
  return el;
}

/** Find a required HTMLAnchorElement by `data-testid`. */
export function anchorByTestId(container: ParentNode, testId: string): HTMLAnchorElement {
  const el = byTestId(container, testId);
  if (!(el instanceof window.HTMLAnchorElement)) {
    throw new Error(`Expected HTMLAnchorElement for data-testid="${testId}"`);
  }
  return el;
}

/** Dispatch a React-compatible input value change event. */
export async function setInputValue(
  input: HTMLInputElement | HTMLSelectElement,
  value: string,
): Promise<void> {
  const proto =
    input instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Reflect.set(proto, "value", value, input);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await Promise.resolve();
  });
  await flushUi();
}

/** Click an element and flush resulting React state updates. */
export async function clickElement(el: HTMLElement): Promise<void> {
  await act(async () => {
    el.click();
    await Promise.resolve();
  });
  await flushUi();
}
