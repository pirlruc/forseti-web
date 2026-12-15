import { Component, type ReactNode } from "react";
import { withTranslation, type WithTranslation } from "react-i18next";

interface ErrorBoundaryState {
  readonly hasError: boolean;
}

class ErrorBoundaryInner extends Component<
  WithTranslation & { readonly children: ReactNode },
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override render(): ReactNode {
    const { t, children } = this.props;
    if (!this.state.hasError) {
      return children;
    }
    return (
      <section className="card" role="alert" data-testid="error-boundary">
        <h1>{t("app.errorTitle")}</h1>
        <p className="muted">{t("app.errorBody")}</p>
        <button
          type="button"
          className="primary"
          onClick={() => {
            window.location.reload();
          }}
        >
          {t("app.errorReload")}
        </button>
      </section>
    );
  }
}

/** React error boundary rendering a localized recovery card on unexpected crashes. */
export const ErrorBoundary = withTranslation()(ErrorBoundaryInner);
