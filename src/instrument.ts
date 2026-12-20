import * as Sentry from "@sentry/react";

const dsn = import.meta.env.VITE_SENTRY_DSN;

const sentryDsn = typeof dsn === "string" ? dsn.trim() : "";

export const sentryEnabled = sentryDsn.length > 0;

if (sentryEnabled) {
  Sentry.init({
    dsn: sentryDsn,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 0.1,
    dataCollection: {
      userInfo: false,
    },
  });
}
