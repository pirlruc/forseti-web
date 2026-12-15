import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { ForsetiApi, UserView } from "./api/client.ts";
import { AppShell } from "./components/AppShell.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import { ensureI18n } from "./i18n/index.ts";
import { AdminImportPage } from "./pages/AdminImportPage.tsx";
import { DeviationsPage } from "./pages/DeviationsPage.tsx";
import { GuardrailDetailPage } from "./pages/GuardrailDetailPage.tsx";
import { GuardrailsPage } from "./pages/GuardrailsPage.tsx";
import { LoginPage } from "./pages/LoginPage.tsx";
import { RepoDetailPage } from "./pages/RepoDetailPage.tsx";
import { ReposPage } from "./pages/ReposPage.tsx";
import { parseRoute, type AppRoute } from "./state/reducer.ts";
import { useAsyncData } from "./state/useAsyncData.ts";

ensureI18n();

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
  const [url, setUrl] = useState(
    () => initialPath ?? `${window.location.pathname}${window.location.search}`,
  );
  const [overrideUser, setOverrideUser] = useState<UserView | null | undefined>(undefined);

  const navigate = useCallback((nextUrl: string) => {
    window.history.pushState(null, "", nextUrl);
    setUrl(nextUrl);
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
      setUrl(`${window.location.pathname}${window.location.search}`);
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  const loadMe = useCallback(() => api.me(), [api]);
  const meRes = useAsyncData(loadMe);

  const handleAuthenticated = useCallback(
    (profile: UserView) => {
      setOverrideUser(profile);
      navigate("/guardrails");
    },
    [navigate],
  );

  async function handleLogout(): Promise<void> {
    try {
      await api.logout();
    } finally {
      setOverrideUser(null);
      navigate("/login");
    }
  }

  if (meRes.loading) {
    return (
      <main className="container">
        <p data-testid="app-loading">{t("app.loading")}</p>
      </main>
    );
  }

  const user = overrideUser !== undefined ? overrideUser : meRes.data;
  const parts = splitUrl(url);
  const route = parseRoute(parts.pathname, parts.search);

  if (user === null || route.page === "login") {
    return <LoginPage api={api} onAuthenticated={handleAuthenticated} />;
  }

  return (
    <AppShell
      user={user}
      route={route}
      onNavigate={navigate}
      onLogout={() => void handleLogout()}
    >
      <ErrorBoundary>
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
