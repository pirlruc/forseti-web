import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { UserView } from "../api/client.ts";
import type { AppRoute } from "../state/reducer.ts";
import { AppLink } from "./AppLink.tsx";

function navClass(active: boolean): string {
  return active ? "nav-link active" : "nav-link";
}

function readInitialTheme(): "light" | "dark" {
  const saved = window.localStorage.getItem("forseti-theme");
  if (saved === "dark" || saved === "light") {
    return saved;
  }
  return typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

/** Shared top navigation bar and page container for authenticated Forseti views. */
export function AppShell({
  user,
  route,
  onNavigate,
  onLogout,
  children,
}: {
  readonly user: UserView;
  readonly route: AppRoute;
  readonly onNavigate: (path: string) => void;
  readonly onLogout: () => void;
  readonly children: ReactNode;
}): ReactNode {
  const { t } = useTranslation();
  const [theme, setTheme] = useState<"light" | "dark">(readInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("forseti-theme", theme);
  }, [theme]);

  const guardrailsActive = route.page === "guardrails" || route.page === "guardrailDetail";
  const reposActive = route.page === "repos" || route.page === "repoDetail";
  const deviationsActive = route.page === "deviations";
  const adminActive = route.page === "adminImport";

  return (
    <div>
      <a href="#main-content" className="skip-link">
        {t("app.skipToContent")}
      </a>
      <header className="topbar">
        <AppLink href="/guardrails" className="brand" data-testid="brand-link" onNavigate={onNavigate}>
          {t("app.brand")}
        </AppLink>
        <nav className="nav-links" aria-label={t("app.navLabel")} data-testid="main-nav">
          <AppLink
            href="/guardrails"
            className={navClass(guardrailsActive)}
            data-testid="nav-guardrails"
            {...(guardrailsActive ? { ariaCurrent: "page" as const } : {})}
            onNavigate={onNavigate}
          >
            {t("app.nav.guardrails")}
          </AppLink>
          <AppLink
            href="/repos"
            className={navClass(reposActive)}
            data-testid="nav-repos"
            {...(reposActive ? { ariaCurrent: "page" as const } : {})}
            onNavigate={onNavigate}
          >
            {t("app.nav.repos")}
          </AppLink>
          <AppLink
            href="/deviations"
            className={navClass(deviationsActive)}
            data-testid="nav-deviations"
            {...(deviationsActive ? { ariaCurrent: "page" as const } : {})}
            onNavigate={onNavigate}
          >
            {t("app.nav.deviations")}
          </AppLink>
          <AppLink
            href="/admin/import"
            className={navClass(adminActive)}
            data-testid="nav-admin-import"
            {...(adminActive ? { ariaCurrent: "page" as const } : {})}
            onNavigate={onNavigate}
          >
            {t("app.nav.adminImport")}
          </AppLink>
        </nav>
        <div className="nav-links">
          <button
            type="button"
            data-testid="theme-toggle"
            aria-pressed={theme === "dark"}
            onClick={() => {
              setTheme((prev) => (prev === "dark" ? "light" : "dark"));
            }}
          >
            {theme === "dark" ? t("app.themeLight") : t("app.themeDark")}
          </button>
          <span className="muted" data-testid="current-user">
            {user.display_name}
          </span>
          <button type="button" data-testid="nav-logout" onClick={onLogout}>
            {t("app.logout")}
          </button>
        </div>
      </header>
      <main id="main-content" className="container">
        {children}
      </main>
    </div>
  );
}
