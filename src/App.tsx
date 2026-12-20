import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { ForsetiApi, UserView } from "./api/client.ts";
import { AppShell } from "./components/AppShell.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import { ensureI18n, translateError } from "./i18n/index.ts";
import { AdminImportPage } from "./pages/AdminImportPage.tsx";
import { DeviationsPage } from "./pages/DeviationsPage.tsx";
import { GuardrailDetailPage } from "./pages/GuardrailDetailPage.tsx";
import { GuardrailsPage } from "./pages/GuardrailsPage.tsx";
import { LoginPage } from "./pages/LoginPage.tsx";
import { RepoDetailPage } from "./pages/RepoDetailPage.tsx";
import { ReposPage } from "./pages/ReposPage.tsx";
import { parseRoute, type AppRoute } from "./state/reducer.ts";
import { errorCodeOf, useAsyncData } from "./state/useAsyncData.ts";
import { useTheme } from "./state/useTheme.ts";

ensureI18n();

const FALLBACK_ERROR = "unknown";

function currentUrl(): string {
  return `${window.location.pathname}${window.location.search}`;
}

/** Return the address to reopen after sign-in, or null when there is nothing worth keeping. */
function resumableUrl(url: string): string | null {
  return url.startsWith("/login") || url === "/" ? null : url;
}

function splitUrl(url: string): { readonly pathname: string; readonly search: string } {
  const qIndex = url.indexOf("?");
  if (qIndex === -1) {
    return { pathname: url, search: "" };
  }
  return { pathname: url.slice(0, qIndex), search: url.slice(qIndex) };
}

function renderAuthedPage(
  route: AppRoute,
  api: ForsetiApi,
  search: string,
  debounceMs: number | undefined,
  onNavigate: (path: string) => void,
  onSyncGuardrails: (nextSearch: string) => void,
  onSyncDeviations: (nextSearch: string) => void,
): ReactNode {
  if (route.page === "guardrailDetail") {
    return (
      <GuardrailDetailPage
        api={api}
        gid={route.gid}
        version={route.version}
        onNavigate={onNavigate}
      />
    );
  }
  if (route.page === "repos") {
    return <ReposPage api={api} onNavigate={onNavigate} />;
  }
  if (route.page === "repoDetail") {
    return (
      <RepoDetailPage
        api={api}
        owner={route.owner}
        name={route.name}
        onNavigate={onNavigate}
      />
    );
  }
  if (route.page === "deviations") {
    return (
      <DeviationsPage
        api={api}
        initialSearch={search}
        {...(debounceMs !== undefined ? { debounceMs } : {})}
        onNavigate={onNavigate}
        onSyncUrl={onSyncDeviations}
      />
    );
  }
  if (route.page === "adminImport") {
    return <AdminImportPage api={api} />;
  }
  return (
    <GuardrailsPage
      api={api}
      initialSearch={search}
      {...(debounceMs !== undefined ? { debounceMs } : {})}
      onNavigate={onNavigate}
      onSyncUrl={onSyncGuardrails}
    />
  );
}

function titleForRoute(route: AppRoute, t: ReturnType<typeof useTranslation>["t"]): string {
  if (route.page === "login") {
    return t("app.titles.login");
  }
  if (route.page === "guardrailDetail") {
    return t("app.titles.guardrailDetail", { gid: route.gid });
  }
  if (route.page === "repos") {
    return t("app.titles.repos");
  }
  if (route.page === "repoDetail") {
    return t("app.titles.repoDetail", { repo: `${route.owner}/${route.name}` });
  }
  if (route.page === "deviations") {
    return t("app.titles.deviations");
  }
  if (route.page === "adminImport") {
    return t("app.titles.adminImport");
  }
  return t("app.titles.guardrails");
}

function isAuthUnavailable(overrideUser: UserView | null | undefined, errorCode: string | null): boolean {
  return overrideUser === undefined && errorCode !== null && errorCode !== "unauthenticated";
}

/** Root Forseti SPA router handling session bootstrap, navigation, and views. */
export function App({
  api,
  initialPath,
  debounceMs,
}: {
  readonly api: ForsetiApi;
  readonly initialPath?: string;
  readonly debounceMs?: number;
}): ReactNode {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  // The visit number remounts the page, so every navigation starts from its URL alone.
  const [location, setLocation] = useState(() => ({ url: initialPath ?? currentUrl(), visit: 0 }));
  const { url, visit } = location;
  const [logoutFailed, setLogoutFailed] = useState(false);
  const [overrideUser, setOverrideUser] = useState<UserView | null | undefined>(undefined);
  const [intendedUrl, setIntendedUrl] = useState<string | null>(() => resumableUrl(url));

  const navigate = useCallback((nextUrl: string) => {
    if (nextUrl === currentUrl()) {
      window.history.replaceState(null, "", nextUrl);
    } else {
      window.history.pushState(null, "", nextUrl);
    }
    setLocation((prev) => ({ url: nextUrl, visit: prev.visit + 1 }));
  }, []);

  const syncGuardrailsSearch = useCallback((nextSearch: string) => {
    const nextUrl = `/guardrails${nextSearch}`;
    window.history.replaceState(null, "", nextUrl);
  }, []);

  const syncDeviationsSearch = useCallback((nextSearch: string) => {
    const nextUrl = `/deviations${nextSearch}`;
    window.history.replaceState(null, "", nextUrl);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setLocation((prev) => ({ url: currentUrl(), visit: prev.visit + 1 }));
    };
    const onUnauthorized = () => {
      // Parallel requests report the same expired session, and only the first still sees the page.
      const resume = resumableUrl(currentUrl());
      setIntendedUrl((prev) => resume ?? prev);
      setOverrideUser(null);
      navigate("/login");
    };
    window.addEventListener("popstate", onPopState);
    window.addEventListener("forseti:unauthorized", onUnauthorized);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("forseti:unauthorized", onUnauthorized);
    };
  }, [navigate]);

  const loadMe = useCallback(() => api.me(), [api]);
  const meRes = useAsyncData(loadMe);

  const handleAuthenticated = useCallback(
    (profile: UserView) => {
      setOverrideUser(profile);
      const target = intendedUrl ?? "/guardrails";
      setIntendedUrl(null);
      navigate(target);
    },
    [intendedUrl, navigate],
  );

  async function handleLogout(): Promise<void> {
    setLogoutFailed(false);
    try {
      await api.logout();
    } catch (err) {
      if (errorCodeOf(err) !== "unauthenticated") {
        setLogoutFailed(true);
        return;
      }
    }
    setIntendedUrl(null);
    setOverrideUser(null);
    navigate("/login");
  }

  const user = overrideUser !== undefined ? overrideUser : meRes.data;
  const parts = splitUrl(url);
  const route = parseRoute(parts.pathname, parts.search);
  const authUnavailable = isAuthUnavailable(overrideUser, meRes.errorCode);

  useEffect(() => {
    document.title = titleForRoute(user === null && !authUnavailable ? { page: "login" } : route, t);
  }, [authUnavailable, route, t, user]);

  useEffect(() => {
    if (user !== null && route.page === "login") {
      navigate("/guardrails");
    }
  }, [navigate, route.page, user]);

  if (meRes.loading) {
    return (
      <main className="container">
        <p role="status" aria-live="polite" data-testid="app-loading">
          {t("app.loading")}
        </p>
      </main>
    );
  }

  if (authUnavailable) {
    return (
      <main className="container">
        <div className="alert-error" role="alert" data-testid="auth-error">
          <p>{translateError(meRes.errorCode ?? FALLBACK_ERROR)}</p>
          <button type="button" data-testid="auth-retry" onClick={meRes.reload}>
            {t("app.retry")}
          </button>
        </div>
      </main>
    );
  }

  if (user === null || route.page === "login") {
    return <LoginPage api={api} onAuthenticated={handleAuthenticated} />;
  }

  return (
    <AppShell
      user={user}
      route={route}
      theme={theme}
      onToggleTheme={toggleTheme}
      onNavigate={navigate}
      onLogout={() => void handleLogout()}
    >
      {logoutFailed ? (
        <div className="alert-error" role="alert" data-testid="logout-error">
          {t("app.logoutFailed")}
        </div>
      ) : null}
      <ErrorBoundary key={visit}>
        {renderAuthedPage(
          route,
          api,
          parts.search,
          debounceMs,
          navigate,
          syncGuardrailsSearch,
          syncDeviationsSearch,
        )}
      </ErrorBoundary>
    </AppShell>
  );
}
