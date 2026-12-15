import { useTranslation } from "react-i18next";
import type { MouseEvent, ReactNode } from "react";

import type { UserView } from "../api/client.ts";
import type { AppRoute } from "../state/reducer.ts";

function navClass(active: boolean): string {
  return active ? "nav-link active" : "nav-link";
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

  function linkClick(path: string) {
    return (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      onNavigate(path);
    };
  }

  return (
    <div>
      <header className="topbar">
        <a
          href="/guardrails"
          className="brand"
          data-testid="brand-link"
          onClick={linkClick("/guardrails")}
        >
          {t("app.brand")}
        </a>
        <nav className="nav-links" data-testid="main-nav">
          <a
            href="/guardrails"
            className={navClass(route.page === "guardrails" || route.page === "guardrailDetail")}
            data-testid="nav-guardrails"
            onClick={linkClick("/guardrails")}
          >
            {t("app.nav.guardrails")}
          </a>
          <a
            href="/repos"
            className={navClass(route.page === "repos" || route.page === "repoDetail")}
            data-testid="nav-repos"
            onClick={linkClick("/repos")}
          >
            {t("app.nav.repos")}
          </a>
          <a
            href="/deviations"
            className={navClass(route.page === "deviations")}
            data-testid="nav-deviations"
            onClick={linkClick("/deviations")}
          >
            {t("app.nav.deviations")}
          </a>
          <a
            href="/admin/import"
            className={navClass(route.page === "adminImport")}
            data-testid="nav-admin-import"
            onClick={linkClick("/admin/import")}
          >
            {t("app.nav.adminImport")}
          </a>
        </nav>
        <div className="nav-links">
          <span className="muted" data-testid="current-user">
            {user.display_name}
          </span>
          <button type="button" data-testid="nav-logout" onClick={onLogout}>
            {t("app.logout")}
          </button>
        </div>
      </header>
      <main className="container">{children}</main>
    </div>
  );
}
