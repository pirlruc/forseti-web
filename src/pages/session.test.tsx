import assert from "node:assert/strict";
import { act } from "react";
import { afterEach, beforeEach, describe, it } from "node:test";

import { App } from "../App.tsx";
import { ApiError } from "../api/client.ts";
import { ADMIN_USER, DEMO_REPO, makeApi, RULE_ITEM } from "../test/fixtures.ts";
import {
  byTestId,
  clickElement,
  flushUi,
  inputByTestId,
  renderElement,
  setInputValue,
} from "../test/render.ts";

const REPO_PATH = "/repos/pirlruc/demo";
const GUARDRAILS_PATH = "/guardrails";
const REPOS_PATH = "/repos";

async function signIn(container: HTMLElement): Promise<void> {
  await setInputValue(inputByTestId(container, "login-username"), "admin");
  await setInputValue(inputByTestId(container, "login-password"), "secret");
  await clickElement(byTestId(container, "login-submit"));
}

async function expireSession(): Promise<void> {
  await act(async () => {
    // Parallel requests each report the same expired session.
    window.dispatchEvent(new window.Event("forseti:unauthorized"));
    window.dispatchEvent(new window.Event("forseti:unauthorized"));
    await Promise.resolve();
  });
  await flushUi();
}

void describe("session and navigation", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", GUARDRAILS_PATH);
  });
  afterEach(() => {
    window.localStorage.clear();
  });

  void it("returns to the open page, with its filters, after the session expires", async () => {
    const view = await renderElement(
      <App api={makeApi()} initialPath={GUARDRAILS_PATH} debounceMs={0} />,
    );
    await setInputValue(inputByTestId(view.container, "search-input"), "coverage");
    await expireSession();
    assert.ok(byTestId(view.container, "login-heading"));
    await signIn(view.container);
    assert.equal(inputByTestId(view.container, "search-input").value, "coverage");
    await view.unmount();
  });

  void it("starts at the catalog after a deliberate sign-out", async () => {
    const view = await renderElement(
      <App api={makeApi()} initialPath={GUARDRAILS_PATH} debounceMs={0} />,
    );
    await clickElement(byTestId(view.container, "nav-repos"));
    await clickElement(byTestId(view.container, "repo-link-pirlruc/demo"));
    await clickElement(byTestId(view.container, "nav-logout"));
    await expireSession();
    await signIn(view.container);
    assert.ok(byTestId(view.container, "guardrails-heading"));
    await view.unmount();
  });

  void it("says when sign-out failed and keeps the user signed in", async () => {
    let failures = 1;
    const api = makeApi({
      logout: () => {
        failures -= 1;
        return failures >= 0
          ? Promise.reject(new ApiError(0, "network_error"))
          : Promise.resolve();
      },
    });
    const view = await renderElement(<App api={api} initialPath={REPO_PATH} debounceMs={0} />);
    await clickElement(byTestId(view.container, "nav-logout"));
    assert.ok(byTestId(view.container, "logout-error").textContent.length > 0);
    assert.ok(byTestId(view.container, "repo-detail-heading"));
    await clickElement(byTestId(view.container, "nav-logout"));
    assert.ok(byTestId(view.container, "login-heading"));
    await view.unmount();
  });

  void it("treats an already expired session as signed out", async () => {
    const api = makeApi({ logout: () => Promise.reject(new ApiError(401, "unauthenticated")) });
    const view = await renderElement(<App api={api} initialPath={REPO_PATH} debounceMs={0} />);
    await clickElement(byTestId(view.container, "nav-logout"));
    assert.ok(byTestId(view.container, "login-heading"));
    await view.unmount();
  });

  void it("resets filters when a nav link points to the current page", async () => {
    const view = await renderElement(
      <App api={makeApi()} initialPath={GUARDRAILS_PATH} debounceMs={0} />,
    );
    await setInputValue(inputByTestId(view.container, "search-input"), "coverage");
    assert.equal(window.location.search, "?q=coverage");
    const entries = window.history.length;
    await clickElement(byTestId(view.container, "nav-guardrails"));
    assert.equal(inputByTestId(view.container, "search-input").value, "");
    assert.equal(window.location.search, "");
    await clickElement(byTestId(view.container, "nav-guardrails"));
    assert.equal(window.history.length, entries + 1);
    await view.unmount();
  });

  void it("recovers from a render crash when the user navigates away", async () => {
    const original = console.error;
    console.error = () => undefined;
    try {
      const api = makeApi({
        searchGuardrails: () =>
          Promise.resolve({
            version_tag: null,
            // A malformed payload makes the card throw while rendering.
            items: [{ ...RULE_ITEM, languages: null as never }],
            next_cursor: null,
            total: 1,
          }),
        listRepos: () => Promise.resolve([DEMO_REPO]),
      });
      const view = await renderElement(
        <App api={api} initialPath={GUARDRAILS_PATH} debounceMs={0} />,
      );
      assert.ok(byTestId(view.container, "error-boundary"));
      await clickElement(byTestId(view.container, "nav-repos"));
      assert.ok(byTestId(view.container, "repos-heading"));
      await view.unmount();
    } finally {
      console.error = original;
    }
  });
});

interface FakeScheme {
  readonly setDark: (dark: boolean) => Promise<void>;
  readonly restore: () => void;
}

function installColorScheme(initialDark: boolean): FakeScheme {
  let dark = initialDark;
  const listeners = new Set<() => void>();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      get matches() {
        return dark;
      },
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    }),
  });
  return {
    setDark: async (next) => {
      await act(async () => {
        dark = next;
        for (const listener of listeners) {
          listener();
        }
        await Promise.resolve();
      });
    },
    restore: () => {
      Reflect.deleteProperty(window, "matchMedia");
    },
  };
}

void describe("theme", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  void it("follows the system until the user picks a theme", async () => {
    const scheme = installColorScheme(false);
    const view = await renderElement(<App api={makeApi()} initialPath={REPOS_PATH} />);
    const theme = () => document.documentElement.dataset.theme;
    assert.equal(theme(), "light");
    await scheme.setDark(true);
    assert.equal(theme(), "dark");
    assert.equal(window.localStorage.getItem("forseti-theme"), null);
    await clickElement(byTestId(view.container, "theme-toggle"));
    assert.equal(theme(), "light");
    await scheme.setDark(false);
    await scheme.setDark(true);
    assert.equal(theme(), "light");
    await view.unmount();
    scheme.restore();
  });

  void it("still works when storage is blocked", async () => {
    const original = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get: () => {
        throw new window.DOMException("denied", "SecurityError");
      },
    });
    try {
      const api = makeApi({ me: () => Promise.resolve(ADMIN_USER) });
      const view = await renderElement(<App api={api} initialPath={REPOS_PATH} />);
      await clickElement(byTestId(view.container, "theme-toggle"));
      assert.equal(document.documentElement.dataset.theme, "dark");
      await view.unmount();
    } finally {
      if (original === undefined) {
        Reflect.deleteProperty(window, "localStorage");
      } else {
        Object.defineProperty(window, "localStorage", original);
      }
    }
  });
});
