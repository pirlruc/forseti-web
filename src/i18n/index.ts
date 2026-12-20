import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import commonEn from "./en/common.json" with { type: "json" };
import errorsEn from "./en/errors.json" with { type: "json" };

let initialized = false;

/** Initialize the singleton i18next instance once for the SPA and tests. */
export function ensureI18n(): typeof i18n {
  if (!initialized) {
    void i18n.use(initReactI18next).init({
      lng: "en",
      fallbackLng: "en",
      defaultNS: "common",
      ns: ["common", "errors"],
      resources: {
        en: {
          common: commonEn,
          errors: errorsEn,
        },
      },
      interpolation: {
        escapeValue: false,
      },
    });
    initialized = true;
  }
  return i18n;
}

/** Resolve a localized message for an RFC 9457 API error code. */
export function translateError(code: string): string {
  const instance = ensureI18n();
  const key = `errors:${code}`;
  if (instance.exists(key)) {
    return instance.t(key);
  }
  return instance.t("errors:unknown");
}

const FINDING_KEYS: Record<string, string> = {
  review_expired: "deviations.findingNames.review_expired",
  review_due_30d: "deviations.findingNames.review_due_30d",
  unknown_id: "deviations.findingNames.unknown_id",
  missing_epic: "deviations.findingNames.missing_epic",
  deprecated_id: "deviations.findingNames.deprecated_id",
  threshold_mismatch: "deviations.findingNames.threshold_mismatch",
};

/** Resolve a localized label for a deviation finding code. */
export function translateFinding(code: string): string {
  const key = FINDING_KEYS[code];
  if (key === undefined) {
    return code;
  }
  return ensureI18n().t(key);
}
